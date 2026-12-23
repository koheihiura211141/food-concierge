import {esc,url,heading,notify,confirmAction} from '../common.js';
import {mountServings,scaleAmount} from './servings.js';
import {mountRecipeShopping} from './recipe-shopping.js';
import {entries,writeEntries} from '../my-recipe-db.js';
import {calculateImported,calculationMarkup} from '../ai-recipe.js';
import {serializeBackup} from '../my-recipe-backup.js';
import {scaleRecipe} from '../recipe-amount.js';
import {download,fmt} from './ai-collection.js';
export async function mountImportedDetail(main,foods){
 const id=new URLSearchParams(location.search).get('id');let all;try{all=await entries()}catch{if(id?.startsWith('my-recipe-'))throw Error('マイレシピの保存領域を開けません。ブラウザの設定を確認して再試行してください。');return false}const r=all.find(r=>r.id===id&&r.kind==='recipe');if(!r)return false;
 const fail=e=>notify(e.message,true),recipe=r.recipe,custom=all.filter(r=>r.kind==='food').map(r=>r.food),photo=r.image?URL.createObjectURL(r.image):null;
 addEventListener('pagehide',()=>{if(photo)URL.revokeObjectURL(photo)},{once:true});document.title=recipe.title+' | マイレシピ | 食材コンシェルジュ';main.classList.add('ai-import');
 main.innerHTML='<a class="btn secondary" href="'+url('app/my-recipes.html')+'">マイレシピに戻る</a>'+heading(recipe.title,'自分で登録したマイレシピ')+'<p>'+(recipe.servings?'元の分量 '+esc(recipe.servings)+'人分':'人数未確定')+' ／ 調理時間 '+esc(fmt(recipe.cookTimeMinutes))+'分</p><p>'+recipe.tags.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</p><div class="split section"><figure class="recipe-figure"><img src="'+esc(photo||url('assets/images/recipe-no-photo.svg'))+'" alt="'+esc(photo?recipe.title:'写真なし')+'" width="512" height="512"></figure><section class="card"><h2>材料・分量</h2><ul></ul></section></div><section class="card section"><h2>作り方</h2><ol>'+recipe.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p class="recipe-lines">'+esc(recipe.notes)+'</p></section><section class="card section"><h2>栄養価・概算食費</h2><div class="serving-calculation"></div><p class="small muted">現在のマスタで再計算。保存時の計算日時：'+esc(r.calculation?.calculatedAt||r.createdAt)+'／マスタ：'+esc(r.masterVersion||'未記録')+'</p></section>'+(recipe.sourceUrl?'<section class="card section"><h2>参考元</h2><a href="'+esc(recipe.sourceUrl)+'" target="_blank" rel="noopener noreferrer">参考サイトを開く</a></section>':'')+(r.originalAI?'<details><summary>保存した元のAI回答</summary><pre>'+esc(r.originalAI)+'</pre></details>':'')+'<div class="actions"><button class="btn secondary" id="ai-detail-favorite" aria-pressed="'+!!r.favorite+'">'+(r.favorite?'♥ お気に入り登録済み':'♡ お気に入り')+'</button><a class="btn secondary" id="ai-edit" href="'+url('app/ai-recipe-import.html?edit='+encodeURIComponent(id))+'">編集する</a><button class="btn secondary" id="ai-export-one">このレシピをエクスポート</button><button class="btn danger" id="ai-remove">このレシピを削除</button></div>';
 const host=main.querySelector('.split section');
 const render=(ratio,count)=>{
   const scaled=count ? scaleRecipe(recipe,count) : recipe;
   const ingredients=scaled.ingredients.map(i=>({
      ...i,originalAmount:scaleAmount(i.originalAmount,ratio) || (i.amount==null?'':fmt(i.amount)+i.unit)
   }));
   const result=calculateImported({...scaled,ingredients},foods,custom);
   host.querySelector('ul').innerHTML=ingredients.map((i,index)=>{
     const food=foods.find(f=>f.id===i.foodId)??custom.find(f=>f.id===i.customFoodId);
     const grams=result.rows[index].grams;
     const weight=grams==null?'重量不明':fmt(grams)+'g';
     return '<li>'+esc(i.group)+' '+esc(i.name)+' '+esc(i.originalAmount)+'（使用量 '+esc(weight)+'・'+esc(food?.name||'未対応')+'）</li>';
   }).join('');

   main.querySelector('.serving-calculation').innerHTML=calculationMarkup(result,esc);
   return ingredients.map((i,index)=>{
     const grams=result.rows[index].grams;
     return {name:i.name,amount:i.originalAmount||(grams==null?'':fmt(grams)+'g')};
   });
 };
 if(recipe.servings)mountServings(host,recipe.servings,calculateImported(recipe,foods,custom).values.price,render);
 else mountRecipeShopping(host,render(1,null));
 main.querySelector('#ai-detail-favorite').onclick=async e=>{try{r.favorite=!r.favorite;await writeEntries([r]);e.target.textContent=r.favorite?'♥ お気に入り登録済み':'♡ お気に入り';e.target.setAttribute('aria-pressed',String(r.favorite))}catch(e){r.favorite=!r.favorite;fail(e)}};
 main.querySelector('#ai-export-one').onclick=async()=>{try{download(await serializeBackup([r,...all.filter(x=>x.kind==='food')]))}catch(e){fail(e)}};
 main.querySelector('#ai-remove').onclick=()=>confirmAction('このレシピを削除しますか？',async()=>{try{await writeEntries([], [r.id]);location.href=url('app/my-recipes.html')}catch(e){fail(e)}});return true;
}
