import {readFile,writeFile,copyFile,unlink,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parseValue,tagsFor} from './import-foods.mjs';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
const root=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8')),hash=v=>createHash('sha256').update(v).digest('hex');
await stat(new URL('.qa/before-grain-seaweed-fishcake-20261207.zip',root));
const masterBytes=await readFile(new URL('assets/data/foods.json',root)),master=JSON.parse(masterBytes),foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries));
const rows=(await read('tools/sources/main-rows.json')).filter(r=>/^\d{5}$/.test(r.B||'')),byNumber=new Map(rows.map(r=>[r.B,r]));
const aliases={'しょうゆ':'こいくちしょうゆ','卵':'鶏卵（全卵）','豚ロース薄切り':'豚ロース肉','豚肩ロース（生）':'豚肩ロース肉','しらす干し':'シラス干し','鶏むね肉（皮なし・生）':'鶏むね肉（皮なし）','かぼちゃ':'西洋かぼちゃ','大豆水煮':'大豆（水煮）','ツナ水煮':'ツナ水煮缶','むき枝豆':'枝豆','白ごま':'ごま','黒ごま':'ごま','すりごま':'ごま','スライスチーズ':'プロセスチーズ','穀物酢':'酢','コンソメ':'コンソメ顆粒','顆粒だし':'和風顆粒だし','マスタード':'粒マスタード','えび':'ブラックタイガー','カニカマ':'かに風味かまぼこ'};
const states={'ご飯':['白米','01088'],'温かいご飯':['白米','01088'],'白米（炊飯後）':['白米','01088'],'玄米（炊飯後）':['玄米','01085'],'オートミール（乾燥）':['オートミール'],'押し麦（乾燥）':['押し麦'],'うどん（ゆで）':['うどん'],'そば（ゆで）':['そば'],'スパゲッティ（乾）':['スパゲッティ'],'そうめん（乾）':['そうめん'],'中華麺（蒸し）':['中華麺','01049'],'乾燥わかめ':['わかめ','09044'],'乾燥芽ひじき':['ひじき','09050'],'生もずく':['もずく','fresh-mozuku']};
const official={'はんぺん':'10385','かまぼこ':'10379','さつま揚げ':'10386','カニカマ':'10376','粉チーズ':'13038','ピザ用チーズ':'13036','きくらげ（戻し）':'08007','トマト缶':'06184','たらこ':'10202','わさび':'17081'};
const basis={};
function officialBasis(number,price,extra={}){const r=byNumber.get(number);assert.ok(r,number);return {foodNumber:number,officialName:r.D,values:['G','J','M','U','S'].map(k=>parseValue(r[k]).value??0).concat(price),salt:parseValue(r.BI).value,missingNutrients:['G','J','M','U','S'].map((k,i)=>parseValue(r[k]).value===null?['エネルギー','たんぱく質','脂質','炭水化物','食物繊維'][i]:null).filter(Boolean),sourceUrl:'https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx',...extra};}
const fallbackEstimates=Object.assign({},...(await Promise.all([1,2,3,4].map(async n=>(await read('.qa/grain-import/estimate_basis_batch'+n+'.json')).foods))));
const groups=[['grain','.qa/grain-import',36],['seaweed','.qa/seaweed-import/seaweed_all10',10],['fishcake','.qa/fishcake-import',8]],converted=[],mappings=[],sourceRecipes=[];
const method='登録食材の公式成分表と既存の参考単価を重量・人数で換算。調理状態が異なる材料は同状態の公式成分値を優先。未登録材料・調味料・状態別単価は添付資料の仮定値を使用。栄養価・食費は目安です。実売価格・製品表示は未照合です。微量栄養素（ヨウ素など）は未算出。加熱変化・煮汁や油の残量・戻し汁への流出は未補正。食塩相当量は算出可能な材料分の概算です。';
for(const [family,dir,count] of groups){const incoming=(await read(dir+'/recipes.json')).recipes;assert.equal(incoming.length,count);for(const raw of incoming){
 sourceRecipes.push({id:raw.id,servings:raw.servings,ingredients:raw.ingredients.map(i=>({name:i.name,amount:i.amount}))});
 const batch=family==='grain'?(raw.id[6]<='d'?1:raw.id[6]<='i'?2:raw.id[6]<='n'?3:4):null;
 const estimates=(await read(dir+(batch?'/estimate_basis_batch'+batch+'.json':'/estimate_basis.json'))).foods;
 const primaryName=aliases[raw.mainFoodName]||raw.mainFoodName,primary=master.find(f=>f.name===primaryName);
 const recipeOnly=!primary;assert.ok(primary||family==='fishcake','Missing primary '+primaryName);
 const notes=[method];if(family==='seaweed')notes.push('乾燥わかめ・乾燥芽ひじきは戻し前重量。戻す際に流出する塩分は差し引いていません。生もずくは塩蔵・塩抜きの公式値を近似として使用し、製品・状態差があります。ヨウ素量は未算出です。');if(family==='fishcake')notes.push('主材料は食材マスター未登録のためレシピ専用の公式代表値で計算しています。練り物の塩分・アレルゲンは製品表示を確認してください。写真のチーズや付け合わせは盛り付け例です。');
 notes.push('ピザ用チーズはゴーダ、スライスチーズはプロセスチーズ、戻したきくらげはゆで状態、マスタードは粒入りの代表値です。');
 const ingredients=raw.ingredients.map(i=>{assert.equal(i.unit,'g');assert.ok(i.amount>0);const state=states[i.name];const name=state?.[0]||aliases[i.name]||i.name;const food=foods.find(f=>f.name===name);let key=null;
 let number=state?.[1]||official[i.name];if(family==='grain'&&raw.id.startsWith('grain-n')&&i.name==='さつまいも')number='02045';
 const sourceEstimate=estimates[i.name]||estimates[name]||fallbackEstimates[i.name]||fallbackEstimates[name];
 if(number){key=family+':'+i.name;let price=sourceEstimate?.[5]??food?.price;if(number==='01088'||number==='01085')price=food.price/2.2;
 if(number==='fresh-mozuku')basis[key]=officialBasis('09038',price,{approximation:'生もずくに対し塩蔵・塩抜き状態を近似使用',salt:null});else basis[key]=officialBasis(number,price,{priceStatus:food&&number===food.foodNumber?'existing-reference':'assumed-state-price',...(['01088','01085'].includes(number)?{priceFoodId:food.id,priceYield:2.2}:{})});
 }else if(!food){key=family+':'+(batch||'')+':'+i.name;assert.ok(sourceEstimate,'Missing estimate '+i.name);basis[key]={values:sourceEstimate,salt:i.name==='塩'?100:['水','砂糖','サラダ油','ごま油','オリーブオイル'].includes(i.name)?0:null,source:'添付資料の仮定値',priceStatus:'assumed'};}
 mappings.push({recipe:raw.id,sourceName:i.name,name,foodId:food?.id??null,basis:key});
 return {name:state?i.name:name,sourceName:i.name,amount:i.amount+'g'+(state?.[1]==='01088'||state?.[1]==='01085'?'（炊飯後）':i.name.startsWith('乾燥')?'（戻し前）':''),grams:i.amount,foodId:food?.id??null,isPrimary:food?food.id===primary?.id:recipeOnly&&(aliases[i.name]||i.name)===primaryName,calculationStatus:key?'state-or-supplementary-estimate':'food-master',...(key?{nutritionBasisKey:key}:{})};});
 assert.ok(ingredients.some(i=>i.isPrimary),'primary '+raw.id);
 const r={id:raw.id,title:raw.name,description:raw.name+'。'+primaryName+'を主材料にした家庭向けレシピです。',primaryFood:primaryName,primaryFoodId:primary?.imageMappingId??null,...(recipeOnly?{recipeOnly:true}:{}),servings:raw.servings,minutes:raw.cookTime,difficulty:'家庭向け',ingredients,steps:raw.steps,notes,image:raw.image,imageAlt:raw.name+'のAI生成イメージ',imageCredit:'AI生成の完成イメージ画像（実際の調理写真ではありません）',imageType:'ai-generated-webp',reference:{name:new URL(raw.referenceUrl).hostname,url:raw.referenceUrl},tags:['家庭料理',family==='grain'?'穀類・いも類':family==='seaweed'?'海藻類':'練り物'],calculationMethod:method};
 if(recipeOnly){const v=basis[ingredients.find(i=>i.isPrimary).nutritionBasisKey].values;const e={name:primaryName,energy:v[0],protein:v[1],fat:v[2],carbohydrate:v[3],fiber:v[4],price:v[5],category:'魚介類',aliases:[raw.mainFoodName,primaryName==='かに風味かまぼこ'?'カニカマ':primaryName],salt:basis[ingredients.find(i=>i.isPrimary).nutritionBasisKey].salt};e.tags=tagsFor(e);r.primaryFoodEstimate=e;}
 converted.push({recipe:r,dir});
 }}
