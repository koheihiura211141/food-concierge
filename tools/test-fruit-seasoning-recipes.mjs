import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {withPrices,applyReferencePrices} from '../assets/js/food-service.js';
import {calculateFruitSeasoningRecipe} from '../assets/js/fruit-seasoning-recipe-calculation.js';
import {fruitSeasoningBasis} from '../assets/js/fruit-seasoning-recipe-basis.js';
import {sampleCleanup} from './current-recipe-migrations.mjs';
import {calculateRecipeForFoods} from '../assets/js/recipe-calculation.js';
const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8')),hash=v=>createHash('sha256').update(v).digest('hex');
export async function runFruitSeasoningTests(){
const pack=await read('recipe_pack/recipes.json'),fixture=await read('tools/fruit-seasoning-migration-fixture.json'),masterBytes=await readFile(new URL('../assets/data/foods.json',import.meta.url)),master=JSON.parse(masterBytes),foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
assert.equal(master.length,150);assert.equal(hash(masterBytes),fixture.foodMasterHash);
const added=pack.recipes.filter(r=>/^(fruit|seasoning)-/.test(r.id));assert.equal(added.length,34);assert.equal(added.filter(r=>r.id.startsWith('fruit-')).length,24);assert.equal(added.filter(r=>r.id.startsWith('seasoning-')).length,10);
assert.equal(new Set(pack.recipes.map(r=>r.id)).size,pack.recipes.length);
for(const r of added){const f=fixture.added.find(x=>x.id===r.id);assert.ok(f,r.id);assert.equal(hash(await readFile(new URL('../recipe_pack/'+r.image,import.meta.url))),f.imageHash,r.id+' image hash');assert.deepEqual(calculateFruitSeasoningRecipe(r,foods).nutrition,r.nutrition);assert.equal(calculateFruitSeasoningRecipe(r,foods).costPerServingYen,r.costPerServingYen);assert.ok(r.minutes>0);assert.ok(r.servings>0);assert.match(r.reference.url,/^https:\/\//);assert.match(r.imageCredit,/AI生成/);assert.ok(r.notes.some(x=>x.includes('目安')));const primary=master.find(x=>x.imageMappingId===r.primaryFoodId);assert.equal(primary.name,r.primaryFood);assert.ok(r.ingredients.some(i=>i.isPrimary&&i.foodId===primary.id));assert.ok(pack.foods.find(f=>f.id===r.primaryFoodId).recipeIds.includes(r.id));for(const i of r.ingredients){assert.ok(i.grams>0);if(i.foodId)assert.ok(master.some(x=>x.id===i.foodId));if(i.nutritionBasisKey)assert.ok(fruitSeasoningBasis[i.nutritionBasisKey]);}assert.equal(pack.recipes.filter(x=>x.title===r.title).length,1,'duplicate title '+r.title);}
const rice=pack.recipes.find(r=>r.id==='seasoning-d1').ingredients.find(i=>i.sourceName==='白米（炊飯後）'),riceBasis=fruitSeasoningBasis[rice.nutritionBasisKey];assert.equal(riceBasis.foodNumber,'01088');assert.equal(riceBasis.values[0],156);assert.equal(rice.grams,160);assert.equal(riceBasis.priceYield,2.2);
const cake=pack.recipes.find(r=>r.id==='fruit-l2');assert.equal(cake.servings,6);assert.equal(cake.ingredients.find(i=>i.sourceName==='レモン汁').nutritionBasisKey,'レモン汁:07156');assert.equal(pack.recipes.find(r=>r.id==='fruit-f1').ingredients.find(i=>i.sourceName==='食パン6枚切り').grams,120);
assert.equal(pack.recipes.find(r=>r.id==='fruit-c1').ingredients.find(i=>i.sourceName==='牛乳').grams,103);
assert.equal(pack.recipes.find(r=>r.id==='seasoning-e2').image,'images/seasoning-e2.webp');assert.equal(fixture.held.length,0);
for(const old of fixture.retained){const r=pack.recipes.find(r=>r.id===old.id);if(sampleCleanup.removed.some(x=>x.id===old.id))assert.ok(!r);else{assert.ok(r,'retained recipe missing '+old.id);assert.equal(hash(JSON.stringify(r)),old.hash,'existing recipe changed '+old.id);}}
const sample=added[0],larger={...sample,servings:sample.servings*2};assert.ok(Math.abs(calculateFruitSeasoningRecipe(larger,foods).nutrition.kcal-sample.nutrition.kcal/2)<0.11);
const banana=pack.recipes.find(r=>r.id==='fruit-a1'),primaryIngredient=banana.ingredients.find(i=>i.isPrimary);
const changedPrices=foods.map(f=>f.id===primaryIngredient.foodId?{...f,price:f.price+100}:f);
assert.ok(Math.abs(calculateRecipeForFoods(banana,changedPrices).costPerServingYen-banana.costPerServingYen-primaryIngredient.grams/banana.servings)<0.11,'献立の個人購入価格による再計算');
assert.equal(calculateFruitSeasoningRecipe(pack.recipes.find(r=>r.id==='meat-a1'),foods),pack.recipes.find(r=>r.id==='meat-a1'));
return {suite:'fruit-seasoning-recipes',passed:true,newRecipes:34,masterFoods:150,photoHashes:34,quantityAndStateChecks:true,retainedRecipesUnchanged:true};
}
if(process.argv[1]?.endsWith('test-fruit-seasoning-recipes.mjs'))console.log(JSON.stringify(await runFruitSeasoningTests()));
