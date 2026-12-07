import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {withPrices,applyReferencePrices} from '../assets/js/food-service.js';
import {calculateNutsRecipe,nutsEstimates} from '../assets/js/nuts-recipe-calculation.js';
import {sampleCleanup} from './current-recipe-migrations.mjs';
const read=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
export async function runNutsTests(){
const pack=await read('recipe_pack/recipes.json'),audit=await read('tools/nuts-migration-fixture.json'),raw=await readFile(new URL('../assets/data/foods.json',import.meta.url));
const master=JSON.parse(raw),foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
assert.equal(master.length,150);assert.equal(hash(raw),audit.foodMasterHash);
assert.equal(audit.removed.length,14);assert.equal(audit.added.length,14);
for(const old of audit.retained.filter(r=>!sampleCleanup.removed.some(old=>old.id===r.id)))assert.equal(hash(JSON.stringify(pack.recipes.find(r=>r.id===old.id))),old.hash,old.id+' preserved');
const removed=new Set(audit.removed.map(r=>r.id));
for(const entry of pack.foods)for(const id of [...entry.recipeIds,...entry.relatedRecipeIds])assert.ok(!removed.has(id));
for(const a of audit.added){
 const r=pack.recipes.find(r=>r.id===a.id);assert.ok(r);assert.equal(r.title,a.title);
 assert.equal(hash(await readFile(new URL('../recipe_pack/'+r.image,import.meta.url))),a.imageHash);
 assert.deepEqual(calculateNutsRecipe(r,foods).nutrition,r.nutrition);
 assert.equal(calculateNutsRecipe(r,foods).costPerServingYen,r.costPerServingYen);
 assert.match(r.reference.url,/^https:\/\//);assert.match(r.imageCredit,/AI生成/);
 assert.ok(r.ingredients.some(i=>i.isPrimary));
 assert.ok(pack.foods.find(f=>f.id===r.primaryFoodId).recipeIds.includes(r.id));
}
assert.deepEqual(nutsEstimates['練りごま'].slice(0,5),[646,19,61,15.6,11.2]);
const paste=pack.recipes.find(r=>r.id==='nuts-e1').ingredients.find(i=>i.name==='練りごま');
assert.equal(paste.foodId,master.find(f=>f.name==='ごま').id);
assert.ok(pack.recipes.find(r=>r.id==='nuts-c1').notes.some(n=>n.includes('フライ・味付け')));
assert.ok(pack.recipes.find(r=>r.id==='nuts-f2').notes.some(n=>n.includes('2時間')));
assert.ok(pack.recipes.find(r=>r.id==='nuts-g1').primaryFoodId==='food-150');
return {suite:'nuts',passed:true,recipes:14,removed:14,retained:audit.retained.length,master:150};
}
if(process.argv[1]?.endsWith('test-nuts-recipes.mjs'))console.log(JSON.stringify(await runNutsTests()));
