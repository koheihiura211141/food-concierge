import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scaleAmount} from '../assets/js/recipe-amount.js';

for (const [text,ratio,expected] of [
  ['小さじ1/3',1.5,'小さじ1/2'],
  ['玉ねぎ 1/2個（100g・可食部）',3,'玉ねぎ 1と1/2個（300g・可食部）'],
  ['塩 0.1g',0.5,'塩 0.05g'],
  ['水 100〜150ml',2,'水 200〜300ml'],
  ['大さじ１／２',2,'大さじ1'],
  ['少々',2,'少々'],['適量',3,'適量'],['牛乳 3.5% 100ml',2,'牛乳 3.5% 200ml']
]) assert.equal(scaleAmount(text,ratio),expected);

const pack=JSON.parse(await readFile(new URL('../recipe_pack/recipes.json',import.meta.url)));
for (const recipe of pack.recipes) {
  for (const {amount} of recipe.ingredients) {
    assert.equal(scaleAmount(amount,1),amount);
    if (/\d/.test(amount)) assert.notEqual(scaleAmount(amount,2),amount);
  }
}
console.log('分量換算 OK',pack.recipes.length,'レシピ');
