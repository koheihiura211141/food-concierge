import {fruitSeasoningBasis} from './fruit-seasoning-recipe-basis.js';
export function calculateFruitSeasoningRecipe(recipe, foods) {
  if (!/^(fruit|seasoning)-/.test(recipe.id)) return recipe;
  const totals=[0,0,0,0,0,0], missingNutrients=[], missingSalt=[]; let salt=0;
  for (const item of recipe.ingredients) {
    const food=foods.find(f=>f.id===item.foodId), basis=fruitSeasoningBasis[item.nutritionBasisKey];
    let values;
    if (basis) {
      values=basis.values.slice();
      for(const key of basis.missingNutrients||[])missingNutrients.push(`${item.name}（${key}）`);
      if(basis.priceFoodId)values[5]=foods.find(f=>f.id===basis.priceFoodId).price/basis.priceYield;
    } else if(food) values=['energy','protein','fat','carbohydrate','fiber'].map(k=>{if(food[k]===null){missingNutrients.push(`${item.name}（${k}）`);return 0;}return food[k];}).concat(food.price);
    if(!values||values.some(v=>!Number.isFinite(v)))throw Error('計算用データ不足: '+item.name);
    const factor=item.grams/100/recipe.servings;
    values.forEach((v,i)=>totals[i]+=v*factor);
    const s=basis?basis.salt:food?.salt;
    if(Number.isFinite(s))salt+=s*factor;else missingSalt.push(item.name);
  }
  const [kcal,proteinG,fatG,carbohydrateG,fiberG,costPerServingYen]=totals.map(v=>Math.round(v*10)/10);
  return {...recipe,nutrition:{kcal,proteinG,fatG,carbohydrateG,fiberG,saltG:Math.round(salt*10)/10},costPerServingYen,missingNutrients,missingSalt:[...new Set(missingSalt)]};
}
