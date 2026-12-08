import {mountAIImport,mountPersonalCollection,mountImportedDetail} from './ai-import.js';
import {relatedPersonalRecipes,mountPersonalRanking} from './my-recipe-search.js';
import {mountMyRecipes,mountMyRecipe,installFavorites} from './my-recipes.js';
import {page,isApp,navigation,heading,empty,notify,esc,url} from '../common.js';
import {getFoods,withPrices} from '../food-service.js';
import {read,storageError} from '../storage.js';
import {home,about,mountRanking,mountSearch,detail} from './public.js';
import {mountFoodRecipes,mountRecipe} from './recipes.js';
import {auth,dashboard,purchases,purchaseForm,settings,bindPurchaseDeletes} from './account.js';
import {inventory,inventoryForm,recipeList,recipeDetail,expenses,shopping,waste} from './extras.js';
// 登録画像の読み込みに失敗しても、共通プレースホルダーに戻す。
document.addEventListener('error',event=>{const img=event.target;if(img?.tagName==='IMG'&&img.hasAttribute('data-food-image')&&!img.src.endsWith('/food-placeholder.svg')){img.src=new URL('../../images/food-placeholder.svg',import.meta.url).href;img.alt+='（画像未準備）'}},true);
// 旧おすすめページも、目的と検索条件を保って共通ページへ移す。
if(page==='recommend')location.replace('foods.html'+location.search+location.hash);
else navigation();
installFavorites();
const main=document.querySelector('#main');
const personal=isApp&&!['app/login','app/register','app/my-recipes','app/my-recipe','app/ai-recipe-import'].includes(page);
async function start(){
 try{
  if(personal&&!read('session')){const next=page.slice(4)+'.html'+location.search;location.replace('login.html?next='+encodeURIComponent(next));return}
  if(page==='app/login'||page==='app/register'){auth(main,page==='app/register');return}

  if(page==='about'){main.innerHTML=about();return}
  if(page==='app/settings'){settings(main);return}
  const raw=await getFoods();const foods=withPrices(raw,personal?read('purchases'):[]);
  switch(page){
   case 'index':main.innerHTML=home(foods);if(location.hash==='#purposes')main.querySelector('#purposes').scrollIntoView({behavior:'instant',block:'start'});break;
   case 'ranking':case 'app/ranking':mountRanking(main,foods,personal);mountPersonalRanking(main,foods);break;
   case 'recommend':return;
   case 'app/recommend':mountSearch(main,foods,'recommend',personal);break;
   case 'foods':mountSearch(main,foods,'foods',false);break;
   case 'food-detail':detail(main,foods);await mountFoodRecipes(main,foods);await relatedPersonalRecipes(main,foods);break;
   case 'recipe':await mountRecipe(main,foods);{const id=new URLSearchParams(location.search).get('id');if(id&&main.querySelector('.recipe-steps')){const copy=document.createElement('a');copy.className='btn secondary';copy.href=url('app/ai-recipe-import.html?copy='+encodeURIComponent(id));copy.textContent='自分用に複製して編集';main.append(copy)}}break;
   case 'app/dashboard':{const draw=()=>{dashboard(main,withPrices(raw,read('purchases')));bindPurchaseDeletes(main,draw)};draw();break;}
   case 'app/purchases':purchases(main,foods);if(new URLSearchParams(location.search).has('saved'))notify('購入価格を保存しました。個人ランキングに反映されます。');break;
   case 'app/purchase-new':case 'app/purchase-edit':purchaseForm(main,foods,page.endsWith('edit'));break;
   case 'app/inventory':inventory(main,foods);break;
   case 'app/inventory-new':case 'app/inventory-edit':inventoryForm(main,foods,page.endsWith('edit'));break;
   case 'app/my-recipes':await mountMyRecipes(main,foods);await mountPersonalCollection(main,foods);break;
   case 'app/ai-recipe-import':await mountAIImport(main,foods);break;
   case 'app/my-recipe':if(!await mountImportedDetail(main,foods))mountMyRecipe(main);break;
   case 'app/recipes':await recipeList(main,foods);break;
   case 'app/recipe-detail':recipeDetail(main,foods);break;
   case 'app/expenses':expenses(main,foods);break;
   case 'app/shopping':shopping(main);break;
   case 'app/waste':waste(main,foods);break;
   default:main.innerHTML=heading('ページが見つかりません')+empty('ページが見つかりません','ホームから操作をやり直してください。','index.html','ホームへ');
  }
  if(['index','foods'].includes(page)){const action=document.createElement('p');action.className='section';const link=document.createElement('a');link.className='btn secondary';link.href=url('app/ai-recipe-import.html');link.textContent='マイレシピを登録する';action.append(link);main.append(action)}
 }catch(error){main.innerHTML=heading('表示できませんでした')+'<div class="alert error" role="alert">'+esc(error.message??'予期しないエラーです。')+'</div><button class="btn" type="button" id="retry">再読み込み</button>';main.querySelector('#retry').onclick=()=>location.reload()}
 finally{const message=storageError();if(message)notify(message,true);if(personal){const note=document.createElement('p');note.className='alert';note.textContent='デモ利用中：本物の認証ではありません。データはこのブラウザだけに保存されます。';main.prepend(note)}}
}
export const ready = start();
