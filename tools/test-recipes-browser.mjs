import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';
import {runRecipeTests} from './test-recipes.mjs';

const qa=path.resolve('.qa'); await mkdir(qa,{recursive:true});
const data=await runRecipeTests();
const server=await serve(path.resolve('.'),4175,'/food-concierge');
const chrome=spawn(globalThis.process?.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=9335','--user-data-dir='+path.join(qa,'recipe-chrome-profile'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try {
  let target;
  for(let i=0;i<50;i++){try{target=(await (await fetch('http://127.0.0.1:9335/json/list',{signal:AbortSignal.timeout(500)})).json()).find(t=>t.type==='page');if(target)break}catch{}await delay(100)}
  assert.ok(target,'Chrome DevTools起動');
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true})});
  let serial=0; const pending=new Map(); const exceptions=[];
  socket.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(msg.id){const cb=pending.get(msg.id);pending.delete(msg.id);msg.error?cb?.reject(Error(JSON.stringify(msg.error))):cb?.resolve(msg.result)}else if(msg.method==='Runtime.exceptionThrown')exceptions.push(msg.params.exceptionDetails)});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},10000);pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}))});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
  const wait=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(50)}throw Error('Timeout: '+expression)};
  const navigate=async file=>{const url=new URL(file,'http://127.0.0.1:4175/food-concierge/');await send('Page.navigate',{url:url.href});if(url.pathname.endsWith('/recommend.html'))url.pathname=url.pathname.replace('/recommend.html','/foods.html');await wait("location.href === " + JSON.stringify(url.href) + " && document.readyState==='complete' && !document.querySelector('.loading') && !!document.querySelector('#main h1')");};
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
  const checks=[];
  for(const [label,width,height] of [['pc',1440,1000],['tablet',768,1024],['sp',390,844]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='sp'});
    await navigate('food-detail.html?id=001');await wait("document.querySelectorAll('#food-recipes .recipe-card').length>=2");
    assert.equal(await evaluate("document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type .recipe-card').length"),3);
    await evaluate("document.querySelector('#food-recipes').scrollIntoView({behavior:'instant'})");
    await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
    const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(qa,'recipes-food-'+label+'.png'),Buffer.from(shot.data,'base64'));
    await evaluate("document.querySelector('#food-recipes a').focus()");
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await wait("location.pathname.endsWith('recipe.html') && document.querySelector('.recipe-steps')");
    assert.equal(await evaluate("document.querySelector('h1').textContent"),'レンジでしっとりサラダチキン（皮なし）');
    await wait("document.querySelector('img[loading=lazy]').complete && document.querySelector('img[loading=lazy]').naturalWidth>0");
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
    await evaluate('scrollTo(0,0)');const shot2=await send('Page.captureScreenshot',{format:'png'});await writeFile(path.join(qa,'recipes-detail-'+label+'.png'),Buffer.from(shot2.data,'base64'));
    await evaluate("document.querySelector('#main > a').click()");await wait("location.pathname.endsWith('food-detail.html') && document.querySelectorAll('.recipe-card').length>=2");
    checks.push(label+': 食材→レシピ（Enterキー）→食材、画像表示、横はみ出しなし');
    for (const id of ['salad-chicken-skinless','chicken-mizore-skinless','chicken-ponzu-skinless','salad-chicken-skin-on','chicken-mizore-skin-on','chicken-ponzu-skin-on','tofu-chocolate','tofu-teriyaki','tofu-egg-ankake']) {
      await navigate('recipe.html?id='+id); await wait("document.querySelector('.recipe-steps')");
      await wait("document.querySelector('.recipe-figure img').complete && document.querySelector('.recipe-figure img').naturalWidth>0");
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
      assert.ok(await evaluate("document.querySelector('#main').textContent.includes('費用・栄養（1人分・推定概算）')"));
      assert.ok(await evaluate("document.querySelector('a[href^=\"https://\"]') !== null"));
      if (id==='chicken-mizore-skin-on') { const addedShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); await writeFile(path.join(qa,'recipes-added-'+label+'.png'),Buffer.from(addedShot.data,'base64')); }
    }
    await navigate('food-detail.html?id=031');await wait("document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type .recipe-card').length===3");
    await navigate('food-detail.html?id=008');await wait("document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type .recipe-card').length===1");
    assert.equal(await evaluate("document.querySelector('#food-recipes > .recipe-grid:first-of-type h3').textContent"),'豆腐の照り焼きステーキ');
    await navigate('food-detail.html?id=009');await wait("document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type .recipe-card').length===2");
    assert.equal(await evaluate("document.querySelector('#food-recipes > .recipe-grid:first-of-type').textContent.includes('豆腐の生チョコレート風デザート')"),true);
    checks.push(label+': 木綿1件・絹ごし2件の材料別表示');
    checks.push(label+': 追加9件の詳細・WebP・概算値・参考元、皮あり5件、横はみ出しなし');
    await navigate('recipe.html?id=nuts-g2');await wait("document.querySelector('.recipe-steps')");checks.push(label+': 末尾食材かつお節の新レシピへの直接アクセス');
    await navigate('foods.html?q=鶏'); assert.ok(await evaluate("document.querySelectorAll('.food-card').length>0"));
    await navigate('ranking.html');assert.ok(await evaluate("document.querySelectorAll('tbody tr').length>0"));
    await navigate('recommend.html?goal=protein&q=');assert.ok(await evaluate("document.querySelectorAll('.food-card').length>0"));

    for (const recipe of (await (await fetch('http://127.0.0.1:4175/food-concierge/recipe_pack/recipes.json')).json()).recipes.filter(r=>r.id.startsWith('meat-'))) {
      await navigate('recipe.html?id='+recipe.id);
      await wait("document.querySelector('.recipe-figure img')?.naturalWidth>0");
      assert.equal(await evaluate("document.querySelector('h1').textContent"),recipe.title);
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
      assert.ok(await evaluate("document.querySelector('#main').textContent.includes('食物繊維')"));
      assert.equal(await evaluate("document.querySelector('a[target=_blank]')?.rel"),'noopener noreferrer');
    }
    await navigate('recipe.html?id=meat-a1&food=032');
    await wait("document.querySelector('#recipe-primary-food')");
    const beforeNutrition=await evaluate("document.querySelector('#main').textContent");
    await evaluate("const select=document.querySelector('#recipe-primary-food'); select.value='鶏もも肉（皮あり）'; select.dispatchEvent(new Event('change'))");
    await wait("document.querySelector('#recipe-primary-food')?.value==='鶏もも肉（皮あり）'");
    assert.notEqual(await evaluate("document.querySelector('#main').textContent"),beforeNutrition);
    const meatShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
    await writeFile(path.join(qa,'meat-detail-'+label+'.png'),Buffer.from(meatShot.data,'base64'));
    await navigate('food-detail.html?id=002');
    await wait("document.querySelector('#food-recipes a[href*=meat-a1]')");
    await navigate('food-detail.html?id=022');
    await wait("document.querySelector('#food-recipes a[href*=meat-o2]')");
    await navigate('recipe.html?id=recipe-005');
    assert.match(await evaluate("document.querySelector('h1').textContent"),/見つかりません/);
    await navigate('recommend.html?q=鶏もも&goal=');
    await evaluate("document.querySelector('[data-view=recipes]').click()");
    await wait("document.querySelector('#result-count').textContent==='2件'");
    assert.equal(await evaluate("document.querySelectorAll('#results .recipe-card').length"),2);
    assert.ok(await evaluate("[...document.querySelectorAll('#results a')].some(a=>a.href.includes('meat-a1'))"));
    await evaluate("document.querySelector('#q').value='存在しない食材';document.querySelector('#search-form').requestSubmit()");
    await wait("document.querySelector('#result-count').textContent==='0件'");
    checks.push(label+': 肉34品の画像・栄養・外部リンク・幅、鶏もも共有と切替、にんじん関連、削除済みID、料理検索の重複排除・0件表示');
    checks.push(label+': 食材検索・ランキング・目的別提案');
    const vegetables=(await (await fetch('http://127.0.0.1:4175/food-concierge/recipe_pack/recipes.json')).json()).recipes.filter(r=>r.id.startsWith('veg-'));
    for(const recipe of vegetables){
      await navigate('recipe.html?id='+recipe.id);
      await wait("document.querySelector('.recipe-figure img')?.naturalWidth>0");
      assert.equal(await evaluate("document.querySelector('h1').textContent"),recipe.title);
      assert.equal(await evaluate("document.querySelector('.recipe-figure img').getAttribute('src').endsWith('/'+"+JSON.stringify(recipe.image)+")"),true);
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true);
      assert.equal(await evaluate("document.querySelector('a[target=_blank]')?.href"),new URL(recipe.reference.url).href);
      assert.ok(await evaluate("document.querySelector('#main').textContent.includes('AI生成の完成イメージ') && document.querySelector('#main').textContent.includes('栄養価・食費は目安') && document.querySelector('#main').textContent.includes('食物繊維')"));
      if(recipe.id==='veg-a1'||recipe.id==='veg-ad2'){
        const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
        await writeFile(path.join(qa,recipe.id+'-'+label+'.png'),Buffer.from(shot.data,'base64'));
      }
    }
    await navigate('food-detail.html?id=021');
    await wait("document.querySelector('#food-recipes a[href*=veg-c1]')");
    assert.equal(await evaluate("document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type .recipe-card').length"),2);
    await navigate('food-detail.html?id=008');
    await wait("document.querySelector('#food-recipes a[href*=veg-z1]')");
    await navigate('recipe.html?id=recipe-133');
    assert.match(await evaluate("document.querySelector('h1').textContent"),/見つかりません/);
    await navigate('recommend.html?q=キャベツ&goal=');
    await evaluate("document.querySelector('[data-view=recipes]').click()");
    await wait("document.querySelector('#results a[href*=veg-a1]')");
    assert.equal(await evaluate("!!document.querySelector('#results a[href*=recipe-133]')"),false);
    checks.push(label+': 野菜60件の料理名・画像・栄養・参考元・幅、野菜の主材料2品、豆腐の関連レシピ、旧ID非表示、キャベツ検索');
  }
  await navigate('recipe.html?id=unknown');assert.match(await evaluate("document.querySelector('h1').textContent"),/見つかりません/);
  await navigate('food-detail.html?id=unknown');assert.match(await evaluate("document.querySelector('#main').textContent"),/食材が見つかりません/);
  checks.push('未登録レシピID・食材IDの案内');
  await send('Network.setBlockedURLs',{urls:['*recipe_pack/recipes.json*']});
  await navigate('food-detail.html?id=001');await wait("document.querySelector('#food-recipes button')");
  assert.ok(await evaluate("document.querySelector('#compareFood') !== null"));
  await navigate('recipe.html?id=salad-chicken-skinless');await wait("document.querySelector('#main button')");
  await send('Network.setBlockedURLs',{urls:[]});await evaluate("document.querySelector('#main button').click()");await wait("document.querySelector('.recipe-steps')");
  checks.push('データ取得失敗：食材詳細の既存機能維持・レシピ詳細エラー・再試行成功');
  await send('Network.setBlockedURLs',{urls:['*recipe_pack/images/*']});
  await navigate('recipe.html?id=salad-chicken-skinless');await wait("document.querySelector('.recipe-image-missing')");
  assert.ok(await evaluate("document.querySelector('.recipe-steps') !== null"));
  await navigate('food-detail.html?id=001');await wait("document.querySelectorAll('.recipe-card .recipe-image-missing').length>=2");
  checks.push('画像失敗：カードと詳細で代替文、本文とリンク維持');
  await send('Network.setBlockedURLs',{urls:[]});
  assert.deepEqual(exceptions,[]);
  const result={data,checks,uncaughtExceptions:exceptions.length,hosting:'GitHub Pages相当の /food-concierge/ サブパス',viewports:['1440x1000','768x1024','390x844']};
  await writeFile(path.join(qa,'recipe-browser-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{socket?.close();chrome.kill();await new Promise(r=>server.close(r))}
