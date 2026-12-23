import {recipeMetadata} from '../recipe-metadata.js';
import {mountServings,scaleAmount} from './servings.js';

import {read,save,uid} from '../storage.js';
import {esc,url,heading,field,notify,saved,confirmAction} from '../common.js';
import {getRecipePack,recipeImageURL} from '../recipe-service.js';
import {mountRecipeCalculator} from '../recipe-calculator.js';

export function favoriteMarkup(key){
 const active=read('favorites').includes(key);
 return '<button type="button" class="btn secondary favorite-button" data-favorite="'+esc(key)+'" aria-pressed="'+active+'" aria-label="'+(active?'お気に入りを解除':'お気に入りに登録')+'">'+(active?'♥ 登録済み':'♡ お気に入り')+'</button>';
}
export function favoriteButton(key){const box=document.createElement('div');box.innerHTML=favoriteMarkup(key);return box.firstElementChild}
export function installFavorites(){
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-favorite]');if(!button)return;
  const key=button.dataset.favorite,items=read('favorites'),active=items.includes(key);
  if(!saved(save('favorites',active?items.filter(x=>x!==key):[...items,key])))return;
  document.querySelectorAll('[data-favorite]').forEach(b=>{if(b.dataset.favorite===key){b.outerHTML=favoriteMarkup(key)}});
  document.dispatchEvent(new Event('favorites-changed'));
  notify(active?'お気に入りを解除しました。':'お気に入りに登録しました！');
 });
}
export function safeRecipeURL(value){
 if(!value.trim())return '';
 const parsed=new URL(value.trim());
 if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password)throw Error('URLはhttp:// または https:// から始まるサイトのURLを入力してください。');
 return parsed.href;
}
function photoSource(value){return /^data:image\/(jpeg|png|webp);base64,/.test(value)?value:''}
async function photoData(file){
 if(!file)return '';
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('写真はJPEG・PNG・WebP形式で選択してください。');
 if(file.size>10*1024*1024)throw Error('写真は10MB以下で選択してください。');
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,1000/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 return canvas.toDataURL('image/jpeg',0.78);
}
export function recipeMetrics(calories,price){
 const value=(n,unit)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?esc(n.toLocaleString('ja-JP',{maximumFractionDigits:1}))+unit:'未入力';
 return '<p class="recipe-card-metrics"><span>カロリー<strong>'+value(calories,' kcal')+'</strong></span><span>値段<strong>'+value(price,' 円')+'</strong></span></p>';
}
export function optionalRecipeNumber(value){
 if(!value.trim())return null;
 const n=Number(value);if(!Number.isFinite(n)||n<0)throw Error('カロリーと値段は0以上の数値を入力してください。');
 return n;
}
function cardPhoto(src,title){
 return '<img class="compact-recipe-photo" src="'+esc(src||url('assets/images/recipe-no-photo.svg'))+'" alt="'+esc(src?title:'写真なし')+'" loading="lazy" width="320" height="180">';
}
export async function mountMyRecipes(main,foods=[]){
 main.innerHTML=heading('マイレシピ')+
 '<section class="section"><h2>お気に入り</h2><div id="favorite-recipes" class="compact-recipe-grid"></div></section>'+
 '<div class="actions my-recipes-actions"><a class="btn" href="#ai-recipe-registration">＋ レシピを登録</a><a class="btn secondary" href="'+url('foods.html#recipes')+'">レシピを探す</a></div>'+
 '<section class="section"><h2>自分で登録したレシピ</h2><div id="personal-recipes" class="compact-recipe-grid"></div></section>'+
 '<section class="section card" id="new-recipe"><h2>レシピを登録する</h2><p class="small muted">このブラウザに保存されます。写真と参考URLは任意です。</p><form id="recipe-form">'+
 field('recipeTitle','レシピ名（必須）','text','','required maxlength="100"')+
 '<div class="field"><label for="recipeIngredients">材料・分量（1人分・必須・1行に1つ）</label><textarea id="recipeIngredients" name="ingredients" required maxlength="5000" rows="5" placeholder="例：&#10;鶏もも肉 150g&#10;玉ねぎ 1/2個&#10;しょうゆ 大さじ1"></textarea></div>'+
 '<div class="field"><label for="recipeSteps">作り方（必須・1行に1手順）</label><textarea id="recipeSteps" name="steps" required maxlength="10000" rows="6" placeholder="例：&#10;鶏もも肉と玉ねぎを食べやすい大きさに切る。&#10;フライパンで鶏もも肉と玉ねぎを炒める。&#10;しょうゆを加え、火が通るまで炒める。"></textarea></div>'+
 '<div class="grid two">'+field('recipeCalories','カロリー（1人分・kcal、任意）','number','','min="0" step="any"')+field('recipePrice','値段（1人分・円、任意）','number','','min="0" step="any"')+'</div>'+
 field('recipeURL','参考サイトのURL（任意）','url','','placeholder="https://example.com/recipe" maxlength="2048"')+
 field('recipePhoto','写真（任意・JPEG / PNG / WebP、10MBまで）','file','','accept="image/jpeg,image/png,image/webp"')+
 '<img id="photo-preview" class="my-recipe-photo" alt="選択した写真のプレビュー" hidden><p id="recipe-error" role="alert" class="error-text"></p><button class="btn" type="submit">レシピを登録する</button></form></section>';
 let pack,loadError=false,photo='',photoPending=false,version=0;
 const favorites=main.querySelector('#favorite-recipes'),personal=main.querySelector('#personal-recipes');
 function ownCard(r){
  const href=url('app/my-recipe.html?id='+encodeURIComponent(r.id));
  return '<article class="card compact-recipe-card"><a class="personal-recipe-link" href="'+esc(href)+'">'+cardPhoto(photoSource(r.photo),r.title)+
  '<div class="compact-recipe-body"><h3>'+esc(r.title)+'</h3>'+recipeMetrics(r.calories,r.price)+'<p class="small muted recipe-serving">1人分</p></div></a></article>';
 }
 function draw(){
  const own=read('myRecipes');
  personal.innerHTML=own.length?own.map(ownCard).join(''):'<p class="muted">まだレシピがありません。下のフォームから登録しましょう。</p>';
  const seenFavorites=new Set();
  const cards=read('favorites').map(key=>{
   const [type,id]=key.split(':');
   if(type!=='pack')return '';
   const canonicalId=type==='pack'?(pack?.recipeAliases?.[id]||id):id;
   const identity=type+':'+canonicalId;if(seenFavorites.has(identity))return '';seenFavorites.add(identity);
   const r=pack?.recipes.find(x=>x.id===canonicalId);
   if(!r)return '';
   const href=type==='pack'?url('recipe.html?id='+encodeURIComponent(canonicalId)):url('app/recipe-detail.html?id='+encodeURIComponent(id));
   const image=type==='pack'?recipeImageURL(r):null;
   return '<article class="card compact-recipe-card">'+cardPhoto(image,r.title||r.name)+'<div class="compact-recipe-body"><h3><a href="'+esc(href)+'">'+esc(r.title||r.name)+'</a></h3>'+'<p class="small muted recipe-serving">'+esc(recipeMetadata(r))+'</p>'+favoriteMarkup(key)+'</div></article>';
  }).join('');
  favorites.innerHTML=cards||'<p class="muted">レシピの♡を押すと、ここに表示されます。</p>';
  if(loadError)favorites.insertAdjacentHTML('beforeend','<p class="alert error" role="alert">既存レシピを取得できませんでした。再読み込みしてください。</p>');
 }
 document.addEventListener('favorites-changed',draw);
 const form=main.querySelector('form'),error=main.querySelector('#recipe-error'),preview=main.querySelector('#photo-preview');
 mountRecipeCalculator(form,foods);
 form.recipePhoto.onchange=async()=>{
  const current=++version;photo='';preview.hidden=true;error.textContent='';photoPending=true;
  try{const result=await photoData(form.recipePhoto.files[0]);if(current===version){photo=result;if(photo){preview.src=photo;preview.hidden=false}}}
  catch(e){if(current===version){form.recipePhoto.value='';error.textContent=e.message}}
  finally{if(current===version)photoPending=false}
 };
 form.onsubmit=e=>{
  e.preventDefault();error.textContent='';
  try{
   if(photoPending)throw Error('写真を処理しています。少し待ってから登録してください。');
   const title=form.recipeTitle.value.trim(),ingredients=form.ingredients.value.trim(),steps=form.steps.value.trim();
   if(!title||!ingredients||!steps)throw Error('レシピ名・材料・作り方を入力してください。');
   const recipe={id:uid(),title,ingredients,steps,photo,calories:optionalRecipeNumber(form.recipeCalories.dataset.formattedValue===form.recipeCalories.value?form.recipeCalories.dataset.preciseValue:form.recipeCalories.value),price:optionalRecipeNumber(form.recipePrice.dataset.formattedValue===form.recipePrice.value?form.recipePrice.dataset.preciseValue:form.recipePrice.value),url:safeRecipeURL(form.recipeURL.value)};
   if(!saved(save('myRecipes',[recipe,...read('myRecipes')])))return;
   form.reset();photo='';preview.hidden=true;draw();notify('レシピを登録しました！');
  }catch(e){error.textContent=e.message}
 };
 draw();try{
  pack=await getRecipePack();
  const favorites=read('favorites');
  const normalized=[...new Set(favorites.filter(key=>!['sample:r01','sample:r02','sample:r03'].includes(key)&&(!key.startsWith('pack:')||pack.recipes.some(r=>r.id===(pack.recipeAliases?.[key.slice(5)]||key.slice(5))))).map(key=>key.startsWith('pack:')?'pack:'+(pack.recipeAliases?.[key.slice(5)]||key.slice(5)):key))];
  if(JSON.stringify(normalized)!==JSON.stringify(favorites))save('favorites',normalized);
 }catch{loadError=true}draw();
}

