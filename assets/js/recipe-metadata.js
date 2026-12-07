import {format,formatNutrient} from './food-service.js';

export function recipeMetadata(recipe) {
  return `${format(recipe.servings)}人分 · ${format(recipe.minutes)}分 · 概算費用 ${format(recipe.costPerServingYen)}円/人 · カロリー ${formatNutrient(recipe.nutrition?.kcal)}kcal/人 · タンパク質 ${formatNutrient(recipe.nutrition?.proteinG)}g/人`;
}
