import {esc,url,heading,notify} from '../common.js';
import {uid,read} from '../storage.js';
import {entries,writeEntries} from '../my-recipe-db.js';
import {prompt,importSchema,sample,extractJSON,parseRecipes,calculateImported,calculationMarkup,limits,suggestedTags} from '../ai-recipe.js';
import {weightFor} from '../recipe-amount.js';
import {decodePhoto,cropPhoto,imageHash} from '../recipe-photo.js';
import {duplicateCandidates} from '../recipe-duplicates.js';
import {getRecipePack} from '../recipe-service.js';


export async function mountAIForm(main,foods){
 main.classList.add('ai-import');
 main.innerHTML=heading('AIレシピ取り込み','見つけたレシピを、あなただけのレシピ帳に。')+'<a href="'+url('app/my-recipes.html')+'">マイレシピに戻る</a><figure class="ai-manual-figure"><a href="'+url('assets/images/ai-recipe-manual-transparent.png')+'" target="_blank" rel="noopener noreferrer" aria-label="レシピ作成マニュアルを拡大表示"><img src="'+url('assets/images/ai-recipe-manual-transparent.png')+'" width="1782" height="883" alt="レシピ作成マニュアル。STEP 1：画像・文章を用意。STEP 2：プロンプトをコピー。STEP 3：外部AIでレシピを作成。STEP 4：回答を貼り付け、材料・分量、栄養価、食費を確認して保存。"></a><figcaption class="small muted">画像を押すと拡大して確認できます。</figcaption></figure><ol class="ai-progress" aria-label="取り込み手順">'+['画像・文章を用意','プロンプトをコピー','外部AIでレシピを作成','回答を貼り付け','レシピのプレビュー・保存'].map((s,i)=>'<li data-step="'+(i+1)+'">STEP '+(i+1)+' '+s+'</li>').join('')+'</ol><section class="section card"><h2>STEP 1：レシピ画像・文章を用意する</h2><p>ChatGPTなどのAIでレシピ画像や文章を読み取り、栄養価と食費を自動計算して保存できます。</p><p>本機能は外部AIを利用する方式です。食材コンシェルジュが外部AIに画像を自動送信することはありません。</p><details id="ai-guide"><summary>初めての方へ：利用方法とデータの扱い</summary><ol><li>レシピのスクリーンショットや文章のコピーを用意します。</li><li>専用プロンプトをコピーします。</li><li>外部AIを開き、レシピ画像・文章とプロンプトを入力します。</li><li>回答をこの画面に貼り付けて読み込みます。</li><li>プレビューでレシピや栄養価・食費を確認し、写真や参考URLを追加して保存します。</li></ol><p>外部AIに画像や文章を送信する際は、個人情報が含まれていないことを確認してください。各サービスの利用規約や利用回数制限が適用されます。権利を確認し、個人利用の範囲でご利用ください。</p><p>登録したマイレシピは、お使いのブラウザ内に保存されます。他の利用者には公開されません。別端末との自動同期はありません。ブラウザデータの削除や保存容量によって失われる場合があります。定期的にバックアップしてください。</p><p>AIの読み取り結果や栄養価・食費には誤差が生じる場合があります。登録前に内容をご確認ください。</p></details><p>取り込みたいレシピのスクリーンショットや文章を、お手元に用意してください。</p></section><section class="section card"><h2>STEP 2：専用プロンプトをコピーする</h2><div class="actions"><button class="btn" id="ai-copy">専用プロンプトをコピー</button></div><details><summary>専用プロンプトを表示・手動コピー</summary><textarea id="ai-prompt" aria-label="専用プロンプト" readonly></textarea></details></section><section class="section card"><h2>STEP 3：外部AIでレシピを作成する</h2><p>外部AIを開き、用意したレシピ画像・文章と専用プロンプトを入力してください。</p><div class="actions">'+[['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/'],['Claude','https://claude.ai/']].map(([label,href])=>'<a class="btn secondary" data-ai-external href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+'を開く</a>').join('')+'</div><details class="ai-chatgpt-manual"><summary>ChatGPTでの画像マニュアルを表示</summary><figure class="ai-manual-figure"><a href="'+url('assets/images/chatgpt-recipe-input-manual.png')+'" target="_blank" rel="noopener noreferrer" aria-label="ChatGPTでの画像マニュアルを拡大表示"><img src="'+url('assets/images/chatgpt-recipe-input-manual.png')+'" width="1536" height="1024" loading="lazy" alt="ChatGPTでの入力方法。1：レシピのスクリーンショットや文章を用意する。2：食材コンシェルジュの専用プロンプトを一緒に貼り付ける。3：送信ボタンを押す。"></a><figcaption class="small muted">画像を押すと拡大して確認できます。</figcaption></figure></details></section><section class="section card" id="ai-drop"><h2>STEP 4：AIの回答を貼り付ける</h2><label for="ai-json">AI回答（最大30件・2MB）</label><textarea class="ai-json" id="ai-json" placeholder="ここにChatGPTなどが出力した回答を貼り付けてください。" spellcheck="false"></textarea><div class="field"><label for="ai-file">JSONファイル選択（この枠にドロップもできます）</label><input id="ai-file" type="file" accept="application/json,.json"></div><div class="actions"><button class="btn secondary" id="ai-paste">クリップボードから貼り付ける</button><button class="btn" id="ai-parse">レシピを読み込む</button><button class="btn secondary" id="ai-sample">サンプルで試す</button><button class="btn secondary" id="ai-clear">入力内容をクリア</button><button class="btn secondary" id="ai-repair">AIにJSONを修正してもらうプロンプトをコピー</button></div><p id="ai-error" class="error-text" role="alert"></p></section><div class="actions"><button class="btn secondary" id="ai-draft">選択したレシピを下書き保存</button><label class="ai-check"><input id="ai-keep-original" type="checkbox">元のAI回答も保存する</label></div><details><summary>元のAI回答を確認</summary><pre id="ai-original"></pre></details><section id="ai-preview" class="section" aria-live="polite"></section>';
 const raw=main.querySelector('#ai-json'),preview=main.querySelector('#ai-preview'),error=main.querySelector('#ai-error');
 main.querySelector('#ai-prompt').value=prompt;
 let states=[],customFoods=[],all=[],pack=[],draftId=null,original='',busy=false,dirty=false,photoJobs=0;
 const objectURLs=new Set();
 function stage(n){main.querySelectorAll('[data-step]').forEach(el=>{if(Number(el.dataset.step)===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')})}stage(1);
 const clearPreview=()=>preview.replaceChildren();
 const message=e=>{error.textContent=e.message??String(e)};
 function changed(){dirty=true;clearPreview();stage(5)}
 function objectURL(blob){const value=URL.createObjectURL(blob);objectURLs.add(value);return value}
 function release(){for(const u of objectURLs)URL.revokeObjectURL(u);objectURLs.clear()}
 addEventListener('pagehide',release,{once:true});
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 function copy(value){return navigator.clipboard?.writeText(value).then(()=>notify('専用プロンプトをコピーしました')).catch(()=>{const p=main.querySelector('#ai-prompt');p.value=value;p.closest('details').open=true;p.focus();p.select();notify('自動コピーできません。選択したテキストを手動でコピーしてください。',true)})??Promise.resolve().then(()=>{const p=main.querySelector('#ai-prompt');p.value=value;p.closest('details').open=true;p.focus();p.select();notify('選択したテキストを手動でコピーしてください。')})}
 main.querySelector('#ai-copy').onclick=()=>{stage(2);return copy(prompt)};
 main.querySelector('#ai-repair').onclick=()=>copy('以下のレシピデータを、食材コンシェルジュ指定のJSON形式に修正してください。料理名、材料、分量、手順の内容は勝手に変更せず、不明な値はnullとして保持してください。JSON以外の説明文は出力しないでください。\n'+JSON.stringify(importSchema,null,2));
 main.querySelectorAll('[data-ai-external]').forEach(a=>a.onclick=()=>stage(3));
 const guide=main.querySelector('#ai-guide');
 try{guide.open=localStorage.getItem('food-concierge:ai-guide-closed')!=='true'}catch{guide.open=true}
 guide.ontoggle=()=>{try{localStorage.setItem('food-concierge:ai-guide-closed',String(!guide.open))}catch{}};
 async function loadFile(file){if(!file)return;if(file.size>limits.jsonBytes)throw Error('JSONファイルは2MB以下にしてください。');raw.value=await file.text();raw.dispatchEvent(new Event('input'))}
 raw.oninput=()=>{changed();stage(4)};
 main.querySelector('#ai-file').onchange=e=>loadFile(e.target.files[0]).catch(message);
 const drop=main.querySelector('#ai-drop');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();loadFile(e.dataTransfer.files[0]).catch(message)};
 main.querySelector('#ai-paste').onclick=async()=>{try{raw.value=await navigator.clipboard.readText();raw.dispatchEvent(new Event('input'))}catch{message(Error('クリップボードを読み取れません。入力欄へ直接貼り付けてください。'));raw.focus()}};
 function confirmDiscard(action){if(!dirty){action();return}const dialog=document.createElement('dialog');dialog.innerHTML='<h2>未保存の内容があります</h2><p>現在の入力を置き換えますか？</p><form method="dialog" class="actions"><button class="btn secondary" value="cancel" autofocus>キャンセル</button><button class="btn" value="confirm">置き換える</button></form>';document.body.append(dialog);dialog.onclose=()=>{if(dialog.returnValue==='confirm')action();dialog.remove()};dialog.showModal()}
 main.querySelector('#ai-clear').onclick=()=>confirmDiscard(()=>{raw.value='';states=[];original='';dirty=false;clearPreview();error.textContent='';main.querySelector('#ai-original').textContent='';release();stage(4)});
 main.querySelector('#ai-sample').onclick=()=>confirmDiscard(()=>{raw.value=JSON.stringify(sample,null,2);changed();stage(4)});
 function parseBatch(){
  if(new TextEncoder().encode(raw.value).length>limits.jsonBytes)throw Error('JSONは2MB以下にしてください。');
  const {data,corrected}=extractJSON(raw.value);if(data?.schemaVersion!==undefined&&data.schemaVersion!==1)throw Error('対応していないschemaVersionです。');if(data?.format&&data.format!==importSchema.format)throw Error('AI取り込み用のJSONではありません。');
  const list=Array.isArray(data)?data:Array.isArray(data?.recipes)?data.recipes:[data];if(!list.length||list.length>limits.recipes)throw Error('1回に1〜30件を指定してください。');
  if(new TextEncoder().encode(raw.value).length>limits.jsonBytes)throw Error('JSONは2MB以下にしてください。');
  const good=[],errors=[];list.forEach((r,n)=>{try{const recipe=parseRecipes(JSON.stringify(r),foods)[0];if(!recipe.tags.length)recipe.tags=suggestedTags(recipe,foods);if(corrected)recipe.warnings.push('説明文・コードブロック等からJSONを抽出しました。');good.push({recipe,selected:true,id:null,image:null,imageHash:null})}catch(e){errors.push((n+1)+'件目：'+e.message)}});return {good,errors};
 }
 main.querySelector('#ai-parse').onclick=()=>{try{const result=parseBatch();if(!result.good.length)throw Error(result.errors.join('\n'));states=result.good;original=raw.value;main.querySelector('#ai-original').textContent=original;error.textContent=result.errors.join('\n');changed();draw()}catch(e){message(e)}};
 function currentFoods(){return customFoods.map(c=>c.food)}
 function draw(){return showPreview()}
 async function setPhoto(state,article,file){
  if(!file)return;
  photoJobs++;const button=preview.querySelector('#ai-save');if(button)button.disabled=true;
  try{
   const bitmap=await decodePhoto(file);
   try{const image=await cropPhoto(bitmap,50,50);state.image=image;state.imageHash=await imageHash(image)}finally{bitmap.close()}
   article.querySelector('[data-photo-preview]').src=objectURL(state.image);
   article.querySelector('[data-photo-preview]').alt=state.recipe.title;
   dirty=true;article.querySelector('[data-confirm]').checked=false;
  }finally{photoJobs--;if(button)button.disabled=photoJobs>0}
 }
 function validated(state){
  const recipe=parseRecipes(JSON.stringify(state.recipe),foods,{trusted:true})[0];if(!recipe.title||!recipe.ingredients.length||!recipe.steps.length)throw Error('レシピ名、1件以上の材料、1件以上の手順を確認してください。');
  return recipe;
 }
 async function showPreview(){
  clearPreview();release();try{if(photoJobs)throw Error('写真を処理しています。完了してからプレビューしてください。');const selected=states.filter(s=>s.selected);if(!selected.length)throw Error('登録対象を選択してください。');
   const valid=[];const errors=[];selected.forEach(s=>{try{valid.push({state:s,recipe:validated(s)})}catch(e){errors.push((s.recipe.title||'未入力')+'：'+e.message)}});error.textContent=errors.join('\n');if(!valid.length)return;
   all=await entries();const candidates=[...all.filter(r=>r.kind==='recipe'),...read('myRecipes').map(r=>({id:r.id,recipe:{title:r.title,sourceUrl:r.url,ingredients:[],steps:r.steps.split('\n')},legacy:true})),...pack.map(r=>({...r,public:true}))];
   preview.innerHTML='<h2>レシピのプレビューを確認し、必要であれば写真や参考URLを入力して保存</h2>'+valid.map(({state:s,recipe:r},n)=>{
    const d=duplicateCandidates(r,[...candidates,...valid.filter(x=>x.state!==s).map(x=>({recipe:x.recipe,batch:true}))],s.imageHash).filter(x=>x.id!==s.id);return '<article class="card section" data-preview-recipe="'+n+'"><h3>'+esc(r.title)+'</h3><img data-photo-preview class="my-recipe-photo" src="'+esc(s.image?objectURL(s.image):url('assets/images/recipe-no-photo.svg'))+'" alt="'+esc(s.image?r.title:'写真なし')+'" width="512" height="512"><label>料理写真（任意）<input data-photo type="file" accept="image/jpeg,image/png,image/webp"></label><button class="btn secondary" data-photo-remove>写真なしにする</button><p>'+esc(r.servings??'人数未確定')+'人分 ／ 調理時間 '+esc(r.cookTimeMinutes??'未確定')+'分</p><p>'+r.tags.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</p><ul>'+r.ingredients.map(i=>'<li>'+esc(i.group)+' '+esc(i.name)+' '+esc(i.originalAmount)+' ／ 使用量 '+esc(weightFor(i,currentFoods().find(f=>f.id===i.customFoodId)).grams??'未確定')+'g</li>').join('')+'</ul><ol>'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p class="recipe-lines">'+esc(r.notes)+'</p><label>参考URL（任意）<input data-source-url type="url" maxlength="2048" placeholder="https://example.com/recipe" value="'+esc(r.sourceUrl)+'"></label>'+calculationMarkup(calculateImported(r,foods,currentFoods()),esc)+(d.length?'<aside class="alert"><p>似ているレシピがすでに登録されています。</p><ul>'+d.map(c=>'<li>'+esc(c.recipe?.title??c.title)+(c.id?'<a target="_blank" rel="noopener noreferrer" href="'+url(c.public?'recipe.html?id='+encodeURIComponent(c.id):'app/my-recipe.html?id='+encodeURIComponent(c.id))+'">既存レシピを見る</a>':'（今回の取り込み内）')+'</li>').join('')+'</ul><p>別レシピとして登録する場合は下の確認欄を選択してください。中止する場合はチェックを外したままにしてください。</p></aside>':'')+'<label class="ai-check"><input type="checkbox" data-confirm="'+n+'">'+(s.id?'編集内容を確認して更新する':'内容・未確定項目を確認し、別レシピとして登録する')+'</label><p data-save-result="'+n+'" role="status"></p></article>';
   }).join('')+'<div class="actions"><button class="btn" id="ai-save">確認したレシピを一括保存</button></div><aside class="ai-save-notice small muted" aria-label="保存に関する注意書き"><p>情報が不足している場合は、AIに不足している内容を伝え、回答を作り直してもらってください。保存後に「マイレシピ」から写真や参考URLを追加することもできます。</p><p>AIの回答をうまく取り込めない場合は、下の「手動入力でやり直し」ボタンから、ご自身でレシピを入力して登録できます。</p><a class="btn secondary" id="ai-restart-manual" href="'+url('app/my-recipes.html#new-recipe')+'">手動入力でやり直し</a></aside>';
   stage(5);
   preview.querySelectorAll('[data-preview-recipe]').forEach(article=>{
    const state=valid[Number(article.dataset.previewRecipe)].state;
    article.querySelector('[data-source-url]').oninput=e=>{
     state.recipe.sourceUrl=e.target.value.trim();dirty=true;
     article.querySelector('[data-confirm]').checked=false;
    };
    article.querySelector('[data-photo]').onchange=e=>setPhoto(state,article,e.target.files[0]).catch(message);
    article.querySelector('[data-photo-remove]').onclick=()=>{
     if(photoJobs)return;
     state.image=null;state.imageHash=null;dirty=true;
     article.querySelector('[data-photo]').value='';
     const image=article.querySelector('[data-photo-preview]');image.src=url('assets/images/recipe-no-photo.svg');image.alt='写真なし';
     article.querySelector('[data-confirm]').checked=false;
    };
   });
   preview.querySelector('#ai-save').onclick=async()=>{
    if(busy||photoJobs)return;busy=true;const button=preview.querySelector('#ai-save');button.disabled=true;
    try{const chosen=[...preview.querySelectorAll('[data-confirm]:checked')].map(c=>({index:Number(c.dataset.confirm),...valid[Number(c.dataset.confirm)]}));if(!chosen.length)throw Error('保存するレシピの確認欄をチェックしてください。');const records=chosen.map(({state:s})=>({id:s.id??'my-recipe-'+uid(),kind:'recipe',schemaVersion:1,sourceType:'external-ai-import',recipe:validated(s),image:s.image,imageHash:s.imageHash,favorite:s.favorite??false,createdAt:s.createdAt??new Date().toISOString(),updatedAt:new Date().toISOString(),calculation:calculateImported(validated(s),foods,currentFoods()),masterVersion:'foods:2026-12-02',...(main.querySelector('#ai-keep-original').checked?{originalAI:original}:{})}));await writeEntries(records,chosen.length===states.length&&draftId?[draftId]:[]);chosen.forEach((c,n)=>{preview.querySelector('[data-save-result="'+c.index+'"]').textContent=records[n].recipe.title+'：保存しました';c.state.saved=true});states=states.filter(s=>!s.saved);dirty=states.length>0;stage(5);notify(records.length+'件を保存しました。');if(!states.length){draftId=null;raw.value=''}else draw();if(records.length===1&&!states.length){dirty=false;location.href=url('app/my-recipe.html?id='+encodeURIComponent(records[0].id))}else{button.replaceWith(Object.assign(document.createElement('a'),{href:url('app/my-recipes.html'),textContent:'マイレシピ一覧へ',className:'btn'}))}}
    catch(e){message(e);button.disabled=false}finally{busy=false}
   };
  }catch(e){message(e)}
 }
 main.querySelector('#ai-draft').onclick=async()=>{if(busy)return;busy=true;try{if(photoJobs)throw Error('写真の処理完了をお待ちください。');const selected=states.filter(s=>s.selected);if(!selected.length&&!raw.value.trim())throw Error('下書きの内容を入力してください。');const id=draftId??'draft-'+uid(),record={id,kind:'draft',states:selected,title:selected[0]?.recipe.title||'解析前の下書き',createdAt:new Date().toISOString()};if(!selected.length||main.querySelector('#ai-keep-original').checked)record.raw=raw.value;await writeEntries([record]);draftId=id;dirty=false;notify('下書きを保存しました。')}catch(e){message(e)}finally{busy=false}};
 try{all=await entries();customFoods=all.filter(r=>r.kind==='food');const params=new URLSearchParams(location.search),requested=params.get('draft'),edit=params.get('edit');if(requested){const draft=all.find(r=>r.id===requested&&r.kind==='draft');if(!draft)throw Error('下書きが見つかりません。');draftId=draft.id;states=draft.states??[];raw.value=draft.raw??'';original=draft.raw??'';if(states.length)draw()}else if(edit){const saved=all.find(r=>r.id===edit&&r.kind==='recipe');if(!saved)throw Error('編集対象が見つかりません。');states=[{...saved,selected:true}];draw()}else if(params.has('manual')){location.href=url('app/my-recipes.html#new-recipe')}}catch(e){message(e)}
 try{pack=(await getRecipePack()).recipes;const id=new URLSearchParams(location.search).get('copy');if(id){const r=pack.find(r=>r.id===id);if(!r)throw Error('複製元が見つかりません。');const ingredients=(r.ingredients??[]).map(i=>typeof i==='string'?{name:i,grams:null}:{name:i.name??i.food??'',originalAmount:String(i.amount??i.quantity??''),amount:typeof i.amount==='number'?i.amount:null,unit:i.unit??'',grams:typeof i.grams==='number'?i.grams:null});raw.value=JSON.stringify({title:r.title,servings:r.servings??null,cookTimeMinutes:r.cookTimeMinutes??null,ingredients,steps:r.steps??[],sourceUrl:r.sourceUrl??r.source?.url??'',notes:'掲載レシピからの複製。材料と分量を確認してください。'});main.querySelector('#ai-parse').click()}}catch(e){message(e)}
}
