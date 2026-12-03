import {readFile,writeFile,copyFile,unlink,mkdir,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateMeatRecipe} from '../assets/js/meat-recipe-calculation.js';

// 展開先のみを引数で指定。破壊的な置換の前に別途git archiveバックアップを作る。
const root = new URL('../',import.meta.url);
const source = process.argv[2] || '.qa/meat-source';
const read = async path => JSON.parse(await readFile(new URL(path,root),'utf8'));
await stat(new URL('.qa/before-meat-recipes-20261203.zip',root));
const original = await read('recipe_pack/recipes.json');
assert.ok(!original.recipes.some(r=>r.id.startsWith('meat-')),'取り込み済みです');
const incoming = await read(source+'/recipes.json');
assert.equal(incoming.length,34);
const master = await read('assets/data/foods.json');
const foods = withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
const targets = new Set(original.foods.slice(2,20).map(f=>f.name));
const removedIds = new Set(original.foods.filter(f=>targets.has(f.name)).flatMap(f=>[...f.recipeIds,...f.relatedRecipeIds]));
for (const r of original.recipes) if (targets.has(r.primaryFood) || r.ingredients.some(i=>targets.has(i.name))) removedIds.add(r.id);
const removed = original.recipes.filter(r=>removedIds.has(r.id));
const recipes = original.recipes.filter(r=>!removedIds.has(r.id));
const entries = structuredClone(original.foods);
for (const entry of entries) for (const key of ['recipeIds','relatedRecipeIds']) entry[key] = entry[key].filter(id=>!removedIds.has(id));
for (const input of incoming) {
  const primaryFoods = input.main_image_ids.map(id=>{
    const entry=entries.find(f=>f.id===id);
    assert.ok(entry && foods.some(f=>f.name===entry.name && f.imageMappingId===id)); return entry;
  });
  const ingredients = input.ingredients.map(i=>{
    const food=foods.find(f=>f.name===i.name);
    if(i.image_id) assert.equal(food?.imageMappingId,i.image_id);
    const grams=i.edible_g_estimate ?? i.amount_g;
    return {name:i.name,amount:i.name==='白米'?i.amount_g+'g（炊飯前）':i.amount_g!==grams?i.amount_g+'g（骨込み購入重量・可食部約'+grams+'g）':i.amount_g+'g',grams,purchaseGrams:i.amount_g,foodId:food?.id??null,isPrimary:primaryFoods.some(f=>f.name===i.name),calculationStatus:food?'food-master':'estimated'};
  });
  const primary=primaryFoods.find(f=>ingredients.some(i=>i.isPrimary&&i.name===f.name));
  assert.ok(primary);
  const method='登録済み食材は食材マスターの可食部100gの成分値と既存の参考価格を重量換算し、人数で割っています。未登録調味料は仮定値を使用しています。栄養価・食費は目安で、食材や購入価格により変動します。加熱損失・酒の揮発・煮汁の残量は未反映です。';
  const note=input.note.replace(/栄養・(?:食費|費用)は仮[^。]*。?/g,'').trim();
  let recipe={id:input.id,title:input.name,description:input.name+'。'+ingredients.filter(i=>i.foodId).slice(0,3).map(i=>i.name).join('、')+'を使い、'+input.steps.at(-2),primaryFood:primary.name,primaryFoodId:primary.id,primaryFoodIds:primaryFoods.map(f=>f.id),primaryFoodNames:primaryFoods.map(f=>f.name),servings:input.servings,minutes:input.time_minutes,difficulty:'家庭向け',ingredients,steps:input.steps,notes:[method,'材料の分量は表示人数分です。白米は炊飯前重量、手羽元は購入重量と可食重量を区別しています。',...(note?[note]:[])],image:input.image,imageAlt:input.image_alt,imageCredit:'AI生成の完成イメージ画像（実際の調理写真ではありません）',imageType:'ai-generated-webp',reference:{name:new URL(input.reference_url).hostname,url:input.reference_url,type:input.reference_type},tags:['家庭料理',primary.category],calculationMethod:method};
  recipe=calculateMeatRecipe(recipe,foods);
  recipes.push(recipe);
  for(const entry of entries){
    if(recipe.primaryFoodIds.includes(entry.id)) entry.recipeIds.push(recipe.id);
    else if(ingredients.some(i=>i.name===entry.name)) entry.relatedRecipeIds.push(recipe.id);
  }
  await copyFile(new URL(source+'/'+input.image,root),new URL('recipe_pack/'+input.image,root));
}
assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
assert.equal(new Set(recipes.map(r=>r.title)).size,recipes.length);
const deletedImages=[];
for(const r of removed) if(!recipes.some(kept=>kept.image===r.image)){
  const image = new URL('recipe_pack/'+r.image,root);
  assert.ok(image.href.startsWith(new URL('recipe_pack/images/',root).href));
  await unlink(image); deletedImages.push(r.image);
}
const result={...original,description:`食材150種・${recipes.length}レシピ。肉類34品を置換登録。`,foods:entries,recipes};
await writeFile(new URL('recipe_pack/recipes.json',root),JSON.stringify(result,null,2)+'\n');
await mkdir(new URL('.qa/',root),{recursive:true});
const audit={before:original.recipes.length,after:recipes.length,removed:removed.map(r=>({id:r.id,title:r.title})),added:recipes.filter(r=>r.id.startsWith('meat-')).map(r=>({id:r.id,title:r.title})),deletedImages,links:entries.map(f=>({id:f.id,name:f.name,main:f.recipeIds.filter(id=>id.startsWith('meat-')),related:f.relatedRecipeIds.filter(id=>id.startsWith('meat-'))})).filter(f=>f.main.length||f.related.length)};
await writeFile(new URL('.qa/meat-import-audit.json',root),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({before:audit.before,after:audit.after,removed:removed.length,added:34,deletedImages:deletedImages.length}));
