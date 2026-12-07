import {scrollToSearchResults} from '../search-pagination.js';
import {favoriteMarkup} from './my-recipes.js';
﻿import {getRecipePack,matchFood,recipeImageURL,selectRecipeVersion} from '../recipe-service.js';
import {sortSearchResults} from '../food-service.js';
import {esc,url} from '../common.js';
export function mountRecommendationModes(main,foods,getConditions,redraw){
 let recipes=false,version=0,pack;
 const title=main.querySelector('.page-heading h1');
 const row=document.createElement('div');row.className='recommend-title-row';title.before(row);row.append(title);
 const buttons=document.createElement('div');buttons.className='recommend-modes';buttons.setAttribute('role','group');buttons.setAttribute('aria-label','探す対象');
 buttons.innerHTML=[['foods','食材を探す','ingredient-detective.png'],['recipes','料理を探す','recipe-chef.png']].map(([value,label,image])=>`<button type="button" class="recommend-mode" data-view="${value}" aria-pressed="${value==='foods'}" aria-controls="results"><img src="${url('assets/images/'+image)}" alt="" width="80" height="80"><span>${label}</span></button>`).join('');row.append(buttons);
 const submit=main.querySelector('form [type="submit"]'),foodSubmitLabel=submit.textContent;
 const results=main.querySelector('#results'),pages=main.querySelector('#pagination'),count=main.querySelector('#result-count');
 async function render(){
  const current=++version;
  if(!recipes)return;
  results.classList.add('recipe-search-results');pages.innerHTML='';count.textContent='料理を読み込み中…';results.innerHTML='';
  main.querySelector('#sort-note').textContent='条件に合う食材を主食材とする料理を、食材の並び順で表示します。価格・栄養条件は食材100gあたりの値です。';
  try{
   pack??=await getRecipePack();if(current!==version||!recipes)return;
   const conditions=getConditions();const found=[];const seen=new Set();
   // マスターにない練り物はレシピ検索だけで扱い、150品目の食材一覧には追加しない。
   const recipeOnly=pack.recipes.filter(r=>r.recipeOnly&&r.primaryFoodEstimate).map(r=>({...r.primaryFoodEstimate,id:r.id,name:r.primaryFood,recipeOnlyId:r.id}));
   for(const food of sortSearchResults([...foods,...recipeOnly],conditions)){
    if(food.recipeOnlyId){const recipe=pack.recipes.find(r=>r.id===food.recipeOnlyId);if(recipe&&!seen.has(recipe.id)){seen.add(recipe.id);found.push({recipe,food,canonicalId:recipe.id});}continue;}
    const entry=pack.foods.find(item=>matchFood(item.name,foods)?.id===food.id);
    for(const id of entry?.recipeIds??[]){const recipe=pack.recipes.find(item=>item.id===id);if(recipe&&!seen.has(id)){seen.add(id);found.push({recipe:selectRecipeVersion(pack,recipe,food.name),food,canonicalId:id})}}
   }
   let page=1;
   function paint(){
    count.textContent=found.length+'件';
    results.innerHTML=found.length?found.slice((page-1)*8,page*8).map(({recipe:r,food:f,canonicalId})=>`<article class="card recipe-card">${favoriteMarkup("pack:"+canonicalId)}<a href="${esc(url('recipe.html?id='+encodeURIComponent(canonicalId)+(f.recipeOnlyId?'':'&food='+encodeURIComponent(f.id))))}"><img class="recommended-recipe-image" src="${esc(recipeImageURL(r)??url('assets/images/food-placeholder.svg'))}" alt="${esc(r.title)}の完成イメージ" width="640" height="420" loading="lazy"><h3>${esc(r.title)}</h3></a><p class="small muted">${esc(r.servings)}人分 · ${esc(r.minutes)}分 · ${esc(r.difficulty)}</p><p class="small">主食材：${esc(f.name)}${f.recipeOnlyId?'（レシピ用補助データ）':''}</p></article>`).join(''):'<div class="empty"><h2>条件に合う料理が見つかりません</h2><p>食材の検索条件を変更してください。</p></div>';
    pages.innerHTML=Array.from({length:Math.ceil(found.length/8)},(_,i)=>`<button type="button" data-recipe-page="${i+1}" ${page===i+1?'aria-current="page"':''}>${i+1}</button>`).join('');
    pages.querySelectorAll('button').forEach(b=>b.onclick=()=>{page=Number(b.dataset.recipePage);paint();scrollToSearchResults(main)});
   }paint();
  }catch{if(current!==version||!recipes)return;count.textContent='読み込み失敗';results.innerHTML='<div class="alert error" role="alert">料理を取得できませんでした。<button class="btn secondary" type="button">再試行</button></div>';results.querySelector('button').onclick=render}
 }
 buttons.querySelectorAll('button').forEach(b=>b.onclick=()=>{
  recipes=b.dataset.view==='recipes';version++;
  buttons.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.view==='recipes')===recipes)));
  results.classList.toggle('recipe-search-results',recipes);
  submit.textContent=recipes?(foodSubmitLabel==='検索する'?'レシピを検索する':'レシピを提案する'):foodSubmitLabel;
  main.querySelector('form').requestSubmit();
 });
 return render;
}