await writeFile(new URL('assets/js/staple-recipe-basis.js',root),'// 100g当たりの公式代表値と添付資料の仮定単価。食材マスターとは別管理。\nexport const stapleRecipeBasis = '+JSON.stringify(basis,null,2)+';\n');
const {calculateStapleRecipe}=await import('../assets/js/staple-recipe-calculation.js?'+Date.now());
const original=await read('recipe_pack/recipes.json'),targets=new Set([...Array.from({length:18},(_,i)=>104+i),...Array.from({length:5},(_,i)=>134+i)].map(i=>'food-'+i));
const removed=original.recipes.filter(r=>targets.has(r.primaryFoodId)&&/^images\/recipe-\d{3}\.svg$/.test(r.image)),removedIds=new Set(removed.map(r=>r.id)),incomingIds=new Set(converted.map(x=>x.recipe.id));
assert.ok(removed.length===46||removed.length===0);const retained=original.recipes.filter(r=>!removedIds.has(r.id)&&!incomingIds.has(r.id));
const added=converted.map(x=>calculateStapleRecipe(x.recipe,foods)),recipes=[...retained,...added],ids=new Set(recipes.map(r=>r.id));assert.equal(ids.size,recipes.length);assert.equal(new Set(recipes.map(r=>r.title)).size,recipes.length);
const recipeAliases={...original.recipeAliases,'recipe-267':'seaweed-a1','recipe-270':'seaweed-b1','recipe-232':'grain-m2','recipe-235':'grain-o1'};
const entries=structuredClone(original.foods);for(const f of entries){for(const k of ['recipeIds','relatedRecipeIds'])f[k]=f[k].map(id=>recipeAliases[id]||id).filter(id=>ids.has(id)&&!incomingIds.has(id));for(const r of added){if(r.primaryFoodId===f.id)f.recipeIds.push(r.id);else if(r.ingredients.some(i=>i.foodId===master.find(m=>m.imageMappingId===f.id)?.id))f.relatedRecipeIds.push(r.id);}for(const k of ['recipeIds','relatedRecipeIds'])f[k]=[...new Set(f[k])];}
const previousFixture=await read('tools/staple-migration-fixture.json').catch(()=>null);
const legacyReferences=previousFixture?.legacyReferences||original.foods.flatMap(f=>['recipeIds','relatedRecipeIds'].flatMap(kind=>f[kind].filter(id=>removedIds.has(id)&&recipeAliases[id]).map(id=>({foodId:f.id,kind,id:recipeAliases[id],oldId:id}))));
for(const ref of legacyReferences){const f=entries.find(e=>e.id===ref.foodId);if(!f[ref.kind].includes(ref.id))f[ref.kind].push(ref.id);}
for(const {recipe:r,dir} of converted)await copyFile(new URL(dir+'/'+r.image,root),new URL('recipe_pack/'+r.image,root));
for(const r of removed)await unlink(new URL('recipe_pack/'+r.image,root));
await writeFile(new URL('recipe_pack/recipes.json',root),JSON.stringify({...original,description:'食材150種・'+recipes.length+'レシピ。穀類・海藻・練り物54品を登録。',foods:entries,recipes,recipeAliases},null,2)+'\n');
const audit={sourceRecipes,legacyReferences,before:original.recipes.length,after:recipes.length,foodMasterHash:hash(masterBytes),removed:removed.map(r=>({id:r.id,title:r.title,primaryFoodId:r.primaryFoodId})),retained:retained.map(r=>({id:r.id,hash:hash(JSON.stringify(r))})),added:await Promise.all(added.map(async r=>({id:r.id,title:r.title,imageHash:hash(await readFile(new URL('recipe_pack/'+r.image,root)))}))),mappings,aliases:{'recipe-267':'seaweed-a1','recipe-270':'seaweed-b1','recipe-232':'grain-m2','recipe-235':'grain-o1'},ambiguous:[],unregisteredPrimary:['はんぺん','かまぼこ','さつま揚げ','かに風味かまぼこ']};
if(removed.length)await writeFile(new URL('tools/staple-migration-fixture.json',root),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({removed:removed.length,added:added.length,total:recipes.length}));





