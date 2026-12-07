import {readFile,writeFile,copyFile,unlink,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateSeafoodRecipe} from '../assets/js/seafood-recipe-calculation.js';

const root=new URL('../',import.meta.url);
const source=process.argv[2] || '.qa/seafood-import/seafood_all48';
const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
await stat(new URL('.qa/before-seafood-recipes-20261207.zip',root));
const original=await read('recipe_pack/recipes.json');
const incoming=(await read(source+'/recipes.json')).recipes;
const masterText=await readFile(new URL('assets/data/foods.json',root));
const master=JSON.parse(masterText);
const foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
const targets=new Set(master.filter(f=>f.category==='魚介類').map(f=>f.imageMappingId));
assert.equal(targets.size,24); assert.equal(incoming.length,48);
assert.equal(new Set(incoming.map(r=>r.id)).size,48);
const aliases={'しらす干し':'シラス干し','えび':'ブラックタイガー','するめいか':'スルメイカ','卵':'鶏卵（全卵）','温泉卵':'鶏卵（全卵）','白いりごま':'ごま','刻みのり':'焼きのり','プレーンヨーグルト':'無糖ヨーグルト','しめじ':'ぶなしめじ','しょうゆ':'こいくちしょうゆ','ぽん酢':'ポン酢','鶏がらスープの素':'鶏ガラスープの素'};
const removed=original.recipes.filter(r=>!r.id.startsWith('seafood-')&&targets.has(r.primaryFoodId));
const removedIds=new Set(removed.map(r=>r.id)), incomingIds=new Set(incoming.map(r=>r.id));
// 同名の既存レシピがあれば既存IDを維持し、旧参照を統合先へ付け替える。
const other=original.recipes.filter(r=>!removedIds.has(r.id)&&!incomingIds.has(r.id));
const merged=new Map();
for(const input of incoming){
  const same=other.filter(r=>r.title===input.name);
  assert.ok(same.length<=1,'同名レシピの統合先が曖昧: '+input.name);
  if(same.length){assert.ok(targets.has(same[0].primaryFoodId),'対象外の同名レシピは上書きしない');merged.set(input.id,same[0].id);}
}
const retained=other.filter(r=>![...merged.values()].includes(r.id));
const ambiguous=retained.filter(r=>!r.primaryFoodId && r.ingredients.some(i=>targets.has(master.find(f=>f.name===i.name)?.imageMappingId)));
const method='登録済み食材の可食部100g当たり成分値と現行の参考単価を重量換算し、人数で割って再計算しています。未登録材料・調味料は仮定値です。栄養価・食費は目安です。微量栄養素は未算出です。炊飯後のご飯は炊飯後の概算成分値を使い、価格は生米相当重量（÷2.2）で換算します。油・調味料は全量計上し、加熱による成分変化・酒の揮発・汁や油の残量は未補正です。';
const added=[],corrections=[],mappings=[];
for(const raw of incoming){
  const input=structuredClone(raw);
  assert.match(input.id,/^seafood-[a-x][12]$/); assert.equal(input.image,'images/'+input.id+'.webp');
  const primaryIngredients=input.ingredients.filter(i=>targets.has(master.find(f=>f.name===(aliases[i.name]||i.name))?.imageMappingId));
  const sourcePrimary=primaryIngredients.find(i=>master.find(f=>f.name===(aliases[i.name]||i.name))?.imageMappingId===input.mainFoodId);
  assert.ok(sourcePrimary,'主材料は名称で確認: '+input.id);
  const primary=master.find(f=>f.name===(aliases[sourcePrimary.name]||sourcePrimary.name));
  const extraNotes=[];
  if(['seafood-g2','seafood-r2'].includes(input.id)){
    input.ingredients=input.ingredients.filter(i=>i.name!=='水');
    input.ingredients.push({name:'水',amount:input.id==='seafood-g2'?84:91,unit:'g',foodId:null});
    input.steps[0]='米75g（0.5合）を研いで浸水し、水気を切る。しょうゆと酒を加え、水を合わせて液体合計約100gにする。炊飯器の0.5合の目盛り・少量炊飯の説明を優先する。';
    input.steps[1]=input.id==='seafood-g2'?'イワシ缶は汁気を切った身70g、顆粒だし、せん切りしょうがをのせて炊飯する。':'ツナ油漬け缶45gと塩昆布をのせて炊飯する。';
    extraNotes.push('炊飯前の米75gは0.5合です。使用機器が0.5合炊飯に非対応の場合は人数分をまとめ、機器指定の水加減に従ってください。浸水時間は調理時間に含みません。');
    corrections.push({id:input.id,change:'米75gに対する1合目盛りを0.5合へ修正。水と調味液を合わせ約100g。'+(input.id==='seafood-g2'?'イワシは汁を切った身重量に統一。':'材料欄に炊飯用の水91gを追加。')});
  }
  if(input.id==='seafood-s1'){
    input.ingredients.push({name:'水',amount:15,unit:'g',foodId:null});
    input.steps[0]='えびは殻と背わたを除き、洗って水気を拭く。片栗粉5gは水15gで溶いておく。';
    input.steps[2]='ケチャップ、豆板醤、しょうゆを加え、えびの中心まで十分加熱する。水溶き片栗粉でとろみをつけ、レタスを添える。';
    corrections.push({id:input.id,change:'材料欄に水溶き片栗粉用の水15gを追加し、洗浄用片栗粉との混同を解消。'});
  }
  if(input.id==='seafood-p2')input.steps[0]='卵にだし汁、酒、砂糖を混ぜる。卵焼き器に油を薄く広げ、数回に分けて巻きながら焼く。';
  if(input.id==='seafood-p2')corrections.push({id:input.id,change:'材料欄のサラダ油を使う工程を明記。しらすは添付画像・元手順どおり上に添える。'});
  if(input.id==='seafood-j2'){
    input.steps[0]='刺身用マグロに塩、こしょうを振る。にんにくは薄切りにする。';
    extraNotes.push('中心をレアに仕上げるため、マグロは刺身用を使用し、調理直前まで冷蔵してください。');
    corrections.push({id:input.id,change:'添付画像・元手順のレア仕上げに合わせ、刺身用マグロの使用を明記。'});
  }
  if(input.id==='seafood-j1'){
    input.steps[0]='みりんと酒を小鍋で一度煮立て、しょうゆを合わせて十分冷ます。刺身用マグロを薄切りにし、冷ましたたれに冷蔵庫で10分ほど漬ける。';
    extraNotes.push('マグロは刺身用を使用し、漬け込み中も冷蔵してください。');
    corrections.push({id:input.id,change:'漬けだれを煮立てて冷ます工程と刺身用・冷蔵の指定を追加。'});
  }
  const ingredients=input.ingredients.map(i=>{
    assert.ok(['g','枚'].includes(i.unit)&&i.amount>0,'材料分量: '+input.id);
    let name=aliases[i.name]||i.name;
    if(i.name==='白米'&&!['seafood-g2','seafood-r2'].includes(input.id)){
      name='白米（炊飯後）'; corrections.push({id:input.id,change:'丼に使う白米150gを炊飯後重量として明示。'});
    }
    if(i.name==='和風だし')name=i.amount<=2?'和風顆粒だし':'だし汁';
    const food=foods.find(f=>f.name===name),grams=i.amount;
    const detail=i.name==='温泉卵'?'（市販の温泉卵・殻を除く）':name==='白米'?'（炊飯前）':name.includes('炊飯後')?'（炊飯後重量）':name==='スパゲッティ'?'（乾燥重量）':name==='アサリ'?'（殻を除いた可食部）':name==='ブラックタイガー'?'（殻を除いた可食部）':name==='ホタテ'?'（貝柱）':'';
    const amount=i.unit==='枚'?i.amount+'枚（約'+grams+'g）':grams+'g'+detail;
    if(i.foodId!==(food?.imageMappingId??null))mappings.push({recipe:input.id,name:i.name,sourceFoodId:i.foodId,mappedFoodId:food?.imageMappingId??null});
    return {name,sourceName:i.name,amount,grams,foodId:food?.id??null,isPrimary:food?.id===primary.id,calculationStatus:food?'food-master':'estimated'};
  });
  if(ingredients.some(i=>i.sourceName==='青じそ'))extraNotes.push('青じそは1枚約1gとして計算しています。');
  if(ingredients.some(i=>i.name==='和風顆粒だし'))extraNotes.push('少量の和風だしは顆粒だしとして計算しています。');
  if(ingredients.some(i=>i.name==='アサリ'))extraNotes.push('アサリは殻なし可食部重量です。殻付き購入重量と区別し、砂抜き時間は調理時間に含めません。');
  if(ingredients.some(i=>i.sourceName==='温泉卵'))extraNotes.push('市販の温泉卵を使用します。栄養・価格は全卵マスターの殻なし重量で近似しています。');
  if(ingredients.some(i=>/缶/.test(i.name)))extraNotes.push('缶詰は材料欄に記載した使用重量で計算しています。汁や油を切ることによる成分差は未補正です。');
  const recipe=calculateSeafoodRecipe({id:merged.get(input.id)||input.id,title:input.name,description:input.name+'。'+primary.name+'を主材料にした家庭向けレシピです。',primaryFood:primary.name,primaryFoodId:primary.imageMappingId,servings:input.servings,minutes:input.cookTime,difficulty:'家庭向け',ingredients,steps:input.steps,notes:[method,...extraNotes],image:input.image,imageAlt:input.name+'のAI生成イメージ',imageCredit:'AI生成の完成イメージ画像（実際の調理写真ではありません）',imageType:'ai-generated-webp',reference:{name:new URL(input.referenceUrl).hostname,url:input.referenceUrl},tags:['家庭料理','魚介類'],calculationMethod:method},foods);
  assert.ok(recipe.ingredients.some(i=>i.isPrimary)); added.push(recipe);
}
const recipes=[...retained,...added];
assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);assert.equal(new Set(recipes.map(r=>r.title)).size,recipes.length);
const entries=structuredClone(original.foods);
for(const entry of entries){
  for(const key of ['recipeIds','relatedRecipeIds'])entry[key]=[...new Set(entry[key].map(id=>merged.get(id)||id).filter(id=>!removedIds.has(id)&&!incomingIds.has(id)))];
  for(const r of added){
    if(r.primaryFoodId===entry.id)entry.recipeIds.push(r.id);
    else if(r.ingredients.some(i=>i.name===entry.name))entry.relatedRecipeIds.push(r.id);
  }
  for(const key of ['recipeIds','relatedRecipeIds'])entry[key]=[...new Set(entry[key])];
}
// 全入力・計算を検証し終えてからファイルを置換する。
for(const r of added)await copyFile(new URL(source+'/'+r.image,root),new URL('recipe_pack/'+r.image,root));
for(const r of removed)if(!recipes.some(k=>k.image===r.image)){
  assert.match(r.image,/^images\/recipe-\d{3}\.svg$/);await unlink(new URL('recipe_pack/'+r.image,root));
}
await writeFile(new URL('recipe_pack/recipes.json',root),JSON.stringify({...original,description:`食材150種・${recipes.length}レシピ。魚介類48品を置換登録。`,foods:entries,recipes},null,2)+'\n');
const fixture={before:original.recipes.length,after:recipes.length,foodMasterHash:hash(masterText),removed:removed.map(r=>({id:r.id,title:r.title,primaryFoodId:r.primaryFoodId})),retained:retained.map(r=>({id:r.id,hash:hash(JSON.stringify(r))})),added:[],ambiguous:ambiguous.map(r=>({id:r.id,title:r.title})),merged:[...merged],corrections,mappings};
for(const r of added)fixture.added.push({id:r.id,title:r.title,sourceHash:hash(JSON.stringify(incoming.find(i=>i.image===r.image))),imageHash:hash(await readFile(new URL(source+'/'+r.image,root)))});
if(removed.length)await writeFile(new URL('tools/seafood-migration-fixture.json',root),JSON.stringify(fixture,null,2)+'\n');
console.log(JSON.stringify({removed:removed.length,added:added.filter(r=>!original.recipes.some(o=>o.id===r.id)).length,updated:added.filter(r=>original.recipes.some(o=>o.id===r.id)).length,total:recipes.length,ambiguous:fixture.ambiguous,mappingCorrections:mappings.length}));
