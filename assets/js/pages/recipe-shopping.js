import {read,save,uid} from '../storage.js';
import {url,saved,notify} from '../common.js';

// Share the selection flow across public, manually entered and imported recipes.
export function mountRecipeShopping(host, ingredients) {
 const texts=ingredients.map(item=>typeof item==='string'?item:[item.name,item.amount??item.originalAmount].filter(Boolean).join(' ')).map(text=>text.trim()).filter(Boolean);
 if(!texts.length)return;
 const root=document.createElement('div');root.className='section recipe-shopping';
 const toggle=document.createElement('button');toggle.type='button';toggle.className='btn';toggle.textContent='買い物リストに追加';toggle.setAttribute('aria-haspopup','dialog');
 const dialog=document.createElement('dialog');dialog.className='recipe-shopping-dialog';dialog.setAttribute('aria-labelledby','recipe-shopping-title');
 const title=document.createElement('h2');title.id='recipe-shopping-title';title.textContent='買い物リストに追加';
 const panel=document.createElement('form');
 const error=document.createElement('p');error.className='alert error';error.setAttribute('role','alert');error.hidden=true;
 const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent='必要な食材にチェックを入れてください';fieldset.append(legend);
 const checks=texts.map(text=>{
  const row=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span');
  label.className='check';input.type='checkbox';span.textContent=text;label.append(input,span);row.append(label);fieldset.append(row);return input;
 });
 const actions=document.createElement('div');actions.className='actions';
 const submit=document.createElement('button');submit.type='submit';submit.className='btn';submit.disabled=true;
 const update=()=>{const count=checks.filter(input=>input.checked).length;submit.disabled=!count;submit.textContent='選択した食材を追加（'+count+'件）';};checks.forEach(input=>input.onchange=update);update();
 const cancel=document.createElement('button');cancel.type='button';cancel.className='btn secondary';cancel.textContent='キャンセル';
 const link=document.createElement('a');link.href=url('app/shopping.html');link.className='btn secondary';link.textContent='買い物リストを見る';
 const close=()=>dialog.close();cancel.onclick=close;
 dialog.addEventListener('close',()=>toggle.focus());
 toggle.onclick=()=>{error.hidden=true;dialog.showModal();checks[0].focus();};
 panel.onsubmit=event=>{event.preventDefault();const selected=texts.filter((_,index)=>checks[index].checked);if(!selected.length)return;
  if(!saved(save('shopping',[...read('shopping'),...selected.map(text=>({id:uid(),text,done:false}))]))){error.textContent='買い物リストを保存できませんでした。ブラウザの保存設定を確認して、再度お試しください。';error.hidden=false;return;}
  checks.forEach(input=>{input.checked=false});update();close();notify(selected.length+'件の食材を買い物リストに追加しました。');
 };
 const navigation=document.createElement('div');navigation.className='actions';navigation.append(toggle,link);
 fieldset.style.minWidth='0';fieldset.style.overflowWrap='anywhere';
 actions.append(submit,cancel);panel.append(fieldset,error,actions);dialog.append(title,panel);root.append(navigation,dialog);host.append(root);
}
