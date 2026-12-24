import {validDate,today} from './validation.js';
export const nutrients={energy:['エネルギー','kcal'],protein:['タンパク質','g'],fat:['脂質','g'],carbohydrate:['炭水化物','g'],fiber:['食物繊維','g'],salt:['食塩相当量','g'],calcium:['カルシウム','mg'],iron:['鉄','mg'],potassium:['カリウム','mg'],magnesium:['マグネシウム','mg'],vitaminA:['ビタミンA（レチノール活性当量）','μgRAE'],vitaminB1:['ビタミンB1','mg'],vitaminB2:['ビタミンB2','mg'],vitaminB6:['ビタミンB6','mg'],vitaminB12:['ビタミンB12','μg'],vitaminC:['ビタミンC','mg'],vitaminD:['ビタミンD','μg'],vitaminE:['ビタミンE（α-トコフェロール）','mg'],folate:['葉酸','μg'],epa:['EPA','mg'],dha:['DHA','mg']};
export const goals={saving:'食費を抑えたい',protein:'タンパク質を摂りたい',diet:'カロリーを抑えたい',fiber:'食物繊維を摂りたい',nutrition:'ビタミン・ミネラルを摂りたい'};
const finite=n=>Number.isFinite(n)?n:null;
export const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const nutrient=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
export function unitPrice(price,weight){return positive(price)&&positive(weight)?finite(price/weight*100):null}
export function nutrientPer100(n,price){return nutrient(n)&&positive(price)?finite(n/price*100):null}
export function proteinCost(price,protein){return positive(price)&&positive(protein)?finite(price/protein*10):null}
export function applyReferencePrices(foods,entries=[]){return foods.map(f=>{const p=entries.filter(p=>p.foodId===f.id&&['verified','estimated'].includes(p.type)&&positive(p.amount)&&positive(p.weight)&&positive(p.edibleRate)&&p.edibleRate<=1&&typeof p.source==='string'&&p.source.trim()&&validDate(p.date)&&p.date<=today()).sort((a,b)=>b.date.localeCompare(a.date))[0];const price=p?unitPrice(p.amount,p.weight*p.edibleRate):null;return {...f,referencePrice:price,priceType:price===null?'missing':p.type,priceSource:price===null?'未取得':p.source,priceSourceKind:price===null?null:p.sourceKind??null,priceDate:price===null?null:p.date,region:p?.region??null,pricePeriod:p?.periodLabel??p?.date??null,priceRetrievedDate:p?.retrievedDate??null,priceSourceUrl:p?.sourceUrl??null,priceOriginalUnit:p?.originalUnit??null,priceWeight:p?.weight??null,priceEdibleRate:p?.edibleRate??null,priceConversionNote:p?.conversionNote??null,priceSpecification:p?.specification??null}})}
export async function getFoods(){const [r,p]=await Promise.all([fetch(new URL('../data/foods.json',import.meta.url)),fetch(new URL('../data/prices.json',import.meta.url))]);if(!r.ok||!p.ok)throw Error('食材データを取得できません。HTTPサーバーで起動し、再読み込みしてください。');const [data,prices]=await Promise.all([r.json(),p.json()]);if(!Array.isArray(data)||!Array.isArray(prices.entries))throw Error('食材・価格データの形式が不正です。');return applyReferencePrices(data,prices.entries)}
// 食材IDは既存の購入・在庫との対応を維持。個人価格は可食部重量で登録する。
export function withPrices(foods,purchases=[]){return foods.map(f=>{const p=purchases.filter(p=>p.foodId===f.id&&unitPrice(p.price,p.weight)!==null&&validDate(p.date)&&p.date<=today()).sort((a,b)=>b.date.localeCompare(a.date)||(b.updatedAt??'').localeCompare(a.updatedAt??''))[0];const price=p?unitPrice(p.price,p.weight):f.referencePrice;return {...f,price,tags:foodTags({...f,price}),priceKind:p?'自分の購入価格':positive(f.referencePrice)?f.priceType==='estimated'?({msrp:'推定参考価格（希望小売価格）',standard_retail:'推定参考価格（標準小売価格）',retailer:'推定参考価格（店舗販売価格）',derived:'推定参考価格（重量仮定）'}[f.priceSourceKind]??'推定参考価格'):'参考価格（統計換算）':'価格未取得',usedDate:p?p.date:(f.pricePeriod??f.priceDate),usedRegion:p?'購入店舗（地域未登録）':f.region,usedSource:p?'手入力'+(p.store?'・'+p.store:''):f.priceSource}})}
export function rank(foods,key='protein'){return foods.map(f=>({...f,value:key==='price'?(positive(f.price)?f.price:null):key==='proteinCost'?proteinCost(f.price,f.protein):nutrientPer100(f[key],f.price)})).filter(f=>f.value!==null).sort((a,b)=>((key==='price'||key==='proteinCost')?a.value-b.value:b.value-a.value)||a.id.localeCompare(b.id))}
export function rankProteinRatio(foods,basis='calories'){const denominator=basis==='calories'?'energy':basis==='fat'?'fat':null;if(!denominator)return [];return foods.filter(f=>nutrient(f.protein)&&positive(f[denominator])).map(f=>({...f,value:finite(f.protein/f[denominator]*(basis==='calories'?100:1))})).filter(f=>f.value!==null).sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id))}
export function rankNutrition(foods,key='protein'){if(!nutrients[key])return [];return foods.filter(f=>nutrient(f[key])).map(f=>({...f,value:f[key]})).sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id))}
const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
export function filterFoods(foods,c){const has=v=>v!==''&&v!==undefined&&v!==null;const excluded=String(c.excluded??'').split(/[,、\s]+/).filter(Boolean).map(normalize);const words=normalize(c.q).trim().split(/\s+/).filter(Boolean);return foods.filter(f=>{const text=normalize([f.name,f.officialName,...(f.aliases??[]),...(f.tags??[]),f.state].join(' '));return words.every(w=>text.includes(w))&&(!c.category||f.category===c.category)&&!(Array.isArray(c.excludedCategories)&&c.excludedCategories.includes(f.category))&&!excluded.some(x=>normalize([f.name,...(f.aliases??[])].join(' ')).includes(x))&&(!has(c.maxPrice)||positive(f.price)&&f.price<=Number(c.maxPrice))&&(!has(c.minProtein)||nutrient(f.protein)&&f.protein>=Number(c.minProtein))&&(!has(c.maxCalories)||nutrient(f.energy)&&f.energy<=Number(c.maxCalories))&&(!has(c.maxFat)||nutrient(f.fat)&&f.fat<=Number(c.maxFat))&&(!has(c.minFiber)||nutrient(f.fiber)&&f.fiber>=Number(c.minFiber))})}
export function recommend(foods,c){const goal=goals[c.goal]?c.goal:'protein';const key=goal==='nutrition'?(['calcium','iron','vitaminC'].includes(c.nutrient)?c.nutrient:'calcium'):goal==='fiber'?'fiber':'protein';const cost=goal==='saving'||c.evaluation==='cost';return filterFoods(foods,c).filter(f=>goal==='diet'?positive(f.energy)&&nutrient(f.protein)&&nutrient(f.fat):goal==='saving'?positive(f.price):nutrient(f[key])&&(!cost||positive(f.price))).map(f=>{const score=goal==='saving'?1/f.price:goal==='diet'?(f.protein+1)/(f.energy*(1+f.fat/10)):cost?nutrientPer100(f[key],f.price):f[key];return {...f,score,reason:goal==='saving'?'100gあたり'+format(f.price)+'円。価格の低い順で提案。':goal==='diet'?'100gあたり'+formatNutrient(f.energy)+'kcal・タンパク質'+formatNutrient(f.protein)+'g・脂質'+formatNutrient(f.fat)+'g。タンパク質密度と脂質で評価。':(cost?'100円あたり':'可食部100gあたり')+nutrients[key][0]+formatNutrient(score)+nutrients[key][1]+'。'+(cost?'価格あたりの栄養量':'栄養含有量')+'で評価。'}}).filter(f=>Number.isFinite(f.score)).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))}
export function format(n,d=1){return typeof n==='number'&&Number.isFinite(n)?n.toLocaleString('ja-JP',{maximumFractionDigits:d}):'未取得'}
// 微量の栄養素は正の値を0として表示しない。計算用の値は変更しない。
export function formatNutrient(n){return typeof n==='number'&&n>0&&n<0.1?'0.1未満':format(n)}
export function nutritionText(f,key){const status=f.nutritionQualifiers?.[key];if(status==='trace'||status==='estimated-trace')return 'Tr（微量）';if(!nutrient(f[key]))return '未収載';return formatNutrient(f[key])+(status==='official-estimated'?'（公式推計）':'')}

