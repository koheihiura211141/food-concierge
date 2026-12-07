import {calculateIngredientRecipe} from './vegetable-recipe-calculation.js';
import {soyMushroomEstimates} from './soy-mushroom-recipe-calculation.js';
// 未登録品だけの100g当たり概算 [kcal, P, F, C, 食物繊維, 円]。
export const eggDairyEstimates=Object.freeze({...soyMushroomEstimates,
 'かまぼこ':[95,12,0.9,9.7,0,160], 'みつば':[18,2,0.1,3,1.5,220],
 'コーンスターチ':[354,0.1,0.1,86.3,0,60], 'バニラエッセンス':[237,0,0,6,0,1200],
 'ベーコン':[400,13,39,0.3,0,180], 'ゼラチン':[344,87.6,0.3,0,0,240],
 '冷凍マンゴー':[68,0.6,0.2,17.2,1.3,180], 'ミント':[44,3.7,0.6,8,6.8,600]
});
export function calculateEggDairyRecipe(recipe,foods){
 if(!recipe.id.startsWith('eggdairy-'))return recipe;
 return calculateIngredientRecipe(recipe,foods,eggDairyEstimates);
}
