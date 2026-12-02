import assert from 'node:assert/strict';
import {readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {matchFood,recipeImageURL} from '../assets/js/recipe-service.js';

export async function runRecipeTests() {
  const pack = JSON.parse(await readFile(new URL('../recipe_pack/recipes.json',import.meta.url),'utf8'));
  const foods = JSON.parse(await readFile(new URL('../assets/data/foods.json',import.meta.url),'utf8'));
  assert.equal(pack.foods.length,150); assert.equal(pack.recipes.length,300);
  for (const entries of [pack.foods,pack.recipes]) assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
  const unmatched = [], mapped = new Set(), images = new Set();
  for (const entry of pack.foods) {
    const food = matchFood(entry.name, foods);
    if (!food) unmatched.push(entry.name); else mapped.add(food.id);
    assert.equal(entry.recipeIds.length,2); assert.equal(new Set(entry.recipeIds).size,2);
    for (const id of entry.recipeIds) {
      const recipe = pack.recipes.find(r=>r.id===id); assert.ok(recipe);
      assert.equal(recipe.primaryFoodId,entry.id); assert.equal(recipe.primaryFood,entry.name);
    }
    for (const id of entry.relatedRecipeIds) assert.ok(pack.recipes.some(r=>r.id===id));
  }
  for (const recipe of pack.recipes) {
    assert.equal(recipe.nutrition,null);
    assert.ok(recipe.ingredients.length && recipe.steps.length && recipe.notes.length);
    assert.ok(recipe.ingredients.some(i=>i.isPrimary && i.name===recipe.primaryFood));
    const url = recipeImageURL(recipe); assert.ok(url); await stat(new URL(url)); images.add(url);
    assert.ok(pack.foods.some(f=>f.id===recipe.primaryFoodId && f.recipeIds.includes(recipe.id)));
  }
  assert.equal(images.size,300);
  assert.equal((await readdir(new URL('../recipe_pack/images/',import.meta.url))).filter(f=>f.endsWith('.svg')).length,300);
  assert.deepEqual(unmatched,[]); assert.equal(mapped.size,150);
  assert.equal(matchFood('鶏むね肉（皮なし）',foods)?.id,'001');
  assert.equal(matchFood('鶏むね肉',foods),null);
  assert.equal(matchFood('food-001',foods),null);
  assert.equal(matchFood(foods[0].name,[foods[0],foods[0]]),null);
  assert.equal(recipeImageURL({image:'../secret.svg'}),null);
  const result={foods:150,recipes:300,images:300,matched:150,unmatched,duplicateIds:0,brokenReferences:0,primaryRecipesPerFood:2};
  await writeFile(new URL('../.qa/recipe-data-results.json',import.meta.url),JSON.stringify(result,null,2));
  return result;
}
if (process.argv[1]?.endsWith('test-recipes.mjs')) console.log(await runRecipeTests());