export const avoidanceOptions={fat:'脂質',energy:'カロリー',salt:'塩分',carbohydrate:'炭水化物'};
export function prioritizeLowerNutrients(foods,selected=[]){
 const keys=[...new Set(Array.isArray(selected)?selected:[])].filter(k=>Object.hasOwn(avoidanceOptions,k));
 if(!keys.length)return foods;
 const maxima=Object.fromEntries(keys.map(k=>[k,Math.max(0,...foods.filter(f=>nutrient(f[k])).map(f=>f[k]))]));
 return foods.map((f,index)=>({f,index,burden:keys.every(k=>nutrient(f[k]))?keys.reduce((sum,k)=>sum+(maxima[k]?f[k]/maxima[k]:0),0)/keys.length:Infinity})).sort((a,b)=>a.burden-b.burden||a.index-b.index).map(({f})=>f);
}

export const searchSortOptions={recommended:'おすすめ順',price:'価格が安い順',cost:'100円で摂れる量が多い順',name:'食材名順'};
export function searchCostNutrient(goal){return goal==='fiber'?'fiber':goal==='nutrition'?'calcium':goal==='saving'?'energy':'protein'}
export const goalTags={saving:['節約'],protein:['高タンパク','筋トレ'],diet:['ダイエット'],fiber:['食物繊維'],nutrition:['ビタミン補給','ミネラル補給']};
export function sortSearchResults(foods,c){
 const required=goalTags[c.goal];
 const filtered=filterFoods(foods.map(f=>({...f,tags:foodTags(f)})),c).filter(f=>!required||required.some(tag=>(f.tags??[]).includes(tag)));
 const nameOrder=(a,b)=>a.name.localeCompare(b.name,'ja')||a.id.localeCompare(b.id);
 if(c.sort==='name')return filtered.slice().sort(nameOrder);
 if(c.sort==='price')return filtered.slice().sort((a,b)=>{const pa=positive(a.price)?a.price:null;const pb=positive(b.price)?b.price:null;return pa===null?(pb===null?nameOrder(a,b):1):pb===null?-1:pa-pb||nameOrder(a,b)});
 if(c.sort==='cost'){
  const key=searchCostNutrient(c.goal);
  return filtered.map(f=>({f,value:nutrientPer100(f[key],f.price)})).sort((a,b)=>a.value===null?(b.value===null?nameOrder(a.f,b.f):1):b.value===null?-1:b.value-a.value||nameOrder(a.f,b.f)).map(({f})=>f);
 }
 return prioritizeLowerNutrients(required?recommend(filtered,{...c,evaluation:'nutrition'}):filtered.slice().sort(nameOrder),c.avoidNutrients);
}

export function foodTags(f){const tags=(f.tags??[]).filter(t=>t!=='節約');return positive(f.price)&&f.price<=100?[...tags,'節約']:tags}
