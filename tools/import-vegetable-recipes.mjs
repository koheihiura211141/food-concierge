import {readFile,writeFile,copyFile,unlink,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateVegetableRecipe} from '../assets/js/vegetable-recipe-calculation.js';

const root=new URL('../',import.meta.url);
const source=globalThis.process?.argv[2] || '.qa/vegetable-import';
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
await stat(new URL('.qa/before-vegetable-recipes-20261203.zip',root));
const original=await read('recipe_pack/recipes.json'), incoming=await read(source+'/recipes.json');
const master=await read('assets/data/foods.json');
const foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
assert.equal(incoming.length,60);
assert.equal(new Set(incoming.map(r=>r.id)).size,60);
const targets=new Set(Array.from({length:30},(_,i)=>'food-'+String(i+67).padStart(3,'0')));
const removed=original.recipes.filter(r=>!r.id.startsWith('veg-') && targets.has(r.primaryFoodId));
const removedIds=new Set(removed.map(r=>r.id));
const incomingIds=new Set(incoming.map(r=>r.id));
const retained=original.recipes.filter(r=>!removedIds.has(r.id)&&!incomingIds.has(r.id));
const ambiguous=retained.filter(r=>!r.primaryFoodId && r.ingredients.some(i=>targets.has(master.find(f=>f.name===i.name)?.imageMappingId)));
const aliases={'スイートコーン（加熱済み粒）':'スイートコーン','鶏卵':'鶏卵（全卵）','白米（生）':'白米','白いりごま':'ごま','白すりごま':'ごま','いりごま':'ごま','わかめ（戻したもの）':'わかめ','しょうゆ':'こいくちしょうゆ','みそ':'米みそ','オリーブ油':'オリーブオイル','ポン酢しょうゆ':'ポン酢'};
const method='登録済み食材の可食部100g当たりの成分値と既存参考価格を重量換算し、人数で割っています。未登録食材・調味料は仮定値です。栄養価・食費は目安です。炊飯後のご飯は炊飯後の概算成分値を使い、価格は炊飯前重量（炊飯後重量÷2.2）で換算しています。加熱損失・煮汁の残量は未反映です。';
const added=[];
for(const input of incoming){
  assert.match(input.id,/^veg-[a-z]{1,2}[12]$/);
  assert.equal(input.image,'images/'+input.id+'.webp');
  const primary=original.foods.find(f=>f.id===input.main_image_ids[0]);
  assert.ok(primary && targets.has(primary.id));
  const ingredients=input.ingredients.map(i=>{
    const name=aliases[i.name]||i.name;
    const food=foods.find(f=>f.name===name);
    if(i.image_id) assert.equal(food?.imageMappingId,i.image_id,'食材ID照合: '+i.name);
    const grams=i.edible_g_estimate??i.amount_g;
    return {name,sourceName:i.name,amount:i.amount_g+'g'+(name==='白米'?'（炊飯前）':name.includes('炊飯後')?'（炊飯後重量）':grams!==i.amount_g?'（可食部約'+grams+'g）':''),grams,purchaseGrams:i.amount_g,foodId:food?.id??null,isPrimary:name===primary.name,calculationStatus:food?'food-master':'estimated'};
  });
  assert.ok(ingredients.some(i=>i.isPrimary));
  const recipe=calculateVegetableRecipe({id:input.id,title:input.name,description:input.name+'。'+primary.name+'を主材料にした家庭向けレシピです。',primaryFood:primary.name,primaryFoodId:primary.id,servings:input.servings,minutes:input.time_minutes,difficulty:'家庭向け',ingredients,steps:input.steps,notes:[method,'材料の分量は表示人数分です。わかめは水戻し後、枝豆はさやを除いた可食部重量を使用します。',input.note],image:input.image,imageAlt:input.image_alt,imageCredit:'AI生成の完成イメージ画像（実際の調理写真ではありません）',imageType:'ai-generated-webp',reference:{name:new URL(input.reference_url).hostname,url:input.reference_url,type:input.reference_type},tags:['家庭料理','野菜類'],calculationMethod:method},foods);
  added.push(recipe);
}
const recipes=[...retained,...added];
assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
assert.equal(new Set(recipes.map(r=>r.title)).size,recipes.length);
const entries=structuredClone(original.foods);
for(const entry of entries){
  for(const key of ['recipeIds','relatedRecipeIds']) entry[key]=entry[key].filter(id=>!removedIds.has(id)&&!incomingIds.has(id));
  for(const r of added){
    if(r.primaryFoodId===entry.id) entry.recipeIds.push(r.id);
    else if(r.ingredients.some(i=>i.name===entry.name)) entry.relatedRecipeIds.push(r.id);
  }
}
for(const r of added) await copyFile(new URL(source+'/'+r.image,root),new URL('recipe_pack/'+r.image,root));
for(const r of removed) if(!recipes.some(k=>k.image===r.image)){
  assert.match(r.image,/^images\/recipe-\d{3}\.svg$/);
  await unlink(new URL('recipe_pack/'+r.image,root));
}
await writeFile(new URL('recipe_pack/recipes.json',root),JSON.stringify({...original,description:`食材150種・${recipes.length}レシピ。野菜類60品を置換登録。`,foods:entries,recipes},null,2)+'\n');
const audit={before:original.recipes.length,after:recipes.length,removed:removed.map(r=>({id:r.id,title:r.title})),added:added.map(r=>({id:r.id,title:r.title,imageHash:hash('')})),updated:incoming.filter(r=>original.recipes.some(o=>o.id===r.id)).length,ambiguous:ambiguous.map(r=>({id:r.id,title:r.title})),retained:retained.map(r=>({id:r.id,hash:hash(JSON.stringify(r))})),foodMasterHash:hash(await readFile(new URL('assets/data/foods.json',root)))};
for(const r of audit.added)r.imageHash=hash(await readFile(new URL('recipe_pack/images/'+r.id+'.webp',root)));
// 再実行時も初回の削除・保持証跡を保存する。
if(removed.length)await writeFile(new URL('tools/vegetable-migration-fixture.json',root),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({before:audit.before,after:audit.after,removed:removed.length,added:60-audit.updated,updated:audit.updated,ambiguous:audit.ambiguous}));