export function mountMyRecipe(main){
 const id=new URLSearchParams(location.search).get('id');
 const recipe=read('myRecipes').find(r=>r.id===id);
 const back='<a class="btn secondary" href="'+url('app/my-recipes.html')+'">マイレシピに戻る</a>';
 if(!recipe){document.title='レシピが見つかりません | 食材コンシェルジュ';main.innerHTML=back+heading('レシピが見つかりません','削除されたか、このブラウザに保存されていないレシピです。');return}
 document.title=recipe.title+' | マイレシピ | 食材コンシェルジュ';
 let reference='';try{const href=safeRecipeURL(recipe.url);if(href)reference='<section class="section card"><h2>参考サイト</h2><a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">参考サイトを開く</a></section>'}catch{}
 const photo=photoSource(recipe.photo);
 main.innerHTML=back+heading(recipe.title,'自分で登録したレシピ')+
 '<section class="section card">'+recipeMetrics(recipe.calories,recipe.price)+'<p class="small muted recipe-serving">1人分</p></section>'+
 '<div class="split section"><figure class="recipe-figure"><img src="'+esc(photo||url('assets/images/recipe-no-photo.svg'))+'" alt="'+esc(photo?recipe.title:'写真なし')+'" width="640" height="420"></figure><section class="card"><h2>材料・分量</h2><p class="recipe-lines">'+esc(recipe.ingredients)+'</p></section></div>'+
 '<section class="section card"><h2>作り方</h2><ol class="recipe-steps">'+recipe.steps.split(/\r?\n/).filter(s=>s.trim()).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></section>'+reference+
 '<div class="actions">'+back+'<button type="button" class="btn danger" data-remove-recipe>このレシピを削除</button></div>';
 const host=main.querySelector('.split section');
 const lines=recipe.ingredients.split(/\r?\n/);
 mountServings(host,1,recipe.price,ratio=>{
   const scaled=lines.map(line=>scaleAmount(line,ratio));
   host.querySelector('.recipe-lines').textContent=scaled.join('\n');
   return scaled;
 });
 main.querySelector('[data-remove-recipe]').onclick=()=>confirmAction('このレシピを削除しますか？',()=>{
  if(!saved(save('myRecipes',read('myRecipes').filter(r=>r.id!==id))))return;
  save('favorites',read('favorites').filter(key=>key!=='own:'+id));
  location.href=url('app/my-recipes.html');
 });
}
