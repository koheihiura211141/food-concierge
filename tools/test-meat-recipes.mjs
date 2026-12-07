import {currentRecipeCount,latestRemoved} from './current-recipe-migrations.mjs';
import assert from 'node:assert/strict';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateMeatRecipe} from '../assets/js/meat-recipe-calculation.js';
const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const hash=value=>createHash('sha256').update(value).digest('hex');
export async function runMeatTests(){
 const eggDairyMigration=await read('tools/eggdairy-migration-fixture.json');
 const pack=await read('recipe_pack/recipes.json'),fixture=await read('tools/meat-migration-fixture.json');
 const masterText=await readFile(new URL('../assets/data/foods.json',import.meta.url),'utf8');
 assert.equal(hash(masterText),fixture.foodMasterHash,'150品目マスターを一切変更しない');
 const master=JSON.parse(masterText),foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
 assert.equal(pack.recipes.length,currentRecipeCount);
 const vegetableMigration=await read('tools/vegetable-migration-fixture.json');
 const seafoodMigration=await read('tools/seafood-migration-fixture.json');
 const soyMushroomMigration=await read('tools/soy-mushroom-migration-fixture.json');
 for(const old of fixture.retained){
  if([...vegetableMigration.removed,...seafoodMigration.removed,...soyMushroomMigration.removed,...eggDairyMigration.removed,...latestRemoved].some(r=>r.id===old.id)){assert.ok(!pack.recipes.some(r=>r.id===old.id));continue;}
  assert.equal(hash(JSON.stringify(pack.recipes.find(r=>r.id===old.id))),old.hash,old.id+'を変更しない');
 }
 for(const old of fixture.removed){
  assert.ok(!pack.recipes.some(r=>r.id===old.id));
  assert.ok(pack.foods.every(f=>![...f.recipeIds,...f.relatedRecipeIds].includes(old.id)));
  await assert.rejects(stat(new URL('../recipe_pack/images/'+old.id+'.svg',import.meta.url)));
 }
 const added=pack.recipes.filter(r=>r.id.startsWith('meat-'));
 assert.equal(added.length,34);
 assert.deepEqual([added.filter(r=>/^meat-[a-f]/.test(r.id)).length,added.filter(r=>/^meat-[g-l]/.test(r.id)).length,added.filter(r=>/^meat-[m-o]/.test(r.id)).length,added.filter(r=>/^meat-[p-q]/.test(r.id)).length],[12,12,6,4]);
 assert.equal(new Set(pack.recipes.map(r=>r.title)).size,pack.recipes.length);
 for(const recipe of added){
  const expected=fixture.added.find(r=>r.id===recipe.id);
  assert.equal(recipe.title,expected.title);
  assert.equal(hash(await readFile(new URL('../recipe_pack/'+recipe.image,import.meta.url))),expected.imageHash,'添付画像と完全一致');
  for(const item of recipe.ingredients){
   const food=master.find(f=>f.name===item.name);
   assert.equal(item.foodId,food?.id??null);
   if(food){const entry=pack.foods.find(f=>f.name===food.name);assert.ok([...entry.recipeIds,...entry.relatedRecipeIds].includes(recipe.id));}
  }
  assert.deepEqual(calculateMeatRecipe(recipe,foods).nutrition,recipe.nutrition);
  assert.equal(calculateMeatRecipe(recipe,foods).costPerServingYen,recipe.costPerServingYen);
  assert.equal(new URL(recipe.reference.url).protocol,'https:');
 }
 for(const id of ['meat-a1','meat-a2']){
  const recipe=added.find(r=>r.id===id);
  for(const name of ['鶏もも肉（皮なし）','鶏もも肉（皮あり）'])assert.ok(pack.foods.find(f=>f.name===name).recipeIds.includes(id));
  const skinless=calculateMeatRecipe(recipe,foods,'鶏もも肉（皮なし）'),skinOn=calculateMeatRecipe(recipe,foods,'鶏もも肉（皮あり）');
  assert.ok(skinOn.nutrition.kcal>skinless.nutrition.kcal);
  assert.ok(skinOn.nutrition.fatG>skinless.nutrition.fatG);
 }
 const result={removed:fixture.removed.length,added:added.length,retained:fixture.retained.length,masterUnchanged:true,imageHashesMatched:34,duplicateTitles:0,brokenReferences:0};
 await writeFile(new URL('../.qa/meat-test-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
 return result;
}
if(globalThis.process?.argv[1]?.endsWith('test-meat-recipes.mjs'))console.log(await runMeatTests());
