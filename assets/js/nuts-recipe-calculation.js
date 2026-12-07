import {calculateIngredientRecipe} from './vegetable-recipe-calculation.js';
import {eggDairyEstimates} from './eggdairy-recipe-calculation.js';

// 未登録材料だけに用いる可食部100gの概算。練りごまは公式成分表05042。
export const nutsEstimates=Object.freeze({...eggDairyEstimates,
 '練りごま':[646,19,61,15.6,11.2,300],
 'パン粉':[369,14,6.8,63,4,60],
 'ベーキングパウダー':[127,0,0,29,0,180],
 'わさび':[260,3,10,40,4,300],
 '生クリーム':[404,1.9,43,3.1,0,180],
 '酢':[25,0.1,0,2.4,0,30]
});
export function calculateNutsRecipe(recipe,foods){
 if(!recipe.id.startsWith('nuts-'))return recipe;
 // 加工形態の異なる練りごまは、食材の関連付けを保ったまま専用成分値を使う。
 const input={...recipe,ingredients:recipe.ingredients.map(i=>i.name==='練りごま'?{...i,foodId:null}:i)};
 const result=calculateIngredientRecipe(input,foods,nutsEstimates);
 return {...result,ingredients:recipe.ingredients};
}
