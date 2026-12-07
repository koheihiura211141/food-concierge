import {currentRecipeCount,latestRemoved} from './current-recipe-migrations.mjs';
import assert from 'node:assert/strict';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateVegetableRecipe} from '../assets/js/vegetable-recipe-calculation.js';
const read=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
export async function runVegetableTests(){
 const eggDairyMigration=await read('tools/eggdairy-migration-fixture.json');
 const pack=await read('recipe_pack/recipes.json'),fixture=await read('tools/vegetable-migration-fixture.json');
 const masterText=await readFile(new URL('../assets/data/foods.json',import.meta.url));
 assert.equal(hash(masterText),fixture.foodMasterHash);
 const master=JSON.parse(masterText),foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
 assert.equal(master.length,150);assert.equal(pack.recipes.length,currentRecipeCount);
 const seafoodMigration=await read('tools/seafood-migration-fixture.json');
 const soyMushroomMigration=await read('tools/soy-mushroom-migration-fixture.json');
 for(const r of fixture.retained){
  if([...seafoodMigration.removed,...soyMushroomMigration.removed,...eggDairyMigration.removed,...latestRemoved].some(k=>k.id===r.id)){assert.ok(!pack.recipes.some(k=>k.id===r.id));continue;}
  assert.equal(hash(JSON.stringify(pack.recipes.find(k=>k.id===r.id))),r.hash,r.id+'保持');
 }
 assert.equal(fixture.retained.length,241);
 for(const r of fixture.removed){
  assert.ok(!pack.recipes.some(k=>k.id===r.id));
  assert.ok(pack.foods.every(f=>![...f.recipeIds,...f.relatedRecipeIds].includes(r.id)));
  await assert.rejects(stat(new URL('../recipe_pack/images/'+r.id+'.svg',import.meta.url)));
 }
 const added=pack.recipes.filter(r=>r.id.startsWith('veg-'));
 assert.equal(added.length,60);
 const hashes=new Set();
 for(const r of added){
  const expected=fixture.added.find(k=>k.id===r.id);assert.equal(r.title,expected.title);
  const image=await readFile(new URL('../recipe_pack/'+r.image,import.meta.url));
  assert.equal(hash(image),expected.imageHash); hashes.add(hash(image));
  assert.equal(image.toString('ascii',8,12),'WEBP');
  assert.equal(r.image,'images/'+r.id+'.webp');
  assert.deepEqual(calculateVegetableRecipe(r,foods).nutrition,r.nutrition);
  assert.equal(calculateVegetableRecipe(r,foods).costPerServingYen,r.costPerServingYen);
  assert.match(r.calculationMethod,/目安/);assert.match(r.imageCredit,/AI生成/);
  assert.equal(new URL(r.reference.url).protocol,'https:');
  for(const i of r.ingredients){
   assert.ok(i.grams>0); const food=master.find(f=>f.name===i.name); assert.equal(i.foodId,food?.id??null);
   if(food){const entry=pack.foods.find(f=>f.name===food.name); assert.ok([...entry.recipeIds,...entry.relatedRecipeIds].includes(r.id));}
   if(i.name.includes('炊飯後'))assert.equal(i.foodId,null);
  }
 }
 assert.equal(hashes.size,60);
 for(let n=67;n<=96;n++){
  const f=pack.foods.find(f=>f.id==='food-'+String(n).padStart(3,'0'));
  assert.equal(f.recipeIds.length,2);assert.ok(f.recipeIds.every(id=>id.startsWith('veg-')));
 }
 for(const f of pack.foods)for(const key of ['recipeIds','relatedRecipeIds']){
  assert.equal(new Set(f[key]).size,f[key].length);
  for(const id of f[key])assert.ok(pack.recipes.some(r=>r.id===id));
 }
 assert.equal(new Set(pack.recipes.map(r=>r.id)).size,currentRecipeCount);
 assert.equal(new Set(pack.recipes.map(r=>r.title)).size,currentRecipeCount);
 const result={removed:60,added:60,retained:241,masterUnchanged:true,imageHashesMatched:60,duplicateIds:0,brokenReferences:0,ambiguous:fixture.ambiguous};
 await writeFile(new URL('../.qa/vegetable-data-results.json',import.meta.url),JSON.stringify(result,null,2));return result;
}
if(globalThis.process?.argv[1]?.endsWith('test-vegetable-recipes.mjs'))console.log(await runVegetableTests());
