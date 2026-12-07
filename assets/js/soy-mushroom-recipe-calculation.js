import {calculateIngredientRecipe} from './vegetable-recipe-calculation.js';
import {seafoodEstimates} from './seafood-recipe-calculation.js';

// 未登録材料のみの100g当たり概算 [kcal, P, F, C, 食物繊維, 円]。
export const soyMushroomEstimates = Object.freeze({...seafoodEstimates,
  'めんつゆ（3倍濃縮）':[98,4,0,20,0,60],
  'さやいんげん':[23,1.8,0.1,5.1,2.4,150],
  'ラー油':[887,0,100,0,0,300],
  'ベーキングパウダー':[127,0,0,29,0,200],
  '切り餅':[223,4,0.6,50.8,0.5,100]
});

export function calculateSoyMushroomRecipe(recipe, foods) {
  if (!/^(?:soy|mushroom)-/.test(recipe.id)) return recipe;
  return calculateIngredientRecipe(recipe, foods, soyMushroomEstimates);
}
