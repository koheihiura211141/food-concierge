import assert from 'node:assert/strict';
import {readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {matchFood,recipeImageURL,selectRecipeVersion} from '../assets/js/recipe-service.js';
import {currentRecipeCount} from './current-recipe-migrations.mjs';

export async function runRecipeTests() {
  const pack = JSON.parse(await readFile(new URL('../recipe_pack/recipes.json',import.meta.url),'utf8'));
  const foods = JSON.parse(await readFile(new URL('../assets/data/foods.json',import.meta.url),'utf8'));
  assert.equal(pack.foods.length,150); assert.equal(pack.recipes.length,currentRecipeCount);
  for (const entries of [pack.foods,pack.recipes]) assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
  const unmatched = [], mapped = new Set(), images = new Set();
  for (const entry of pack.foods) {
    const food = matchFood(entry.name, foods);
    if (!food) unmatched.push(entry.name); else mapped.add(food.id);
    const count = entry.id === 'food-001' || entry.id === 'food-002' ? 3 : entry.id === 'food-055' ? 1 : 2; assert.equal(entry.recipeIds.length,count); assert.equal(new Set(entry.recipeIds).size,count);
    for (const id of entry.recipeIds) {
      const canonical = pack.recipes.find(r=>r.id===id); assert.ok(canonical);
      const recipe = selectRecipeVersion(pack,canonical,entry.name);
      assert.ok(recipe.primaryFoodIds ? recipe.primaryFoodIds.includes(entry.id) : recipe.primaryFoodId===entry.id); assert.ok(recipe.primaryFoodNames ? recipe.primaryFoodNames.includes(entry.name) : recipe.primaryFood===entry.name);
    }
    for (const id of entry.relatedRecipeIds) assert.ok(pack.recipes.some(r=>r.id===id));
  }
  for(const version of Object.values(pack.recipeVariants||{}).flat()){
    const url=recipeImageURL(version);assert.ok(url);await stat(new URL(url));images.add(url);
  }
  for (const recipe of pack.recipes) {
    if (recipe.image.endsWith('.webp')) {
      assert.ok(recipe.nutrition.kcal > 0); assert.ok(recipe.costPerServingYen > 0);
      assert.ok(recipe.reference.url.startsWith('https://')); assert.match(recipe.imageCredit,/AI生成/);
      assert.ok(recipe.ingredients.every(i=>i.grams === null || i.grams > 0));
    } else assert.equal(recipe.nutrition,null);
    assert.ok(recipe.ingredients.length && recipe.steps.length && recipe.notes.length);
    assert.ok(recipe.ingredients.some(i=>i.isPrimary && (i.name===recipe.primaryFood || i.foodId===foods.find(f=>f.imageMappingId===recipe.primaryFoodId)?.id)));
    const url = recipeImageURL(recipe); assert.ok(url); await stat(new URL(url)); images.add(url);
    if(recipe.recipeOnly){assert.equal(recipe.primaryFoodId,null);assert.ok(!foods.some(f=>f.name===recipe.primaryFood));assert.ok(recipe.primaryFoodEstimate);}else assert.ok(pack.foods.some(f=>f.id===recipe.primaryFoodId && f.recipeIds.includes(recipe.id)));
  }
  for (const name of ['salad-chicken','chicken-mizore','chicken-ponzu']) {
    const skinless = pack.recipes.find(r=>r.id===name+'-skinless');
    const skinOn = pack.recipes.find(r=>r.id===name+'-skin-on');
    assert.equal(skinless.primaryFood,'鶏むね肉（皮なし）');
    assert.equal(skinOn.primaryFood,'鶏むね肉（皮あり）');
    assert.ok(skinOn.nutrition.kcal > skinless.nutrition.kcal);
  }
  assert.equal(images.size,304);
  assert.equal((await readdir(new URL('../recipe_pack/images/',import.meta.url))).filter(f=>f.endsWith('.svg')).length,0);
  assert.deepEqual(unmatched,[]); assert.equal(mapped.size,150);
  assert.equal(matchFood('鶏むね肉（皮なし）',foods)?.id,'001');
  assert.equal(matchFood('鶏むね肉',foods),null);
  assert.equal(matchFood('food-001',foods),null);
  assert.equal(matchFood(foods[0].name,[foods[0],foods[0]]),null);
  assert.equal(recipeImageURL({image:'../secret.svg'}),null);
  const result={foods:150,recipes:currentRecipeCount,images:304,matched:150,unmatched,duplicateIds:0,brokenReferences:0,primaryRecipesPerFood:{default:2,chickenBreastSkinless:3,chickenBreastSkinOn:3,momenTofu:1,silkenTofu:2}};
  await writeFile(new URL('../.qa/recipe-data-results.json',import.meta.url),JSON.stringify(result,null,2));
  return result;
}
if (globalThis.process?.argv[1]?.endsWith('test-recipes.mjs')) console.log(await runRecipeTests());
