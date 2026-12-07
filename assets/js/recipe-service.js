// パック内IDや食品番号ではなく、確認済みの食材名で対応する。
// 表記差が生じた場合だけ、状態を確認したうえでこの対応表へ追加する。
export const foodNameAliases = Object.freeze({});
export function matchFood(name, foods) {
  const target = foodNameAliases[name] ?? name;
  const matches = foods.filter(food => food.name === target);
  return matches.length === 1 ? matches[0] : null;
}
export function recipeImageURL(recipe) {
  if (!/^images\/(?:recipe-\d{3}\.svg|(?:seafood-[a-x][12]|veg-(?:[a-z]|a[a-d])[12]|meat-[a-q][12]|salad-chicken|chicken-mizore|chicken-ponzu|tofu-chocolate|tofu-teriyaki|tofu-egg-ankake)\.webp)$/.test(recipe.image)) return null;
  return new URL('../../recipe_pack/' + recipe.image, import.meta.url).href;
}
export async function getRecipePack() {
  const response = await fetch(new URL('../../recipe_pack/recipes.json', import.meta.url));
  if (!response.ok) throw new Error('レシピデータを取得できませんでした。');
  const pack = await response.json();
  if (!Array.isArray(pack.foods) || !Array.isArray(pack.recipes)) throw new Error('レシピデータの形式が正しくありません。');
  return pack;
}
