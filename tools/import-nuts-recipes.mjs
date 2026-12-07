import {readFile,writeFile,copyFile,unlink,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateNutsRecipe} from '../assets/js/nuts-recipe-calculation.js';
const root=new URL('../',import.meta.url),source=process.argv[2]||'.qa/nuts-import';
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
await stat(new URL('.qa/before-nuts-recipes-20261207.zip',root));
const original=await read('recipe_pack/recipes.json'),incoming=(await read(source+'/recipes.json')).recipes;
const masterText=await readFile(new URL('assets/data/foods.json',root)),master=JSON.parse(masterText);
const foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
assert.equal(master.length,150);assert.equal(incoming.length,14);
const targets=new Set(incoming.map(r=>{const f=master.find(f=>f.name===r.mainFoodName);assert.ok(f,r.mainFoodName);return f.imageMappingId;}));
const removed=original.recipes.filter(r=>targets.has(r.primaryFoodId)&&/^images\/recipe-\d{3}\.svg$/.test(r.image));
const removedIds=new Set(removed.map(r=>r.id));
const retained=original.recipes.filter(r=>!removedIds.has(r.id));
const aliases={'たら':'マダラ','卵':'鶏卵（全卵）','しょうゆ':'こいくちしょうゆ','生おから':'おから','練りごま':'ごま'};
const method='登録済み食材の公式成分値と既存の参考単価を優先し、材料重量と人数から計算しています。未登録材料は代表値・仮定単価です。栄養価と食費は目安です。微量栄養素は未算出です。加熱・水切りによる成分変化は未補正です。';
const added=[],skipped=[],mappings=[];
for(const raw of incoming){
 assert.match(raw.id,/^nuts-[a-g][12]$/);assert.equal(raw.image,'images/'+raw.id+'.webp');
 if(retained.some(r=>r.id===raw.id)){skipped.push(raw.id);continue;}
 assert.ok(!retained.concat(added).some(r=>r.title.normalize('NFKC')===raw.name.normalize('NFKC')),'同名レシピの要確認: '+raw.name);
 const primary=master.find(f=>f.name===raw.mainFoodName);
 const ingredients=raw.ingredients.map(i=>{
  assert.equal(i.unit,'g');assert.ok(i.amount>0);
  const mappedName=aliases[i.name]||i.name,food=foods.find(f=>f.name===mappedName);
  const name=i.name==='練りごま'?i.name:mappedName;
  mappings.push({recipe:raw.id,sourceName:i.name,name,foodId:food?.id??null});
  return {name,sourceName:i.name,amount:i.amount+'g',grams:i.amount,foodId:food?.id??null,isPrimary:food?.id===primary.id,calculationStatus:i.name==='練りごま'?'official-processed':food?'food-master':'estimated'};
 });
 assert.ok(ingredients.some(i=>i.isPrimary));
 const notes=[method,raw.weightNote,'ごま・ナッツ・卵・乳・小麦・大豆・魚など、使用材料と製品のアレルギー表示を確認してください。写真の盛り付けは一例です。'];
 if(raw.id.startsWith('nuts-c'))notes.push('カシューナッツは無塩素焼きを使用します。マスターのフライ・味付けの代表成分で概算しており、製品の実測値ではありません。製品表示を優先してください。');
 if(raw.id==='nuts-e1')notes.push('練りごまはごまの加工形態として紐づけ、公式成分表05042「ごま ねり」で計算しています。価格は練りごまの仮定単価です。冷蔵庫で1時間以上冷やす時間は調理時間に含みません。');
 if(raw.id==='nuts-f2')notes.push('冷蔵庫で2時間以上冷やす時間は調理時間に含みません。');
 if(raw.id.startsWith('nuts-f'))notes.push('砂糖を加えていない純ココアを使います。調整ココアは代用計算していません。');
 if(['nuts-a2','nuts-d1','nuts-e2','nuts-g1'].includes(raw.id))notes.push('加熱後の冷却時間は調理時間に含みません。');
 added.push(calculateNutsRecipe({id:raw.id,title:raw.name,description:raw.mainFoodName+'を主材料にした家庭向けレシピです。',primaryFood:primary.name,primaryFoodId:primary.imageMappingId,servings:raw.servings,minutes:raw.cookTime,difficulty:'家庭向け',ingredients,steps:raw.steps,notes:notes.filter(Boolean),image:raw.image,imageAlt:raw.name+'のAI生成イメージ',imageCredit:'AI生成の完成イメージ画像（実際の調理写真ではありません）',imageType:'ai-generated-webp',reference:{name:new URL(raw.referenceUrl).hostname,url:raw.referenceUrl},tags:['家庭料理',primary.category],calculationMethod:method},foods));
}
const recipes=[...retained,...added],entries=structuredClone(original.foods);
assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
for(const entry of entries){
 for(const key of ['recipeIds','relatedRecipeIds'])entry[key]=entry[key].filter(id=>!removedIds.has(id));
 for(const r of added){
  if(r.primaryFoodId===entry.id)entry.recipeIds.push(r.id);
  else if(r.ingredients.some(i=>i.foodId===master.find(f=>f.imageMappingId===entry.id)?.id))entry.relatedRecipeIds.push(r.id);
 }
 for(const key of ['recipeIds','relatedRecipeIds'])entry[key]=[...new Set(entry[key])];
 entry.relatedRecipeIds=entry.relatedRecipeIds.filter(id=>!entry.recipeIds.includes(id));
}
if(process.argv.includes('--check')){console.log(JSON.stringify({validated:added.length,removed:removed.length,total:recipes.length}));process.exit(0);}
for(const r of added)await copyFile(new URL(source+'/'+r.image,root),new URL('recipe_pack/'+r.image,root));
for(const r of removed)await unlink(new URL('recipe_pack/'+r.image,root));
await writeFile(new URL('recipe_pack/recipes.json',root),JSON.stringify({...original,description:`食材150種・${recipes.length}レシピ。添付の料理写真を使用。`,foods:entries,recipes},null,2)+'\n');
const audit={before:original.recipes.length,after:recipes.length,foodMasterHash:hash(masterText),removed:removed.map(r=>({id:r.id,title:r.title,primaryFoodId:r.primaryFoodId})),retained:retained.map(r=>({id:r.id,hash:hash(JSON.stringify(r))})),added:[],skipped,mappings,ambiguous:[]};
for(const r of added)audit.added.push({id:r.id,title:r.title,imageHash:hash(await readFile(new URL(source+'/'+r.image,root)))});
if(added.length)await writeFile(new URL('tools/nuts-migration-fixture.json',root),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({removed:removed.length,added:added.length,skipped:skipped.length,total:recipes.length}));
