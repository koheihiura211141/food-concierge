import {currentRecipeCount,latestRemoved} from './current-recipe-migrations.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateSeafoodRecipe} from '../assets/js/seafood-recipe-calculation.js';
import {recipeImageURL} from '../assets/js/recipe-service.js';
const root=new URL('../',import.meta.url);
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
export async function runSeafoodTests(){
 const eggDairyMigration=await read('tools/eggdairy-migration-fixture.json');
 const pack=await read('recipe_pack/recipes.json'),fixture=await read('tools/seafood-migration-fixture.json');
 const masterText=await readFile(new URL('assets/data/foods.json',root));
 assert.equal(hash(masterText),fixture.foodMasterHash);
 const master=JSON.parse(masterText),foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
 assert.equal(master.length,150);assert.equal(pack.foods.length,150);assert.equal(pack.recipes.length,currentRecipeCount);
 assert.equal(fixture.removed.length,48);assert.equal(fixture.retained.length,253);
 assert.deepEqual(fixture.ambiguous,[]);
 const soyMushroomMigration=await read('tools/soy-mushroom-migration-fixture.json');
 for(const r of fixture.retained){
  if([...soyMushroomMigration.removed,...eggDairyMigration.removed,...latestRemoved].some(k=>k.id===r.id)){assert.ok(!pack.recipes.some(k=>k.id===r.id));continue;}
  assert.equal(hash(JSON.stringify(pack.recipes.find(k=>k.id===r.id))),r.hash,'保持: '+r.id);
 }
 for(const r of fixture.removed){
  assert.ok(!pack.recipes.some(k=>k.id===r.id));
  assert.ok(pack.foods.every(f=>![...f.recipeIds,...f.relatedRecipeIds].includes(r.id)));
  await assert.rejects(stat(new URL('recipe_pack/images/'+r.id+'.svg',root)));
 }
 const added=pack.recipes.filter(r=>r.id.startsWith('seafood-'));
 assert.equal(added.length,48);const images=new Set();
 for(const r of added){
  const expected=fixture.added.find(k=>k.id===r.id);assert.equal(r.title,expected.title);
  assert.equal(r.image,'images/'+r.id+'.webp');assert.ok(recipeImageURL(r));
  const image=await readFile(new URL('recipe_pack/'+r.image,root));assert.equal(image.toString('ascii',8,12),'WEBP');
  assert.equal(hash(image),expected.imageHash);images.add(hash(image));
  const calculated=calculateSeafoodRecipe(r,foods);
  assert.deepEqual(calculated.nutrition,r.nutrition);assert.equal(calculated.costPerServingYen,r.costPerServingYen);
  assert.ok(r.nutrition.kcal>0&&r.costPerServingYen>0);assert.match(r.imageCredit,/AI生成/);assert.match(r.calculationMethod,/目安/);assert.match(r.calculationMethod,/微量栄養素は未算出/);
  assert.equal(new URL(r.reference.url).protocol,'https:');
  for(const item of r.ingredients){
   const f=master.find(f=>f.name===item.name);assert.equal(item.foodId,f?.id??null);
   assert.ok(item.grams>0);
   if(f){const entry=pack.foods.find(e=>e.id===f.imageMappingId);assert.ok([...entry.recipeIds,...entry.relatedRecipeIds].includes(r.id));}
   if(item.name==='白米')assert.match(item.amount,/炊飯前/);
   if(item.name.includes('炊飯後'))assert.equal(item.foodId,null);
   if(item.name==='アサリ')assert.match(item.amount,/可食部/);
   if(item.name==='スパゲッティ')assert.match(item.amount,/乾燥/);
  }
  // 単価を変更したときの詳細画面用再計算が実際に食材を参照している。
  const primary=foods.find(f=>f.name===r.primaryFood);
  const changed=calculateSeafoodRecipe(r,foods.map(f=>f.id===primary.id?{...f,price:f.price+100}:f));
  const primaryGrams=r.ingredients.filter(i=>i.foodId===primary.id).reduce((n,i)=>n+i.grams,0);
  assert.ok(Math.abs((changed.costPerServingYen-r.costPerServingYen)-primaryGrams/r.servings)<0.11);
 }
 assert.equal(images.size,48);
 for(let n=21;n<=44;n++){
  const f=pack.foods.find(f=>f.id==='food-'+String(n).padStart(3,'0'));
  assert.equal(f.recipeIds.length,2);assert.ok(f.recipeIds.every(id=>id.startsWith('seafood-')));
 }
 for(const f of pack.foods)for(const key of ['recipeIds','relatedRecipeIds']){
  assert.equal(new Set(f[key]).size,f[key].length);for(const id of f[key])assert.ok(pack.recipes.some(r=>r.id===id));
 }
 assert.equal(new Set(pack.recipes.map(r=>r.id)).size,currentRecipeCount);assert.equal(new Set(pack.recipes.map(r=>r.title)).size,currentRecipeCount);
 for(const id of ['seafood-g2','seafood-r2']){
  const r=added.find(r=>r.id===id);
  assert.equal(r.ingredients.find(i=>i.name==='白米').grams,75);
  assert.ok(r.steps.some(s=>s.includes('0.5合')));assert.ok(!r.steps.some(s=>s.includes('1合の目盛り')));
  const liquid=r.ingredients.filter(i=>['水','酒','こいくちしょうゆ'].includes(i.name)).reduce((n,i)=>n+i.grams,0);
  assert.equal(liquid,100);
 }
 for(const id of ['seafood-i2','seafood-j1','seafood-p1'])assert.equal(added.find(r=>r.id===id).ingredients.find(i=>i.name==='白米（炊飯後）').grams,150);
 assert.ok(added.filter(r=>r.ingredients.some(i=>i.name==='アサリ')).every(r=>r.notes.some(n=>n.includes('砂抜き時間は調理時間に含めません'))));
 const result={removed:48,added:48,retained:253,foods:150,total:currentRecipeCount,masterUnchanged:true,imageHashesMatched:48,duplicateIds:0,brokenReferences:0,ambiguous:fixture.ambiguous,mappingCorrections:fixture.mappings.length};
 await writeFile(new URL('.qa/seafood-data-results.json',root),JSON.stringify(result,null,2));return result;
}
if(process.argv[1]?.endsWith('test-seafood-recipes.mjs'))console.log(await runSeafoodTests());
