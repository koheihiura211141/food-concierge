import {calculateMeatRecipe} from './meat-recipe-calculation.js';
import {calculateVegetableRecipe} from './vegetable-recipe-calculation.js';
import {calculateSeafoodRecipe} from './seafood-recipe-calculation.js';
import {calculateSoyMushroomRecipe} from './soy-mushroom-recipe-calculation.js';
import {calculateEggDairyRecipe} from './eggdairy-recipe-calculation.js';
import {calculateStapleRecipe} from './staple-recipe-calculation.js';
import {calculateNutsRecipe} from './nuts-recipe-calculation.js';
import {calculateFruitSeasoningRecipe} from './fruit-seasoning-recipe-calculation.js';
export function calculateRecipeForFoods(recipe,foods){
  return [calculateMeatRecipe,calculateVegetableRecipe,calculateSeafoodRecipe,calculateSoyMushroomRecipe,calculateEggDairyRecipe,calculateStapleRecipe,calculateNutsRecipe,calculateFruitSeasoningRecipe].reduce((r,calculate)=>calculate(r,foods),recipe);
}
