import {calculateIngredientRecipe, vegetableEstimates} from './vegetable-recipe-calculation.js';

// 未登録材料だけに適用する概算値。100g当たり [kcal, P, F, C, 食物繊維, 円]。
// 既存の調味料仮定値を優先し、不足分だけ補う。
export const seafoodEstimates = Object.freeze({...vegetableEstimates,
  '梅干し':[33,0.9,0.2,10.5,3.6,200], '黄パプリカ':[28,0.8,0.2,6.6,1.3,150],
  'パン粉':[369,14,6,63,4,55], 'すだち':[25,0.6,0.1,8.3,0.7,140],
  'めんつゆ':[98,4,0,20,0,60], 'カレー粉':[338,13,12,63,36,500],
  '唐辛子':[270,14,12,58,40,500], '乾燥パセリ':[341,29,5,51,40,1000]
});

export function calculateSeafoodRecipe(recipe, foods) {
  if (!recipe.id.startsWith('seafood-')) return recipe;
  return calculateIngredientRecipe(recipe, foods, seafoodEstimates);
}
