import {esc} from './common.js';
import {format,formatNutrient} from './food-service.js';

const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
export function calculateRecipe(foods,rows,servings=1){
 if(!Number.isInteger(servings)||servings<1)throw Error('人数は1以上の整数を入力してください。');
 if(!rows.length)throw Error('食材を選択してください。');
 let calories=0,price=0;
 for(const row of rows){
  const food=foods.find(f=>f.id===row.id),grams=Number(row.grams);
  if(!food)throw Error('登録済みの食材を選択してください。');
  if(!Number.isFinite(grams)||grams<=0)throw Error(food.name+'の重量は0より大きい数値を入力してください。');
  if(!valid(food.energy)||!valid(food.price))throw Error(food.name+'のカロリーまたは価格が未登録のため計算できません。');
  calories+=food.energy*grams/100;price+=food.price*grams/100;
 }
 calories/=servings;price/=servings;
 if(!Number.isFinite(calories)||!Number.isFinite(price))throw Error('入力値が大きすぎます。重量を確認してください。');
 return {calories,price};
}

export function mountRecipeCalculator(form,foods){
 const open=document.createElement('button');
 open.type='button';open.className='btn secondary';open.id='open-recipe-calculator';
 open.textContent='カロリー・値段を登録された情報から計算する';
 form.querySelector('#recipeCalories').closest('.grid').before(open);
 const dialog=document.createElement('dialog');
 dialog.className='recipe-calculator';dialog.setAttribute('aria-labelledby','calculator-title');
 dialog.innerHTML='<form id="recipe-calculator-form"><h2 id="calculator-title">食材からカロリー・値段を計算</h2><p class="small muted">登録済みの'+foods.length+'品目から食材を選び、可食部の重量を入力してください。価格はアプリの参考価格を使用します。計算結果は目安です。</p><div role="tablist" aria-label="食材カテゴリ" class="calculator-tabs"></div><div role="tabpanel" id="calculator-foods" class="calculator-foods"></div><h3>選択した食材</h3><div id="calculator-rows"></div><div class="field"><label for="calculator-servings">何人分の材料ですか</label><input id="calculator-servings" type="number" min="1" step="1" value="1" required></div><p id="calculator-result" role="status" aria-live="polite"></p><p id="calculator-error" class="error-text" role="alert"></p><div class="actions"><button type="submit" class="btn" id="calculator-apply">結果を登録する</button><button type="button" class="btn secondary" id="calculator-cancel">キャンセル</button></div></form>';
 form.after(dialog);
 const close=document.createElement('button');
 close.type='button';close.id='calculator-close';close.className='calculator-close';close.textContent='×';close.setAttribute('aria-label','計算フォームを閉じる');
 dialog.querySelector('form').prepend(close);
 close.onclick=()=>dialog.close();
 const tabs=dialog.querySelector('.calculator-tabs'),panel=dialog.querySelector('#calculator-foods'),rowsBox=dialog.querySelector('#calculator-rows'),servings=dialog.querySelector('#calculator-servings'),result=dialog.querySelector('#calculator-result'),error=dialog.querySelector('#calculator-error'),apply=dialog.querySelector('#calculator-apply');
 const categories=[...new Set(foods.map(f=>f.category))];let rows=[],category=categories[0];
 function drawFoods(){
  tabs.innerHTML=categories.map((c,i)=>'<button type="button" role="tab" id="calculator-tab-'+i+'" aria-controls="calculator-foods" aria-selected="'+(c===category)+'" tabindex="'+(c===category?0:-1)+'" data-category="'+esc(c)+'">'+esc(c)+'</button>').join('');
  panel.setAttribute('aria-labelledby','calculator-tab-'+categories.indexOf(category));
  panel.innerHTML=foods.filter(f=>f.category===category).map(f=>'<button type="button" class="btn secondary" data-food="'+esc(f.id)+'" aria-pressed="'+rows.some(r=>r.id===f.id)+'">'+esc(f.name)+'</button>').join('');
 }
 function update(){
  try{const totals=calculateRecipe(foods,rows,Number(servings.value));result.textContent='1人分：'+format(totals.calories)+' kcal ／ '+format(totals.price)+' 円';error.textContent='';apply.disabled=false}
  catch(e){result.textContent='';error.textContent=e.message;apply.disabled=true}
 }
 function drawRows(){
  rowsBox.innerHTML=rows.length?rows.map((r,i)=>{const f=foods.find(f=>f.id===r.id);return '<div class="calculator-row"><label for="calculator-grams-'+i+'">'+esc(f.name)+'（g）</label><input id="calculator-grams-'+i+'" data-grams="'+esc(r.id)+'" type="number" min="0.01" step="any" value="'+esc(r.grams)+'" required><button type="button" class="btn secondary" data-remove="'+esc(r.id)+'" aria-label="'+esc(f.name)+'を削除">削除</button><small>'+ (valid(f.energy)?esc(formatNutrient(f.energy))+' kcal':'カロリー未登録')+' ／ '+(valid(f.price)?esc(format(f.price))+' 円':'価格未登録')+'（100gあたり）</small></div>'}).join(''):'<p class="muted">上の食材ボタンから追加してください。</p>';
  update();
 }
 tabs.onclick=e=>{const b=e.target.closest('[data-category]');if(b){category=b.dataset.category;drawFoods();tabs.querySelector('[aria-selected="true"]').focus()}};
 tabs.onkeydown=e=>{const buttons=[...tabs.querySelectorAll('[role="tab"]')],index=buttons.indexOf(document.activeElement);if(index<0)return;let next;if(e.key==='ArrowRight')next=(index+1)%buttons.length;if(e.key==='ArrowLeft')next=(index+buttons.length-1)%buttons.length;if(e.key==='Home')next=0;if(e.key==='End')next=buttons.length-1;if(next!==undefined){e.preventDefault();buttons[next].click()}};
 panel.onclick=e=>{const b=e.target.closest('[data-food]');if(!b)return;const id=b.dataset.food;if(!rows.some(r=>r.id===id)){rows.push({id,grams:''});drawRows();b.setAttribute('aria-pressed','true')}rowsBox.querySelectorAll('[data-grams]')[rows.findIndex(r=>r.id===id)]?.focus()};
 rowsBox.oninput=e=>{const id=e.target.dataset.grams;if(id){rows.find(r=>r.id===id).grams=e.target.value;update()}};
 rowsBox.onclick=e=>{const b=e.target.closest('[data-remove]');if(b){rows=rows.filter(r=>r.id!==b.dataset.remove);drawRows();drawFoods();(rowsBox.querySelector('[data-remove]')||tabs.querySelector('[aria-selected="true"]'))?.focus()}};
 servings.oninput=update;
 open.onclick=()=>{drawFoods();drawRows();dialog.showModal()};
 dialog.querySelector('#calculator-cancel').onclick=()=>dialog.close();
 dialog.onclose=()=>open.focus();
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();try{const totals=calculateRecipe(foods,rows,Number(servings.value));for(const [input,value] of [[form.recipeCalories,totals.calories],[form.recipePrice,totals.price]]){input.value=format(value).replaceAll(',','');input.dataset.preciseValue=String(value);input.dataset.formattedValue=input.value;}dialog.close()}catch(e){error.textContent=e.message}};
 for(const input of [form.recipeCalories,form.recipePrice])input.addEventListener('input',()=>{delete input.dataset.preciseValue;delete input.dataset.formattedValue});
 form.addEventListener('reset',()=>{rows=[];servings.value='1';for(const input of [form.recipeCalories,form.recipePrice]){delete input.dataset.preciseValue;delete input.dataset.formattedValue}});
}
