import {condimentEstimates} from './meat-recipe-calculation.js';

// 未登録品だけに使用する100g当たりの概算 [kcal, P, F, C, 食物繊維, 円]。
// 炊飯後のご飯は生米マスターと混同せず、価格のみ生米重量相当(1/2.2)で計算する。
export const vegetableEstimates = Object.freeze({...condimentEstimates,
  'マヨネーズ':[668,1.4,76,3.6,0,65], 'サラダ油':[886,0,100,0,0,50],
  'お好み焼きソース':[132,1,0,32,0.5,60], 'かいわれ大根':[21,2.1,0.5,3.3,1.9,100],
  'コンソメ顆粒':[235,7,4,42,0,250], 'だし汁':[2,0.3,0,0.2,0,2],
  '鶏ガラスープの素':[220,7,5,36,0,240], 'バゲット':[289,9.4,1.3,57.5,2.7,100],
  'バジル':[21,2,0.6,4,4,300], 'パセリ':[34,4,0.7,7.8,6.8,200],
  'バター':[700,0.6,81,0,0,250], 'はちみつ':[329,0.3,0,81.9,0,100],
  'レモン汁':[24,0.4,0.2,8.6,0,100], '塩昆布':[193,17,0.3,37,13,400],
  '青じそ':[32,3.9,0.1,7.5,7.3,300], '青ねぎ':[29,1.9,0.3,6.5,3.2,100],
  '青のり':[249,29,5.2,41,35,1000], '粒マスタード':[229,8.1,16,13,4,200],
  '和風だしの素':condimentEstimates['和風顆粒だし'],
  '薄力粉':condimentEstimates['小麦粉'],
  'ご飯（炊飯後）':[156,2.5,0.3,37.1,1.5,null],
  '白米（炊飯後）':[156,2.5,0.3,37.1,1.5,null]
});

export function calculateVegetableRecipe(recipe, foods) {
  if (!recipe.id.startsWith('veg-')) return recipe;
  return calculateIngredientRecipe(recipe, foods);
}

export function calculateIngredientRecipe(recipe, foods, estimates = vegetableEstimates) {
  const totals=[0,0,0,0,0,0], missingNutrients=[];
  for (const item of recipe.ingredients) {
    const food=foods.find(f=>f.id===item.foodId);
    let values;
    if (food) values=['energy','protein','fat','carbohydrate','fiber'].map(key=>{
      if(food[key]===null){missingNutrients.push(item.name+'（'+({energy:'エネルギー',protein:'たんぱく質',fat:'脂質',carbohydrate:'炭水化物',fiber:'食物繊維'}[key])+'）');return 0;}
      return food[key];
    }).concat(food.price);
    else {
      values=estimates[item.name]?.slice();
      if(values && values[5]===null) values[5]=foods.find(f=>f.name==='白米').price/2.2;
    }
    if(!values || values.some(v=>!Number.isFinite(v))) throw Error('計算用データ不足: '+item.name);
    values.forEach((v,i)=>totals[i]+=v*item.grams/100/recipe.servings);
  }
  const [kcal,proteinG,fatG,carbohydrateG,fiberG,costPerServingYen]=totals.map(v=>Math.round(v*10)/10);
  return {...recipe,nutrition:{kcal,proteinG,fatG,carbohydrateG,fiberG},costPerServingYen,missingNutrients};
}
