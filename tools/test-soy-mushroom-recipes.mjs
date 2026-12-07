import {currentRecipeCount,latestRemoved} from './current-recipe-migrations.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateSoyMushroomRecipe} from '../assets/js/soy-mushroom-recipe-calculation.js';
import {recipeImageURL} from '../assets/js/recipe-service.js';
const root=new URL('../',import.meta.url);
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
export async function runSoyMushroomTests(){
 const eggDairyMigration=await read('tools/eggdairy-migration-fixture.json');
 const pack=await read('recipe_pack/recipes.json'),fixture=await read('tools/soy-mushroom-migration-fixture.json');
 const masterText=await readFile(new URL('assets/data/foods.json',root)),master=JSON.parse(masterText);
 assert.equal(hash(masterText),fixture.foodMasterHash);assert.equal(master.length,150);assert.equal(pack.foods.length,150);assert.equal(pack.recipes.length,currentRecipeCount);
 assert.equal(fixture.retained.length,267);assert.equal(fixture.removed.length,34);assert.deepEqual(fixture.ambiguous,[]);
 for(const r of fixture.retained){if([...eggDairyMigration.removed,...latestRemoved].some(k=>k.id===r.id)){assert.ok(!pack.recipes.some(k=>k.id===r.id));continue;}assert.equal(hash(JSON.stringify(pack.recipes.find(k=>k.id===r.id))),r.hash,'既存保持: '+r.id);}
 const packText=JSON.stringify(pack);
 for(const r of fixture.removed){
  assert.ok(!packText.includes('"'+r.id+'"'),'削除済みIDの参照なし');
  await assert.rejects(stat(new URL('recipe_pack/images/'+r.id+'.svg',root)));
 }
 const foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
 const added=pack.recipes.filter(r=>/^(?:soy|mushroom)-/.test(r.id));
 assert.equal(added.length,34);assert.equal(added.filter(r=>r.id.startsWith('soy-')).length,20);assert.equal(added.filter(r=>r.id.startsWith('mushroom-')).length,14);
 const hashes=new Set();
 for(const r of added){
  const expected=fixture.added.find(k=>k.id===r.id);assert.equal(r.title,expected.title);assert.equal(r.image,'images/'+r.id+'.webp');
  assert.ok(recipeImageURL(r));const image=await readFile(new URL('recipe_pack/'+r.image,root));assert.equal(image.toString('ascii',8,12),'WEBP');assert.equal(hash(image),expected.imageHash);hashes.add(hash(image));
  const result=calculateSoyMushroomRecipe(r,foods);assert.deepEqual(result.nutrition,r.nutrition);assert.equal(result.costPerServingYen,r.costPerServingYen);
  assert.ok(r.nutrition.kcal>0&&r.costPerServingYen>0);assert.match(r.imageCredit,/AI生成/);assert.match(r.calculationMethod,/目安/);assert.match(r.calculationMethod,/微量栄養素は未算出/);
  assert.equal(new URL(r.reference.url).protocol,'https:');
  for(const i of r.ingredients){
   const food=master.find(f=>f.name===i.name);assert.equal(i.foodId,food?.id??null);assert.ok(i.grams>0);
   if(food){const entry=pack.foods.find(f=>f.id===food.imageMappingId);assert.ok([...entry.recipeIds,...entry.relatedRecipeIds].includes(r.id));}
   if(i.name==='高野豆腐')assert.match(i.amount,/乾燥重量/);
   if(i.name==='おから')assert.match(i.amount,/生おから/);
   if(i.name==='あずき（ゆで）')assert.match(i.amount,/無糖ゆで/);
   if(i.name==='うどん')assert.match(i.amount,/ゆで重量/);
   if(i.name==='スパゲッティ')assert.match(i.amount,/乾燥重量/);
   if(i.name==='白米')assert.match(i.amount,/炊飯前/);
   if(i.name==='白米（炊飯後）')assert.equal(i.foodId,null);
  }
  const primary=foods.find(f=>f.name===r.primaryFood);
  const newCost=calculateSoyMushroomRecipe(r,foods.map(f=>f.id===primary.id?{...f,price:f.price+100}:f)).costPerServingYen;
  const grams=r.ingredients.filter(i=>i.foodId===primary.id).reduce((n,i)=>n+i.grams,0);
  assert.ok(Math.abs((newCost-r.costPerServingYen)-grams/r.servings)<0.11);
 }
 assert.equal(hashes.size,34);
 for(const id of new Set(added.map(r=>r.primaryFoodId))){const entry=pack.foods.find(f=>f.id===id);assert.equal(entry.recipeIds.length,2);assert.ok(entry.recipeIds.every(id=>/^(?:soy|mushroom)-/.test(id)));}
 for(const f of pack.foods)for(const key of ['recipeIds','relatedRecipeIds']){assert.equal(new Set(f[key]).size,f[key].length);for(const id of f[key])assert.ok(pack.recipes.some(r=>r.id===id));}
 for(const entries of [pack.foods,pack.recipes])assert.equal(new Set(entries.map(r=>r.id)).size,entries.length);
 assert.equal(new Set(pack.recipes.map(r=>r.title)).size,pack.recipes.length);
 assert.equal(pack.foods.find(f=>f.id==='food-055').recipeIds.length,1);assert.equal(pack.foods.find(f=>f.id==='food-056').recipeIds.length,2);
 const result={removed:{soy:20,mushroom:14},added:{soy:20,mushroom:14},retained:267,total:currentRecipeCount,foods:150,masterUnchanged:true,imageHashesMatched:34,duplicateIds:0,brokenReferences:0,ambiguous:fixture.ambiguous,mappingCorrections:fixture.mappings.length};
 await writeFile(new URL('.qa/soy-mushroom-data-results.json',root),JSON.stringify(result,null,2));return result;
}
if(process.argv[1]?.endsWith('test-soy-mushroom-recipes.mjs'))console.log(await runSoyMushroomTests());
