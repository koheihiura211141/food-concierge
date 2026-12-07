import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateStapleRecipe} from '../assets/js/staple-recipe-calculation.js';
import {parseValue} from './import-foods.mjs';
import {stapleRecipeBasis} from '../assets/js/staple-recipe-basis.js';
import {sampleCleanup} from './current-recipe-migrations.mjs';
const root=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8')),hash=v=>createHash('sha256').update(v).digest('hex');
export async function runStapleTests(){
 const p=await read('recipe_pack/recipes.json'),f=await read('tools/staple-migration-fixture.json'),nuts=await read('tools/nuts-migration-fixture.json').catch(()=>({removed:[]}));
 const bytes=await readFile(new URL('assets/data/foods.json',root)),master=JSON.parse(bytes),foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
 assert.equal(master.length,150);assert.equal(p.foods.length,150);assert.equal(hash(bytes),f.foodMasterHash);assert.equal(f.removed.length,46);assert.equal(f.added.length,54);
 for(const before of f.retained.filter(r=>![...nuts.removed,...sampleCleanup.removed].some(n=>n.id===r.id)))assert.equal(hash(JSON.stringify(p.recipes.find(r=>r.id===before.id))),before.hash,'preserved '+before.id);
 for(const r of f.removed){assert.ok(!p.recipes.some(x=>x.id===r.id));await assert.rejects(stat(new URL('recipe_pack/images/'+r.id+'.svg',root)));}
 for(const [prefix,count]of [['grain-',36],['seaweed-',10],['fishcake-',8]])assert.equal(p.recipes.filter(r=>r.id.startsWith(prefix)).length,count);
 const sourceRecipes=f.sourceRecipes;assert.equal(sourceRecipes.length,54);
 const officialRows=await read('tools/sources/main-rows.json');for(const basis of Object.values(stapleRecipeBasis).filter(b=>b.foodNumber)){const row=officialRows.find(x=>x.B===basis.foodNumber);assert.equal(basis.officialName,row.D);assert.deepEqual(basis.values.slice(0,5),['G','J','M','U','S'].map(k=>parseValue(row[k]).value??0));}
 const incoming=p.recipes.filter(r=>/^(grain|seaweed|fishcake)-/.test(r.id));for(const r of incoming){const source=sourceRecipes.find(s=>s.id===r.id);assert.deepEqual(r.ingredients.map(i=>[i.sourceName,i.grams]),source.ingredients.map(i=>[i.name,i.amount]));assert.equal(r.servings,source.servings);const image=await readFile(new URL('recipe_pack/'+r.image,root));assert.equal(hash(image),f.added.find(x=>x.id===r.id).imageHash);assert.ok(image.subarray(0,4).toString()==='RIFF');assert.ok(r.reference.url.startsWith('https://'));assert.ok(r.notes.join('').includes('栄養価・食費は目安'));assert.ok(r.imageCredit.includes('AI生成'));assert.deepEqual(calculateStapleRecipe(r,foods).nutrition,r.nutrition);assert.ok(r.ingredients.some(i=>i.isPrimary));for(const i of r.ingredients){if(i.foodId)assert.ok(master.some(m=>m.id===i.foodId));if(i.nutritionBasisKey)assert.ok(stapleRecipeBasis[i.nutritionBasisKey]);}}
 for(const r of incoming.filter(x=>x.recipeOnly)){assert.equal(r.primaryFoodId,null);assert.ok(r.primaryFoodEstimate.energy>0);assert.ok(r.primaryFoodEstimate.aliases.length);assert.equal(r.ingredients.find(i=>i.isPrimary).foodId,null);}
 assert.equal(incoming.filter(x=>x.recipeOnly).length,8);
 for(const n of [...Array.from({length:18},(_,i)=>104+i),...Array.from({length:5},(_,i)=>134+i)]){const e=p.foods.find(x=>x.id==='food-'+n);assert.equal(e.recipeIds.length,2);for(const id of e.recipeIds)assert.equal(p.recipes.find(x=>x.id===id).primaryFoodId,e.id);}
 const recipeIds=new Set(p.recipes.map(r=>r.id));assert.equal(recipeIds.size,p.recipes.length);assert.equal(new Set(p.recipes.map(r=>r.title)).size,p.recipes.length);
 for(const e of p.foods)for(const k of ['recipeIds','relatedRecipeIds']){assert.equal(e[k].length,new Set(e[k]).size);for(const id of e[k])assert.ok(recipeIds.has(id));}
 for(const ref of f.legacyReferences)assert.ok(p.foods.find(e=>e.id===ref.foodId)[ref.kind].includes(ref.id));
 assert.equal(stapleRecipeBasis['seaweed:乾燥わかめ'].foodNumber,'09044');assert.equal(stapleRecipeBasis['seaweed:乾燥芽ひじき'].foodNumber,'09050');assert.equal(stapleRecipeBasis['grain:中華麺（蒸し）'].foodNumber,'01049');assert.equal(stapleRecipeBasis['grain:さつまいも'].foodNumber,'02045');
 const r=p.recipes.find(r=>r.id==='grain-a1'),changed=foods.map(f=>f.name==='白米'?{...f,price:f.price+220}:f),a=calculateStapleRecipe(r,foods),b=calculateStapleRecipe(r,changed),grams=r.ingredients.find(i=>i.isPrimary).grams;assert.ok(Math.abs((b.costPerServingYen-a.costPerServingYen)-grams)<0.2);
 const result={removed:46,added:54,grains:36,seaweed:10,fishcake:8,recipeOnlyPrimaryFoods:4,masterUnchanged:true,imageHashesMatched:54,legacyReferencesPreserved:f.legacyReferences.length,brokenReferences:0,total:p.recipes.length};await writeFile(new URL('.qa/staple-data-results.json',root),JSON.stringify(result,null,2));return result;
}
if(process.argv[1]?.endsWith('test-staple-recipes.mjs'))console.log(await runStapleTests());

