import {readFile,writeFile,copyFile,unlink,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateEggDairyRecipe} from '../assets/js/eggdairy-recipe-calculation.js';
const root=new URL('../',import.meta.url),source=process.argv[2]||'.qa/eggdairy-import';
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
await stat(new URL('.qa/before-eggdairy-recipes-20261207.zip',root));
const original=await read('recipe_pack/recipes.json'),incoming=(await read(source+'/recipes.json')).recipes;
const masterText=await readFile(new URL('assets/data/foods.json',root)),master=JSON.parse(masterText);
const foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
assert.equal(incoming.length,20);assert.equal(new Set(incoming.map(r=>r.id)).size,20);
const targets=new Set(Array.from({length:10},(_,i)=>'food-'+String(45+i).padStart(3,'0')));
// 写真付きの既存レシピは対象食材でも保持し、旧SVGレシピだけを置き換える。
const removed=original.recipes.filter(r=>targets.has(r.primaryFoodId)&&/^images\/recipe-\d{3}\.svg$/.test(r.image));
const removedIds=new Set(removed.map(r=>r.id)),incomingIds=new Set(incoming.map(r=>r.id));
const retained=original.recipes.filter(r=>!removedIds.has(r.id)&&!incomingIds.has(r.id));
const aliases={'えび':'ブラックタイガー','いりごま':'ごま','ご飯':'白米（炊飯後）','鶏がらスープの素':'鶏ガラスープの素','キウイ':'キウイフルーツ','低脂肪ヨーグルト':'低脂肪ヨーグルト（無糖）'};
const method='登録済み食材の可食部100g当たり公式成分値と現在の参考単価を重量換算し、人数で割って再計算しています。未登録材料・調味料は仮定値です。栄養価・食費は目安です。微量栄養素は未算出です。炊飯後のご飯は炊飯後の概算成分値を使い、価格は生米相当重量（÷2.2）で換算します。加熱変化・酒の揮発・煮汁や油の残量は未補正です。';
const converted=[],mappings=[],corrections=[];
for(const raw of incoming){
 const input=structuredClone(raw);assert.match(input.id,/^eggdairy-[a-j][12]$/);assert.equal(input.image,'images/'+input.id+'.webp');
 const primary=master.find(f=>f.imageMappingId===input.mainFoodId);assert.ok(primary&&targets.has(primary.imageMappingId));
 const notes=[method];
 if(input.id==='eggdairy-c1'){
  input.ingredients.find(i=>i.name==='卵黄').amount=54;
  input.steps[0]='しょうゆとみりんを一度煮立て、十分冷ます。生食期限内の卵から分けた卵黄3個分（約54g）を入れ、冷蔵庫で30分以上漬ける。';
  notes.push('生卵は生食期限内のものを使用し、冷蔵管理して調理後は早めに食べてください。漬け込み時間（30分以上）は調理時間に含みません。','写真の卵黄3個に合わせて約54gで計算しています。卵の大きさで重量は変わります。');
  corrections.push({id:input.id,change:'写真の卵黄3個に合わせ36gから54gへ変更し再計算。生食期限・冷蔵管理・漬け込み時間を明記。'});
 }
 if(input.id==='eggdairy-a2'){
  input.ingredients.push({name:'水',foodId:null,amount:9,unit:'g'});
  input.steps[2]='残りのごま油でトマトを炒め、鶏がらスープの素、砂糖、片栗粉3gを水9gで溶いたものを加える。卵を戻して十分加熱し、長ねぎを散らす。';
  corrections.push({id:input.id,change:'水溶き片栗粉用の水9gを材料に追加。'});
 }
 if(input.id==='eggdairy-e2'){
  input.ingredients.push({name:'水',foodId:null,amount:20,unit:'g'});
  input.steps[0]='ゼラチンを水20gでふやかす。ふやかし方・水量は使用する製品表示を優先する。';
  notes.push('冷やし固める時間は調理時間に含みません。');
  corrections.push({id:input.id,change:'ゼラチンをふやかす水20gを明記。製品表示を優先。'});
 }
 if(input.id==='eggdairy-f1')notes.push('冷蔵庫での漬け込み時間（30分）は調理時間に含みません。');
 if(input.id==='eggdairy-g1')notes.push('冷蔵庫での保存時間（6時間以上）は調理時間に含みません。');
 if(input.id==='eggdairy-g2')notes.push('冷蔵庫での水切り時間（2時間）は調理時間に含みません。','ヨーグルトは水切り前200gの成分を全量計上しています。除いたホエイの成分は差し引いていないため、完成品の栄養価とは異なる概算です。');
 const ingredients=input.ingredients.map(i=>{
  assert.equal(i.unit,'g');assert.ok(Number.isFinite(i.amount)&&i.amount>0);
  const name=aliases[i.name]||i.name,food=foods.find(f=>f.name===name);
  if(i.foodId!==(food?.imageMappingId??null))mappings.push({recipe:input.id,name:i.name,sourceFoodId:i.foodId,mappedFoodId:food?.imageMappingId??null});
  const suffix=name==='白米（炊飯後）'?'（炊飯後重量）':name==='卵黄'?'（約'+(input.id==='eggdairy-c1'?3:2)+'個分）':input.id==='eggdairy-g2'&&name==='低脂肪ヨーグルト（無糖）'?'（水切り前）':'';
  return {name,sourceName:i.name,amount:i.amount+'g'+suffix,grams:i.amount,foodId:food?.id??null,isPrimary:food?.id===primary.id,calculationStatus:food?'food-master':'estimated'};
 });
 assert.ok(ingredients.some(i=>i.isPrimary),'主材料名の照合: '+input.id);
 converted.push(calculateEggDairyRecipe({id:input.id,title:input.name,description:input.name+'。'+primary.name+'を主材料にした家庭向けレシピです。',primaryFood:primary.name,primaryFoodId:primary.imageMappingId,servings:input.servings,minutes:input.cookTime,difficulty:'家庭向け',ingredients,steps:input.steps,notes,image:input.image,imageAlt:input.name+'のAI生成イメージ',imageCredit:'AI生成の完成イメージ画像（実際の調理写真ではありません）',imageType:'ai-generated-webp',reference:{name:new URL(input.referenceUrl).hostname,url:input.referenceUrl},tags:['家庭料理','卵類・乳製品'],calculationMethod:method},foods));
}
const added=[],merged=[],recipeAliases={...original.recipeAliases},recipeVariants=structuredClone(original.recipeVariants||{});
// 同名の既存写真付きレシピはIDも内容も維持し、新しい分量・写真を別の調理例として統合する。
for(const r of converted){
 const same=retained.filter(old=>old.title.normalize('NFKC')===r.title.normalize('NFKC'));
 assert.ok(same.length<=1,'統合先の曖昧な同名レシピ: '+r.title);
 if(same.length){
  const canonical=same[0];assert.ok(canonical.image.endsWith('.webp'));
  recipeAliases[r.id]=canonical.id;
  recipeVariants[canonical.id]=[...(recipeVariants[canonical.id]||[]).filter(v=>v.id!==r.id),r];
  merged.push({incoming:r.id,canonical:canonical.id,title:r.title});
 }else added.push(r);
}
const recipes=[...retained,...added];
assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);assert.equal(new Set(recipes.map(r=>r.title)).size,recipes.length);
const entries=structuredClone(original.foods);
for(const entry of entries){
 for(const key of ['recipeIds','relatedRecipeIds'])entry[key]=entry[key].filter(id=>!removedIds.has(id)&&!incomingIds.has(id));
 for(const r of converted){
  const canonicalId=recipeAliases[r.id]||r.id;
  if(r.primaryFoodId===entry.id){entry.relatedRecipeIds=entry.relatedRecipeIds.filter(id=>id!==canonicalId);entry.recipeIds.push(canonicalId);}
  else if(r.ingredients.some(i=>i.name===entry.name)&&!entry.recipeIds.includes(canonicalId))entry.relatedRecipeIds.push(canonicalId);
 }
 for(const key of ['recipeIds','relatedRecipeIds'])entry[key]=[...new Set(entry[key])];
 if(targets.has(entry.id)){
  const order=converted.filter(r=>r.primaryFoodId===entry.id).map(r=>recipeAliases[r.id]||r.id);
  entry.recipeIds.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
 }
}
for(const input of incoming)await copyFile(new URL(source+'/'+input.image,root),new URL('recipe_pack/'+input.image,root));
for(const r of removed)if(!recipes.some(k=>k.image===r.image))await unlink(new URL('recipe_pack/'+r.image,root));
await writeFile(new URL('recipe_pack/recipes.json',root),JSON.stringify({...original,description:`食材150種・${recipes.length}レシピ。卵・乳製品20調理例を登録。`,foods:entries,recipes,recipeAliases,recipeVariants},null,2)+'\n');
const audit={before:original.recipes.length,after:recipes.length,foodMasterHash:hash(masterText),removed:removed.map(r=>({id:r.id,title:r.title,primaryFoodId:r.primaryFoodId})),retained:retained.map(r=>({id:r.id,hash:hash(JSON.stringify(r))})),added:[],merged,mappings,corrections,ambiguous:[]};
for(const r of converted)audit.added.push({id:r.id,title:r.title,imageHash:hash(await readFile(new URL(source+'/'+r.image,root)))});
if(removed.length)await writeFile(new URL('tools/eggdairy-migration-fixture.json',root),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({removed:removed.length,added:added.filter(r=>!original.recipes.some(k=>k.id===r.id)).length,updated:added.filter(r=>original.recipes.some(k=>k.id===r.id)).length,merged:merged.length,sourceRecipes:20,total:recipes.length,mappingCorrections:mappings.length}));
