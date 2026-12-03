// 未登録調味料の仮定値（100gあたり）。公式成分値・実売価格ではない。
// [kcal, protein, fat, carbohydrate, fiber, yen]
export const condimentEstimates = Object.freeze({
  'みりん':[241,0.3,0,43.2,0,50], '砂糖':[391,0,0,100,0,30],
  '水':[0,0,0,0,0,0], '片栗粉':[338,0.1,0.1,81.6,0,45],
  'ケチャップ':[104,1.6,0.2,27.4,1.7,50], '酒':[107,0.4,0,3.6,0,50],
  'ポン酢':[49,3.4,0,8,0,100], '酢':[25,0.1,0,2.4,0,30],
  '塩':[0,0,0,0,0,20], 'こしょう':[362,10.6,6.2,66.6,25.2,400],
  '小麦粉':[349,8.3,1.5,75.8,2.5,30], '豆板醤':[49,2,2.3,7.9,4.3,150],
  'オイスターソース':[105,7.7,0.3,18.3,0,150], '紅しょうが':[19,0.2,0.1,4.5,1.8,100],
  '和風顆粒だし':[223,24.2,0.3,31.1,0,300]
});

export function calculateMeatRecipe(recipe, foods, primaryName = recipe.primaryFood) {
  if (!recipe.id.startsWith('meat-')) return recipe;
  if (!recipe.primaryFoodNames.includes(primaryName)) primaryName = recipe.primaryFood;
  const ingredients = recipe.ingredients.map(item => {
    const name = item.isPrimary ? primaryName : item.name;
    const food = foods.find(f => f.name === name);
    return {...item, name, foodId: food?.id ?? null};
  });
  const totals = [0,0,0,0,0,0];
  const missingNutrients = [];
  for (const item of ingredients) {
    const food = foods.find(f => f.id === item.foodId);
    const values = food ? ['energy','protein','fat','carbohydrate','fiber'].map(key => {
      if (food[key] === null) { missingNutrients.push(item.name+'（'+({energy:'エネルギー',protein:'たんぱく質',fat:'脂質',carbohydrate:'炭水化物',fiber:'食物繊維'}[key])+'）'); return 0; }
      return food[key];
    }).concat(food.price) : condimentEstimates[item.name];
    if (!values || values.some(v => !Number.isFinite(v))) throw Error('計算用データが不足しています: ' + item.name);
    values.forEach((value,index) => { totals[index] += value * item.grams / 100 / recipe.servings; });
  }
  const [kcal,proteinG,fatG,carbohydrateG,fiberG,cost] = totals.map(n => Math.round(n*10)/10);
  return {...recipe, primaryFood:primaryName, ingredients, nutrition:{kcal,proteinG,fatG,carbohydrateG,fiberG}, costPerServingYen:cost, missingNutrients};
}
