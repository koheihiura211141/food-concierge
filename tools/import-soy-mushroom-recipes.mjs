import {readFile,writeFile,copyFile,unlink,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateSoyMushroomRecipe} from '../assets/js/soy-mushroom-recipe-calculation.js';

const root=new URL('../',import.meta.url);
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
const sources={soy:process.argv[2]||'.qa/soy-import/soy_all20',mushroom:process.argv[3]||'.qa/mushroom-import/mushroom_all14'};
await stat(new URL('.qa/before-soy-mushroom-recipes-20261207.zip',root));
const original=await read('recipe_pack/recipes.json');
const masterText=await readFile(new URL('assets/data/foods.json',root)), master=JSON.parse(masterText);
const foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
const incoming=[];
for(const [group,source] of Object.entries(sources)){
  const data=(await read(source+'/recipes.json')).recipes;
  assert.equal(data.length,group==='soy'?20:14);
  incoming.push(...data.map(input=>({group,source,input})));
}
assert.equal(new Set(incoming.map(r=>r.input.id)).size,34);
// 木綿・絹ごし豆腐(food-055/056)は対象外。主材料であることだけで削除判定する。
const targets=new Set([...Array.from({length:10},(_,i)=>'food-'+String(57+i).padStart(3,'0')),...Array.from({length:7},(_,i)=>'food-'+String(97+i).padStart(3,'0'))]);
assert.deepEqual(new Set(incoming.map(r=>r.input.mainFoodId)),targets);
const incomingIds=new Set(incoming.map(r=>r.input.id));
const removed=original.recipes.filter(r=>targets.has(r.primaryFoodId)&&!incomingIds.has(r.id));
const removedIds=new Set(removed.map(r=>r.id));
const retained=original.recipes.filter(r=>!removedIds.has(r.id)&&!incomingIds.has(r.id));
const ambiguous=retained.filter(r=>!r.primaryFoodId&&r.ingredients.some(i=>targets.has(master.find(f=>f.name===i.name)?.imageMappingId)));
const aliases={'白米（乾燥）':'白米','フランスパン':'バゲット','コンソメ':'コンソメ顆粒'};
const method='登録済み食材の可食部100g当たり成分値と現在の参考単価を重量換算し、人数で割って再計算しています。未登録材料・調味料は仮定値です。栄養価・食費は目安です。微量栄養素は未算出です。炊飯後のご飯は炊飯後の概算成分値を使用し、価格は生米相当重量（÷2.2）で換算します。油・調味料は全量計上し、加熱変化・酒の揮発・煮汁や油の残量は未補正です。';
const added=[],mappings=[],corrections=[];
for(const {group,source,input} of incoming){
  assert.match(input.id,group==='soy'?/^soy-[a-j][12]$/:/^mushroom-[a-g][12]$/);
  assert.equal(input.image,'images/'+input.id+'.webp');
  const primary=master.find(f=>f.imageMappingId===input.mainFoodId);
  assert.ok(primary);
  const notes=[method];
  const ingredients=input.ingredients.map(item=>{
    assert.equal(item.unit,'g');assert.ok(Number.isFinite(item.amount)&&item.amount>0);
    let name=aliases[item.name]||item.name;
    if(item.weightState==='炊飯後'){
      assert.equal(name,'白米');name='白米（炊飯後）';
    }
    const matches=foods.filter(f=>f.name===name);assert.ok(matches.length<=1);
    const food=matches[0];
    if(item.foodId!==(food?.imageMappingId??null))mappings.push({recipe:input.id,name:item.name,sourceFoodId:item.foodId,mappedFoodId:food?.imageMappingId??null});
    let state=item.weightState||'';
    if(name==='白米')state='炊飯前・乾燥';
    if(name==='白米（炊飯後）')state='炊飯後重量';
    if(name==='うどん')state='ゆで重量';
    if(name==='スパゲッティ')state='乾燥重量';
    if(name==='高野豆腐')state='乾燥重量・戻す前';
    if(name==='おから')state='生おから';
    if(name==='あずき（ゆで）')state='無糖ゆで・水切り後';
    return {name,sourceName:item.name,amount:item.amount+'g'+(state?'（'+state+'）':''),grams:item.amount,foodId:food?.id??null,isPrimary:food?.id===primary.id,calculationStatus:food?'food-master':'estimated',...(state?{weightState:state}:{})};
  });
  assert.ok(ingredients.some(i=>i.isPrimary),'主材料名を実マスターと照合: '+input.id);
  const steps=structuredClone(input.steps);
  if(input.id==='mushroom-b2'){
    const water=ingredients.find(i=>i.name==='水');
    // 材料欄の水量と、半合の目盛りで調味液込みに調整する工程を一致させる。
    if(water){water.amount=water.grams+'gまで（しょうゆ・酒を含め、半合の目盛りに合わせて調整）';notes.push('炊飯用の水は目安の上限量です。しょうゆ・酒を含めた水加減を機器の半合の目盛りに合わせてください。');}
    notes.push('米75gは0.5合です。半合非対応の炊飯器では全材料を倍量にし、出来上がりの半量を1人分とします。');
  }
  if(ingredients.some(i=>i.name==='高野豆腐'))notes.push('高野豆腐は戻す前の乾燥重量で計算します。戻し水による重量増加は材料量に加算しません。');
  if(ingredients.some(i=>i.name==='おから'))notes.push('おからは生おからです。乾燥おからパウダーの重量と混同しないでください。');
  if(ingredients.some(i=>i.name==='あずき（ゆで）'))notes.push('あずきは無糖のゆであずきを水切りした重量です。加糖のあんこ・ゆであずき缶ではありません。');
  if(ingredients.some(i=>i.name==='めんつゆ（3倍濃縮）'))notes.push('めんつゆは3倍濃縮として計算しています。商品表示に合わせて希釈してください。');
  const recipe=calculateSoyMushroomRecipe({id:input.id,title:input.name,description:input.name+'。'+primary.name+'を主材料にした家庭向けレシピです。',primaryFood:primary.name,primaryFoodId:primary.imageMappingId,servings:input.servings,minutes:input.cookTime,difficulty:'家庭向け',ingredients,steps,notes,image:input.image,imageAlt:input.name+'のAI生成イメージ',imageCredit:'AI生成の完成イメージ画像（実際の調理写真ではありません）',imageType:'ai-generated-webp',reference:{name:new URL(input.referenceUrl).hostname,url:input.referenceUrl},tags:['家庭料理',group==='soy'?'豆類・大豆製品':'きのこ類'],calculationMethod:method},foods);
  assert.ok(!retained.some(r=>r.title.normalize('NFKC')===recipe.title.normalize('NFKC')),'同名の対象外レシピは保持して要確認: '+recipe.title);
  added.push(recipe);
}
const recipes=[...retained,...added];
assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
assert.equal(new Set(recipes.map(r=>r.title.normalize('NFKC'))).size,recipes.length);
const entries=structuredClone(original.foods);
for(const entry of entries){
  for(const key of ['recipeIds','relatedRecipeIds'])entry[key]=entry[key].filter(id=>!removedIds.has(id)&&!incomingIds.has(id));
  for(const r of added){
    if(r.primaryFoodId===entry.id)entry.recipeIds.push(r.id);
    else if(r.ingredients.some(i=>i.name===entry.name))entry.relatedRecipeIds.push(r.id);
  }
}
// 入力・計算・重複検査をすべて終えた後に、データと画像を置換する。
for(const {source,input} of incoming)await copyFile(new URL(source+'/'+input.image,root),new URL('recipe_pack/'+input.image,root));
for(const r of removed)if(!recipes.some(k=>k.image===r.image)){
  assert.match(r.image,/^images\/recipe-\d{3}\.svg$/);await unlink(new URL('recipe_pack/'+r.image,root));
}
await writeFile(new URL('recipe_pack/recipes.json',root),JSON.stringify({...original,description:`食材150種・${recipes.length}レシピ。豆類20品・きのこ類14品を置換登録。`,foods:entries,recipes},null,2)+'\n');
const audit={before:original.recipes.length,after:recipes.length,foodMasterHash:hash(masterText),removed:removed.map(r=>({id:r.id,title:r.title,primaryFoodId:r.primaryFoodId})),retained:retained.map(r=>({id:r.id,hash:hash(JSON.stringify(r))})),added:[],mappings,corrections,ambiguous:ambiguous.map(r=>({id:r.id,title:r.title}))};
for(const {source,input,group} of incoming)audit.added.push({id:input.id,title:input.name,group,sourceHash:hash(JSON.stringify(input)),imageHash:hash(await readFile(new URL(source+'/'+input.image,root)))});
if(removed.length)await writeFile(new URL('tools/soy-mushroom-migration-fixture.json',root),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({removed:removed.length,soy:20,mushroom:14,added:added.filter(r=>!original.recipes.some(k=>k.id===r.id)).length,updated:added.filter(r=>original.recipes.some(k=>k.id===r.id)).length,total:recipes.length,ambiguous:audit.ambiguous,mappingCorrections:mappings.length}));
