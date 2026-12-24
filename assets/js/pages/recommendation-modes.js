import {recipeMetadata} from '../recipe-metadata.js';
import {searchPersonalRecipes,personalRecipeCard} from './my-recipe-search.js';
import {scrollToSearchResults,paginationMarkup} from '../search-pagination.js';
import {favoriteMarkup} from './my-recipes.js';
﻿import {getRecipePack,matchFood,recipeImageURL,selectRecipeVersion} from '../recipe-service.js';
import {sortSearchResults,searchCostNutrient,nutrients,searchSortOptions} from '../food-service.js';
import {esc,url} from '../common.js';
export function mountRecommendationModes(main,foods,getConditions,redraw){
 let recipes=location.hash==='#recipes',version=0,pack;
 const title=main.querySelector('.page-heading h1');
 const row=document.createElement('div');row.className='recommend-title-row';title.before(row);row.append(title);
 const buttons=document.createElement('div');buttons.className='recommend-modes';buttons.setAttribute('role','group');buttons.setAttribute('aria-label','探す対象');
 buttons.innerHTML=[['foods','食材を探す','ingredient-detective.png'],['recipes','料理を探す','recipe-chef.png']].map(([value,label,image])=>`<button type="button" class="recommend-mode" data-view="${value}" aria-pressed="${value==='foods'}" aria-controls="results"><img src="${url('assets/images/'+image)}" alt="" width="80" height="80"><span>${label}</span></button>`).join('');row.append(buttons);
 const submit=main.querySelector('form [type="submit"]'),foodSubmitLabel=submit.textContent;
 const results=main.querySelector('#results'),pages=main.querySelector('#pagination'),count=main.querySelector('#result-count');
 const sourceBox=document.createElement('div');sourceBox.className='field';sourceBox.hidden=true;sourceBox.innerHTML='<label for="recipe-source">レシピの表示対象</label><select id="recipe-source"><option value="published">掲載レシピ</option><option value="all">すべて</option><option value="personal">マイレシピ</option></select><a href="'+url('app/ai-recipe-import.html')+'">マイレシピを登録する</a>';results.before(sourceBox);
 const source=sourceBox.querySelector('select');let personalURLs=[];
 addEventListener('pagehide',()=>personalURLs.forEach(u=>URL.revokeObjectURL(u)),{once:true});
 async function render(){
  const current=++version;
  const conditions=getConditions();
  const nutrient=nutrients[searchCostNutrient(conditions.goal)][0];
  const mixed=recipes&&source.value==='all'&&nutrient!=='タンパク質';
  const label=recipes&&source.value==='personal'?'タンパク質':nutrient;
  main.querySelector('#sort option[value="cost"]').textContent=mixed?searchSortOptions.cost:'100円あたりの'+label+'が多い順';
  if(!recipes)return;
  results.classList.add('recipe-search-results');pages.innerHTML='';count.textContent='料理を読み込み中…';results.innerHTML='';
  const costNote=[
   source.value!=='personal'?'掲載レシピは主食材100円分に含まれる'+nutrient+'が多い順です。':'',
   source.value!=='published'?'マイレシピは料理100円分に含まれるタンパク質が多い順です。':''
  ].join('');
  main.querySelector('#sort-note').textContent=conditions.sort==='cost'?costNote:'条件に合う食材を主食材とする料理を、食材の並び順で表示します。価格・栄養条件は食材100gあたりの値です。';
  try{
   pack??=await getRecipePack();if(current!==version||!recipes)return;
   const found=[];const seen=new Set();
   // マスターにない練り物はレシピ検索だけで扱い、150品目の食材一覧には追加しない。
   const recipeOnly=pack.recipes.filter(r=>r.recipeOnly&&r.primaryFoodEstimate).map(r=>({...r.primaryFoodEstimate,id:r.id,name:r.primaryFood,recipeOnlyId:r.id}));
   for(const food of sortSearchResults([...foods,...recipeOnly],conditions)){
    if(food.recipeOnlyId){const recipe=pack.recipes.find(r=>r.id===food.recipeOnlyId);if(recipe&&!seen.has(recipe.id)){seen.add(recipe.id);found.push({recipe,food,canonicalId:recipe.id});}continue;}
    const entry=pack.foods.find(item=>matchFood(item.name,foods)?.id===food.id);
    for(const id of entry?.recipeIds??[]){const recipe=pack.recipes.find(item=>item.id===id);if(recipe&&!seen.has(id)){seen.add(id);found.push({recipe:selectRecipeVersion(pack,recipe,food.name),food,canonicalId:id})}}
   }
   if(source.value==='personal')found.length=0;
   personalURLs.forEach(u=>URL.revokeObjectURL(u));personalURLs=[];
   if(source.value!=='published'){
    const own=await searchPersonalRecipes(foods,conditions);if(current!==version||!recipes)return;
    for(const r of own){const photo=r.image?URL.createObjectURL(r.image):null;if(photo)personalURLs.push(photo);found.push({personal:r,photo})}
    main.querySelector('#sort-note').textContent+=' マイレシピは料理名・材料名でも検索できます。価格・栄養の絞り込みは材料100gの条件、カードの値は1人分です。';
   }
   let page=1;
   function paint(){
    count.textContent=found.length+'件';
    results.innerHTML=found.length?found.slice((page-1)*8,page*8).map(({recipe:r,food:f,canonicalId,personal,photo})=>personal?personalRecipeCard(personal,photo):`<article class="card recipe-card">${favoriteMarkup("pack:"+canonicalId)}<a href="${esc(url('recipe.html?id='+encodeURIComponent(canonicalId)+(f.recipeOnlyId?'':'&food='+encodeURIComponent(f.id))))}"><img class="recommended-recipe-image" src="${esc(recipeImageURL(r)??url('assets/images/food-placeholder.svg'))}" alt="${esc(r.title)}の完成イメージ" width="640" height="420" loading="lazy"><h3>${esc(r.title)}</h3></a><p class="small muted">${esc(recipeMetadata(r))}</p><p class="small">主食材：${esc(f.name)}${f.recipeOnlyId?'（レシピ用補助データ）':''}</p></article>`).join(''):'<div class="empty"><h2>条件に合う料理が見つかりません</h2><p>食材の検索条件を変更してください。</p></div>';
    pages.innerHTML=paginationMarkup(Math.ceil(found.length/8),page,'data-recipe-page');
    pages.querySelectorAll('button').forEach(b=>b.onclick=()=>{page=Number(b.dataset.recipePage);paint();scrollToSearchResults(main)});
   }paint();
  }catch{if(current!==version||!recipes)return;count.textContent='読み込み失敗';results.innerHTML='<div class="alert error" role="alert">料理を取得できませんでした。<button class="btn secondary" type="button">再試行</button></div>';results.querySelector('button').onclick=render}
 }
 buttons.querySelectorAll('button').forEach(b=>b.onclick=()=>{
  recipes=b.dataset.view==='recipes';version++;
  sourceBox.hidden=!recipes;
  buttons.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.view==='recipes')===recipes)));
  results.classList.toggle('recipe-search-results',recipes);
  submit.textContent=recipes?(foodSubmitLabel==='検索する'?'レシピを検索する':'レシピを提案する'):foodSubmitLabel;
  main.querySelector('form').requestSubmit();
 });
 if(recipes){
  sourceBox.hidden=false;
  buttons.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view==='recipes')));
  submit.textContent=foodSubmitLabel==='検索する'?'レシピを検索する':'レシピを提案する';
 }
 source.onchange=render;
 return render;
}
