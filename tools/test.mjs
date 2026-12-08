import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import * as food from '../assets/js/food-service.js';
import * as validation from '../assets/js/validation.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function runTests(baseURL){const results=[];const test=(name,fn)=>{fn();results.push(name)};const raw=JSON.parse(await readFile(path.join(root,'assets/data/foods.json'),'utf8'));const foods=food.withPrices(raw.map((f,i)=>({...f,referencePrice:40+i,priceType:'estimated',priceSource:'テスト専用の固定価格'})));const officialFoods=food.withPrices(raw);
 test('100円・20g → 20g/100円',()=>assert.equal(food.nutrientPer100(20,100),20));
 test('価格などの表示は小数点1桁までで整数に小数を付けない',()=>{assert.equal(food.format(123.456),'123.5');assert.equal(food.format(100),'100');assert.equal(food.format(0),'0');assert.equal(food.format(null),'未取得')});
 test('微量の栄養素は0.1未満・実際のゼロと未収載とTrを区別',()=>{assert.equal(food.nutritionText({iron:0.025},'iron'),'0.1未満');assert.equal(food.nutritionText({iron:0},'iron'),'0');assert.equal(food.nutritionText({iron:null},'iron'),'未収載');assert.equal(food.nutritionText({iron:null,nutritionQualifiers:{iron:'trace'}},'iron'),'Tr（微量）');assert.equal(food.nutritionText({iron:1.234},'iron'),'1.2')});
 test('50円・20g → 40g/100円',()=>assert.equal(food.nutrientPer100(20,50),40));
 test('100円・20g → タンパク質10gは50円',()=>assert.equal(food.proteinCost(100,20),50));
 test('300円・500g → 60円/100g',()=>assert.equal(food.unitPrice(300,500),60));
 for(const n of [0,-1,NaN,Infinity,null,undefined,'100'])test('無効価格 '+String(n),()=>assert.equal(food.nutrientPer100(20,n),null));
 test('ゼロタンパク質で除算しない',()=>assert.equal(food.proteinCost(100,0),null));
 test('栄養の欠損は0にしない',()=>assert.equal(food.nutrientPer100(null,100),null));
 test('栄養0は有効',()=>assert.equal(food.nutrientPer100(0,100),0));
 test('負の栄養は除外',()=>assert.equal(food.nutrientPer100(-1,100),null));
 test('重量0は無効',()=>assert.equal(food.unitPrice(100,0),null));
 test('オーバーフローは無効',()=>assert.equal(food.nutrientPer100(1,Number.MIN_VALUE),null));
 test('150食材・ID重複なし',()=>{assert.equal(raw.length,150);assert.equal(new Set(raw.map(f=>f.id)).size,150)});
 test('公式出典と未取得価格を区別',()=>raw.forEach(f=>{assert.equal(f.priceSource,'未取得');assert.equal(f.priceDate,null);assert.equal(f.referencePrice,null);assert.equal(f.nutritionDate,'2026-12-02');assert.match(f.foodNumber,/^\d{5}$/);assert.match(f.nutritionSource,/日本食品標準成分表/)}));
 test('無効価格・欠損値を順位から除く',()=>assert.deepEqual(food.rank([{id:'1',price:0,protein:10},{id:'2',price:50,protein:null},{id:'3',price:50,protein:10}]).map(f=>f.id),['3']));
 test('栄養ランキング降順',()=>{const r=food.rank(foods);assert.ok(r.every((x,i)=>!i||r[i-1].value>=x.value))});
 test('価格ランキング昇順',()=>{const r=food.rank(foods,'price');assert.ok(r.every((x,i)=>!i||r[i-1].value<=x.value))});
 test('10g必要金額は昇順',()=>{const r=food.rank(foods,'proteinCost');assert.ok(r.every((x,i)=>!i||r[i-1].value<=x.value))});
 test('丸め前の数値で順位決定',()=>assert.equal(food.rank([{id:'1',price:100,protein:20.01},{id:'2',price:100,protein:20.02}])[0].id,'2'));
 const id=raw[0].id;const purchases=[{foodId:id,price:300,weight:500,date:'2026-11-01',updatedAt:'1'},{foodId:id,price:200,weight:500,date:'2026-11-02',updatedAt:'2'},{foodId:id,price:0,weight:500,date:'2026-11-03',updatedAt:'3'},{foodId:id,price:10,weight:1,date:'2026-02-31',updatedAt:'4'}];
 test('最新の有効な購入価格を優先',()=>assert.equal(food.withPrices(raw,purchases)[0].price,40));
 test('未購入は参考価格',()=>assert.equal(food.withPrices(raw,purchases)[1].price,raw[1].referencePrice));
 test('標準ランキングは購入価格を参照しない',()=>assert.equal(food.withPrices(raw)[0].price,raw[0].referencePrice));
 test('同じ購入日なら更新日時で決定',()=>assert.equal(food.withPrices(raw,[{...purchases[0],date:'2026-11-02'},{...purchases[1]}])[0].price,40));
 test('複数条件をANDで適用',()=>{const c={maxPrice:80,minProtein:5,maxFat:6,excluded:'豆腐'};const r=food.filterFoods(foods,c);assert.ok(r.length);assert.ok(r.every(f=>f.price<=80&&f.protein>=5&&f.fat<=6&&!f.name.includes('豆腐')))});
 test('複数カテゴリを除外し他カテゴリを保持',()=>{const categories=[...new Set(foods.map(f=>f.category))].slice(0,2);assert.deepEqual(food.filterFoods(foods,{excludedCategories:categories}),foods.filter(f=>!categories.includes(f.category)))});
 test('除外カテゴリ未選択では全件保持',()=>assert.deepEqual(food.filterFoods(foods,{excludedCategories:[]}),foods));
 test('表示カテゴリも除外されていれば0件',()=>assert.equal(food.filterFoods(foods,{category:foods[0].category,excludedCategories:[foods[0].category]}).length,0));
 test('控えたい栄養素は少ない順を優先し同点では元の順序を保持',()=>{const list=[{id:'a',fat:10},{id:'b',fat:0},{id:'c',fat:0},{id:'d',fat:null}];assert.deepEqual(food.prioritizeLowerNutrients(list,['fat']).map(f=>f.id),['b','c','a','d'])});
 test('控えたい複数項目は単位によらず同じ重みで比較',()=>{const list=[{id:'a',fat:10,energy:0},{id:'b',fat:0,energy:1000},{id:'c',fat:2,energy:200}];assert.deepEqual(food.prioritizeLowerNutrients(list,['fat','energy']).map(f=>f.id),['c','a','b'])});
 test('未選択・不正な控えたい項目は順番を変えない',()=>{const list=[{id:'a',fat:10},{id:'b',fat:0}];assert.deepEqual(food.prioritizeLowerNutrients(list,[]),list);assert.deepEqual(food.prioritizeLowerNutrients(list,['invalid']),list)});
 test('控えたい項目がすべてゼロでも順位が安定',()=>{const list=[{id:'a',salt:0},{id:'b',salt:0}];assert.deepEqual(food.prioritizeLowerNutrients(list,['salt']),list)});
 test('価格順は控えたい栄養素より価格を優先し未取得を末尾へ',()=>{const list=[{id:'a',name:'あ',price:null,fat:0},{id:'b',name:'い',price:50,fat:10},{id:'c',name:'う',price:100,fat:0},{id:'d',name:'え',price:0,fat:0}];assert.deepEqual(food.sortSearchResults(list,{sort:'price',avoidNutrients:['fat']}).map(f=>f.id),['b','c','a','d'])});
 test('食材名順とカテゴリ除外を同時適用',()=>{const list=[{id:'a',name:'う',category:'肉類'},{id:'b',name:'あ',category:'野菜類'},{id:'c',name:'い',category:'野菜類'}];assert.deepEqual(food.sortSearchResults(list,{sort:'name',excludedCategories:['肉類']}).map(f=>f.id),['b','c'])});
 test('栄養コスパ順は目的に合う100円あたりの量で比較し未取得を末尾へ',()=>{const list=[{id:'a',name:'あ',price:100,protein:10,fiber:20,tags:['高タンパク','食物繊維']},{id:'b',name:'い',price:50,protein:10,fiber:1,tags:['高タンパク','食物繊維']},{id:'c',name:'う',price:null,protein:100,fiber:100,tags:['高タンパク','食物繊維']}];assert.deepEqual(food.sortSearchResults(list,{sort:'cost',goal:'protein'}).map(f=>f.id),['b','a','c']);assert.deepEqual(food.sortSearchResults(list,{sort:'cost',goal:'fiber'}).map(f=>f.id),['a','b','c'])});
 test('おすすめ順は目的と控えたい項目を反映',()=>{const list=[{id:'a',name:'あ',protein:20,fat:10,tags:['高タンパク']},{id:'b',name:'い',protein:10,fat:0,tags:['高タンパク']}];assert.deepEqual(food.sortSearchResults(list,{sort:'recommended',goal:'protein'}).map(f=>f.id),['a','b']);assert.deepEqual(food.sortSearchResults(list,{sort:'recommended',goal:'protein',avoidNutrients:['fat']}).map(f=>f.id),['b','a'])});
 test('利用目的は全並び順で対応するタグだけを表示',()=>{for(const sort of ['recommended','price','cost','name'])for(const goal of ['protein','diet','fiber','nutrition','saving']){const result=food.sortSearchResults(foods,{sort,goal});assert.ok(result.length);assert.ok(result.every(f=>food.goalTags[goal].some(t=>f.tags.includes(t))))}});
 test('利用目的の選択なしはタグ・栄養・価格欠損によらず全件保持',()=>{const list=[{id:'a',name:'あ',tags:[]},{id:'b',name:'い',protein:1,tags:['高タンパク']}];for(const sort of ['recommended','price','cost','name'])assert.equal(food.sortSearchResults(list,{goal:'',sort}).length,2)});
 test('節約タグは有効価格100円以下のみ・価格変更で更新',()=>{assert.ok(food.foodTags({price:100}).includes('節約'));for(const price of [101,0,null,undefined])assert.ok(!food.foodTags({price,tags:['節約']}).includes('節約'))});
 test('検索0件を返せる',()=>assert.equal(food.filterFoods(foods,{q:'存在しない食材'}).length,0));
 test('カテゴリ条件',()=>assert.ok(food.filterFoods(foods,{category:'肉類'}).every(f=>f.category==='肉類')));
 for(const goal of Object.keys(food.goals))test('目的別提案 '+goal,()=>{const r=food.recommend(foods,{goal});assert.ok(r.length);assert.ok(r.every(f=>Number.isFinite(f.score)&&typeof f.reason==='string'))});
 test('ビタミン欠損を提案から除く',()=>assert.ok(food.recommend(foods,{goal:'nutrition',nutrient:'vitaminC'}).every(f=>f.vitaminC!==null)));
 test('不正な栄養パラメータでも表示可能',()=>assert.ok(food.recommend(foods,{goal:'nutrition',nutrient:'invalid'}).length));
 test('無効な日付を除外',()=>{assert.equal(validation.validDate('2026-02-31'),false);assert.equal(validation.validDate('2026-02-28'),true);assert.equal(validation.validDate('2026-13-01'),false)});
 test('購入の必須項目検証',()=>assert.equal(Object.keys(validation.purchaseErrors({})).length,4));
 test('正しい購入の検証',()=>assert.deepEqual(validation.purchaseErrors({foodId:id,price:300,weight:500,date:validation.today()}),{}));
 const map=new Map();const local={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const document={body:{dataset:{page:'index'}}};const context=vm.createContext({console,URL,URLSearchParams,Date,Intl,Math,crypto:globalThis.crypto,localStorage:local,document});const cache=new Map();
 // VM自身に依存モジュールのリンクを任せ、共有依存の並行ロードも同じPromiseにまとめる。
 const moduleLoads=new Map();
 function getModule(file){file=path.resolve(file);if(!moduleLoads.has(file))moduleLoads.set(file,(async()=>{const source=await readFile(file,'utf8');const m=new vm.SourceTextModule(source,{context,identifier:file,initializeImportMeta(meta){meta.url=pathToFileURL(file).href}});cache.set(file,m);return m})());return moduleLoads.get(file)}
 async function load(file){const m=await getModule(file);if(m.status==='unlinked')await m.link((spec,ref)=>getModule(path.resolve(path.dirname(ref.identifier),spec)));return m}
 const storageModule=await load(path.join(root,'assets/js/storage.js'));await storageModule.evaluate();const storage=storageModule.namespace;
 test('初回は空データ',()=>assert.deepEqual(JSON.parse(JSON.stringify(storage.read('purchases'))),[]));
 test('保存・再読み込み',()=>{assert.equal(storage.save('session',true),true);assert.equal(storage.read('session'),true)});
 test('複数選択の検索条件を保存・復元',()=>{const value={'public-foods':{q:'',excludedCategories:['肉類','魚介類'],avoidNutrients:['fat','salt']}};assert.equal(storage.save('search',value),true);assert.deepEqual(JSON.parse(JSON.stringify(storage.read('search'))),value)});
 test('不正JSONから復帰',()=>{map.set('food-concierge:v1:settings','{broken');assert.equal(storage.read('settings').displayName,'ゲスト');assert.ok(storage.storageError())});
 test('型が破損した購入データから復帰',()=>{map.set('food-concierge:v1:purchases','[{"id":"x","foodId":"001"}]');assert.equal(storage.read('purchases').length,0)});
 test('初期化は専用キーだけを削除',()=>{map.set('other-app','keep');storage.reset();assert.equal(map.get('other-app'),'keep');assert.equal(storage.read('session'),false)});
 test('既存データがあっても保存失敗時は一時値を優先',()=>{storage.reset();storage.save('session',false);local.setItem=()=>{throw Error('denied')};assert.equal(storage.save('session',true),false);assert.equal(storage.read('session'),true);local.setItem=(k,v)=>map.set(k,v);storage.reset()});
 test('保存不可時は失敗を通知し一時値を保持',()=>{local.setItem=()=>{throw Error('denied')};assert.equal(storage.save('session',true),false);assert.equal(storage.read('session'),true);assert.match(storage.storageError(),/保存できません/);local.setItem=(k,v)=>map.set(k,v)});
 const pub=await load(path.join(root,'assets/js/pages/public.js'));await pub.evaluate();const extras=await load(path.join(root,'assets/js/pages/extras.js'));await extras.evaluate();const common=cache.get(path.join(root,'assets/js/common.js')).namespace;

 test('公開検索は入口の目的を優先し、通常検索は保存済み目的を選ばない',()=>{
  const previous=storage.read('search');
  storage.save('search',{'public-foods':{goal:'diet'}});
  const stop=Error('初期フォーム取得');
  try{
   for(const [query,goal] of [['',''],['?goal=protein','protein'],['?goal=saving','saving'],['?goal=invalid','']]){
    context.location={search:query};
    const main={innerHTML:'',querySelector(){throw stop}};
    assert.throws(()=>pub.namespace.mountSearch(main,foods,'foods',false),error=>error===stop);
    assert.match(main.innerHTML,/<h1>食材・レシピ検索<\/h1>/);
    const select=main.innerHTML.match(/<select[^>]*name="goal"[^>]*>([\s\S]*?)<\/select>/)[1];
    assert.ok(select.includes('value="'+goal+'" selected'));
   }
   const home=pub.namespace.home(foods);
   assert.ok(home.includes('foods.html?goal=protein'));
   assert.ok(!home.includes('recommend.html'));
  }finally{storage.save('search',previous)}
 });
 const mine=await load(path.join(root,'assets/js/pages/my-recipes.js'));await mine.evaluate();
 const calculator=await load(path.join(root,'assets/js/recipe-calculator.js'));await calculator.evaluate();
 const calculate=calculator.namespace.calculateRecipe;
 const calculatorFoods=[{id:'a',name:'食材A',energy:100,price:80},{id:'b',name:'食材B',energy:200,price:120}];
 test('計算結果は表示の丸め前の精度を保持',()=>{const result=calculate([{id:'a',name:'食材A',energy:123.456,price:78.912}],[{id:'a',grams:100}]);assert.equal(result.calories,123.456);assert.equal(result.price,78.912);assert.equal(food.format(result.calories),'123.5');assert.equal(food.format(result.price),'78.9')});
 test('選択食材のグラム数を合算し1人分のカロリー・価格に換算',()=>{const result=calculate(calculatorFoods,[{id:'a',grams:150},{id:'b',grams:50}],2);assert.equal(result.calories,125);assert.equal(result.price,90)});
 test('食材未選択・不明ID・不正な重量・人数を拒否',()=>{assert.throws(()=>calculate(calculatorFoods,[]));assert.throws(()=>calculate(calculatorFoods,[{id:'unknown',grams:100}]));for(const grams of ['',0,-1,NaN,Infinity,'abc'])assert.throws(()=>calculate(calculatorFoods,[{id:'a',grams}]));for(const servings of [0,-1,1.5,Infinity])assert.throws(()=>calculate(calculatorFoods,[{id:'a',grams:100}],servings))});
 test('欠損をゼロ扱いせず、登録済みゼロと小数の重量を計算',()=>{for(const key of ['energy','price'])assert.throws(()=>calculate([{...calculatorFoods[0],[key]:null}],[{id:'a',grams:100}]));const result=calculate([{...calculatorFoods[0],energy:0,price:0}],[{id:'a',grams:0.5}]);assert.equal(result.calories,0);assert.equal(result.price,0)});
 test('お気に入りの保存・解除を永続化',()=>{storage.save('favorites',['pack:recipe-001']);assert.equal(storage.read('favorites')[0],'pack:recipe-001');storage.save('favorites',[]);assert.equal(storage.read('favorites').length,0)});
 test('写真・URL付きの自作レシピを保存',()=>{const r={id:'own-test',title:'テスト',ingredients:'豆腐 1丁',steps:'切る',photo:'data:image/jpeg;base64,AA==',url:'https://example.com/recipe'};assert.equal(storage.save('myRecipes',[r]),true);assert.equal(storage.read('myRecipes')[0].url,r.url);storage.reset()});

 test('カロリーと値段の未入力・ゼロ・不正値を区別',()=>{assert.equal(mine.namespace.optionalRecipeNumber(''),null);assert.equal(mine.namespace.optionalRecipeNumber('0'),0);assert.equal(mine.namespace.optionalRecipeNumber('123.5'),123.5);for(const v of ['-1','NaN','Infinity'])assert.throws(()=>mine.namespace.optionalRecipeNumber(v));assert.match(mine.namespace.recipeMetrics(null,undefined),/未入力/);assert.match(mine.namespace.recipeMetrics(0,150),/0 kcal/);assert.match(mine.namespace.recipeMetrics(200,150),/150 円/)});
 test('カロリーと値段を保存・旧レシピも読み込める',()=>{const r={id:'metrics',title:'料理',ingredients:'材料',steps:'手順',photo:'',url:''};assert.equal(storage.save('myRecipes',[r]),true);assert.equal(storage.read('myRecipes')[0].title,'料理');assert.equal(storage.save('myRecipes',[{...r,calories:230,price:120}]),true);assert.equal(storage.read('myRecipes')[0].calories,230);assert.equal(storage.save('myRecipes',[{...r,price:-1}]),false);storage.reset()});
 test('参考URLはhttp/httpsだけを許可',()=>{assert.equal(mine.namespace.safeRecipeURL(' https://example.com/recipe '),'https://example.com/recipe');for(const value of ['javascript:alert(1)','data:text/html,test','ftp://example.com','https://user:pass@example.com'])assert.throws(()=>mine.namespace.safeRecipeURL(value));assert.equal(mine.namespace.safeRecipeURL(''),'')});
 test('ハートの登録状態を反映',()=>{storage.save('favorites',['pack:test']);assert.match(mine.namespace.favoriteMarkup('pack:test'),/aria-pressed="true"/);assert.match(mine.namespace.favoriteMarkup('pack:other'),/aria-pressed="false"/);storage.reset()});
 test('ユーザー文字列をエスケープ',()=>assert.equal(common.esc('<img src=x onerror="x">'), '&lt;img src=x onerror=&quot;x&quot;&gt;'));
 test('期限切れ・残量0を手持ちから除く',()=>{const stock=extras.namespace.usableStock([{foodId:'001',quantity:100,expiry:'2026-12-01'},{foodId:'001',quantity:50,expiry:'2026-12-03'},{foodId:'002',quantity:0,expiry:'2026-12-03'}],'2026-12-02');assert.equal(stock['001'],50);assert.equal(stock['002'],undefined)});
 test('レシピの不足量と費用を計算',()=>{const r={ingredients:[['001',120],['021',100],['023',50]]};const info=extras.namespace.recipeInfo(r,foods,[]);assert.equal(info.missing.length,r.ingredients.length);assert.ok(info.price>0);assert.ok(info.protein>0)});
 test('ホームのプレビューは共通ランキング使用',()=>{const html=pub.namespace.home(foods);const ranking=pub.namespace.rankingTable(foods,'protein',3);assert.ok(html.includes(ranking));assert.equal((html.match(/<h1[ >]/g)||[]).length,1)});
 test('無効な食材IDの案内',()=>{context.location={search:'?id=invalid'};const main={innerHTML:''};pub.namespace.detail(main,foods);assert.match(main.innerHTML,/食材が見つかりません/)});
 test('全150食材の詳細と共通画像を生成',()=>{for(const f of officialFoods){context.location={search:'?id='+f.id};const output={innerHTML:''};pub.namespace.detail(output,officialFoods);assert.ok(output.innerHTML.includes(f.foodNumber));assert.ok(output.innerHTML.includes(f.imagePath??'assets/images/food-placeholder.svg'));assert.ok(!/NaN|undefined|Infinity/.test(output.innerHTML));assert.ok(output.innerHTML.includes('可食部100g当たりの公式値'))}});
 const priceData=JSON.parse(await readFile(path.join(root,'assets/data/prices.json'),'utf8'));const referenceFoods=food.withPrices(food.applyReferencePrices(raw,priceData.entries));
 test('鶏むね皮ありの詳細に111円・推定条件・ALICリンクを表示',()=>{context.location={search:'?id=031'};const main={innerHTML:''};pub.namespace.detail(main,referenceFoods);assert.ok(main.innerHTML.includes('111<small> 円 / 可食部100g'));assert.ok(main.innerHTML.includes('推定参考価格'));assert.ok(main.innerHTML.includes('皮の有無が未指定'));assert.ok(main.innerHTML.includes('href="https://lin.alic.go.jp/alic/statis/dome/data2/j_excel/4035a.xlsx"'));assert.ok(main.innerHTML.includes('2026年10月 月次'));assert.ok(pub.namespace.about().includes('ALIC'))});
 test('全150価格は統計出典と商用出典を表示し購入価格を優先',()=>{assert.equal(referenceFoods.filter(f=>f.price>0).length,150);for(const p of priceData.entries){const f=referenceFoods.find(f=>f.id===p.foodId);assert.equal(f.priceSourceKind,p.sourceKind);if(p.sourceKind!=='public_statistics'){assert.match(f.priceKind,/^推定参考価格（/);context.location={search:'?id='+p.foodId};const output={innerHTML:''};pub.namespace.detail(output,referenceFoods);assert.ok(output.innerHTML.includes('参考価格の出典ページを開く'));assert.ok(output.innerHTML.includes(f.priceKind));}}const personal=food.withPrices(food.applyReferencePrices(raw,priceData.entries),[{foodId:'001',price:300,weight:500,date:'2026-12-01'}]);assert.equal(personal.find(f=>f.id==='001').price,60);assert.equal(personal.find(f=>f.id==='001').priceKind,'自分の購入価格');assert.equal(referenceFoods.find(f=>f.id==='001').price,214)});
 test('価格なしの献立を無料と表示しない',()=>{assert.equal(extras.namespace.recipeInfo({ingredients:[['001',120],['021',100],['023',50]]},officialFoods,[]).price,null)});
 test('栄養ランキングは20件ずつ表示',()=>{const html=pub.namespace.rankingTable(officialFoods,'protein',0,'nutrition',1);assert.equal((html.match(/<tr>/g)||[]).length,21)});
 test('2食材を全栄養項目で比較',()=>{const html=pub.namespace.comparisonTable(officialFoods[0],officialFoods[1]);assert.ok(html.includes('可食部100gあたりの比較'));assert.ok(html.includes('EPA'));assert.ok(html.includes('未取得'))});
 test('無効な画像パスはローカル共通画像へ',()=>{assert.ok(pub.namespace.foodImage({...officialFoods[0],imagePath:'https://example.com/a.png'}).includes('food-placeholder.svg'))});
 test('有効な食材詳細と出典表示',()=>{context.location={search:'?id=001'};const main={innerHTML:''};pub.namespace.detail(main,foods);assert.match(main.innerHTML,/鶏むね肉/);assert.match(main.innerHTML,/未取得/)});
 const files=[];async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){if(entry.name.startsWith('.')||entry.name==='node_modules')continue;const p=path.join(dir,entry.name);if(entry.isDirectory())await walk(p);else files.push(p)}}await walk(root);
 const js=files.filter(f=>f.endsWith('.js'));for(const f of js){new vm.SourceTextModule(await readFile(f,'utf8'),{context});results.push('構文 '+path.relative(root,f));const source=await readFile(f,'utf8');for(const match of source.matchAll(/(?:from\s+|import\s*)['"](\.[^'"]+)['"]/g))await stat(path.resolve(path.dirname(f),match[1]))}
 const htmls=files.filter(f=>f.endsWith('.html')&&!f.includes(path.sep+'docs'+path.sep));assert.equal(htmls.length,27);for(const f of htmls){const html=await readFile(f,'utf8');assert.match(html,/<html lang="ja">/);assert.match(html,/<meta name="viewport"/);assert.equal((html.match(/<h1[ >]/g)||[]).length,1);for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(/^(?:https?:|data:)/.test(match[1]))continue;await stat(path.resolve(path.dirname(f),match[1].split('?')[0]))}results.push('HTML・参照パス '+path.relative(root,f));if(baseURL){const r=await fetch(baseURL+'/'+path.relative(root,f).split(path.sep).join('/'));assert.equal(r.status,200)}}
 const rendered=[pub.namespace.home(foods),pub.namespace.about(),pub.namespace.rankingTable(foods)];context.location={search:'?id=001'};const detailOutput={innerHTML:''};pub.namespace.detail(detailOutput,foods);rendered.push(detailOutput.innerHTML);context.location={search:'?id=r01'};extras.namespace.recipeDetail(detailOutput,foods);rendered.push(detailOutput.innerHTML);for(const html of rendered)for(const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)){if(/^(https?:|data:)/.test(match[1]))continue;const target=decodeURIComponent(match[1].split(/[?#]/)[0]);await stat(path.resolve(root,target))}results.push('生成した公開画面・献立詳細のリンク先');
 const before=JSON.parse(await readFile(path.join(root,'tools/doc-hashes.json'),'utf8'));for(const [name,hash] of Object.entries(before)){assert.equal(createHash('sha256').update(await readFile(path.join(root,'docs',name))).digest('hex'),hash);results.push('資料原本維持 '+name)}
 if(baseURL)for(const file of files.filter(f=>/\.(?:js|css|json|svg)$/.test(f)&&!f.includes(path.sep+'tools'+path.sep))){const response=await fetch(baseURL+'/'+path.relative(root,file).split(path.sep).join('/'));assert.equal(response.status,200);if(file.endsWith('.js'))assert.match(response.headers.get('content-type'),/javascript/)}

 const bootstrap=await readFile(path.join(root,'assets/js/bootstrap.js'),'utf8');
 async function startup(protocol,fail=false){
  function element(tag){return {tag,children:[],dataset:{},textContent:'',append(...nodes){this.children.push(...nodes)},setAttribute(){},remove(){this.removed=true},querySelector(selector){if(selector==='.loading')return this.children.find(x=>x.tag==='loading'&&!x.removed)??null;if(selector==='[data-startup-message]')return this.children.find(x=>x.dataset.startupMessage&&!x.removed)??null;return null}}}
  const main=element('main');main.append(element('loading'));let imports=0;let cleared=false;let timer=null;
  const c=vm.createContext({URL,location:{protocol},document:{currentScript:{src:protocol+'//example/assets/js/bootstrap.js'},querySelector:()=>main,createElement:element},setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{cleared=true}});
  const script=new vm.Script(bootstrap,{importModuleDynamically:async()=>{imports++;if(fail)throw Error('module unavailable');const m=new vm.SourceTextModule('export const ready=Promise.resolve();',{context:c});await m.link(()=>{});await m.evaluate();return m}});
  script.runInContext(c);await new Promise(resolve=>setTimeout(resolve,0));return {main,imports,cleared,timer};
 }
 const direct=await startup('file:');test('直接開いたら読み込みを止めてHTTP起動方法を表示',()=>{assert.equal(direct.imports,0);assert.equal(direct.main.querySelector('.loading'),null);const panel=direct.main.querySelector('[data-startup-message]');assert.equal(panel.children[0].textContent,'HTTPサーバーで開いてください');assert.equal(panel.children[2].tag,'ol')});
 const failed=await startup('http:',true);test('モジュール取得失敗でも読み込み中のままにしない',()=>{assert.equal(failed.imports,1);assert.equal(failed.main.querySelector('.loading'),null);assert.equal(failed.main.querySelector('[data-startup-message]').children[0].textContent,'アプリを読み込めませんでした');assert.equal(failed.cleared,true)});
 const success=await startup('http:');test('HTTP起動時はモジュール完了を待って診断タイマーを解除',()=>{assert.equal(success.imports,1);assert.equal(success.cleared,true);assert.equal(success.main.querySelector('[data-startup-message]'),null)});
 return {passed:results.length,checks:results,browser:'未検証：Computer Use native pipe unavailable'};
}
if(typeof process!=='undefined'&&process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const result=await runTests();console.log(JSON.stringify(result,null,2))}
