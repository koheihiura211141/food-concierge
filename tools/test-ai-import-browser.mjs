import {WebSocket} from './cdp-socket.mjs';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';


const qa=path.resolve('.qa'); await mkdir(qa,{recursive:true});

const server=await serve(path.resolve('.'),4186,'/food-concierge');
const chrome=spawn(globalThis.process?.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=9346','--user-data-dir='+path.join(qa,'ai-import-chrome-profile'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try {
  let target;
  for(let i=0;i<50;i++){try{target=(await (await fetch('http://127.0.0.1:9346/json/list',{signal:AbortSignal.timeout(500)})).json()).find(t=>t.type==='page');if(target)break}catch{}await delay(100)}
  assert.ok(target,'Chrome DevTools起動');
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true})});
  let serial=0; const pending=new Map(); const exceptions=[];
  socket.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(msg.id){const cb=pending.get(msg.id);pending.delete(msg.id);msg.error?cb?.reject(Error(JSON.stringify(msg.error))):cb?.resolve(msg.result)}else if(msg.method==='Runtime.exceptionThrown')exceptions.push(msg.params.exceptionDetails)});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},10000);pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id,method,params}))});
  const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression:expression.includes("await ")?"(async()=> ("+expression+"))()":expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
  const wait=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(50)}throw Error('Timeout: '+expression)};
  const navigate=async file=>{const url=new URL(file,'http://127.0.0.1:4186/food-concierge/');await send('Page.navigate',{url:url.href});if(url.pathname.endsWith('/recommend.html'))url.pathname=url.pathname.replace('/recommend.html','/foods.html');await wait("location.href === " + JSON.stringify(url.href) + " && document.readyState==='complete' && !document.querySelector('.loading') && !!document.querySelector('#main h1')");};
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');

  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await navigate('app/ai-recipe-import.html');
  await evaluate("await new Promise((resolve,reject)=>{const r=indexedDB.deleteDatabase('food-concierge-personal-recipes');r.onsuccess=resolve;r.onerror=reject})");
  await wait("!!document.querySelector('#ai-sample')");
  await evaluate("document.querySelector('#ai-sample').click();document.querySelector('#ai-parse').click()");
  await wait("!!document.querySelector('#ai-save')");
  assert.equal(await evaluate("document.querySelector('#ai-editors')"),null);
  assert.match(await evaluate("document.querySelector('#ai-preview').textContent"),/レシピのプレビューを確認し、必要であれば写真や参考URLを入力して保存/);
  await wait("!!document.querySelector('#ai-save')");
  assert.equal(await evaluate("(await (await import('../assets/js/my-recipe-db.js')).entries()).length"),0);
  await evaluate("document.querySelector('#ai-save').click()");
  assert.match(await evaluate("document.querySelector('#ai-error').textContent"),/確認欄/);
  await evaluate("document.querySelector('[data-confirm]').checked=true;document.querySelector('#ai-save').click()");
  await wait("location.pathname.endsWith('my-recipe.html') && !!document.querySelector('#ai-edit')");
  var savedId=await evaluate("(await (await import('../assets/js/my-recipe-db.js')).entries())[0].id");
  await navigate('app/my-recipes.html');
  await wait("document.querySelector('#ai-collection a') !== null");
  assert.match(await evaluate("document.querySelector('#ai-collection').textContent"),/鶏むね肉/);
  await evaluate("document.querySelector('[data-ai-favorite]').click()");
  await wait("document.querySelector('[data-ai-favorite]').getAttribute('aria-pressed')==='true'");
  await navigate('app/my-recipe.html?id='+savedId);
  await wait("!!document.querySelector('#ai-edit')");
  assert.match(await evaluate("document.querySelector('#main').textContent"),/157.5/);
  await evaluate("document.querySelector('#ai-edit').click()");
  await wait("location.search.includes('edit=') && !!document.querySelector('#ai-parse')");

  await evaluate("document.querySelector('[data-source-url]').value='https://example.com/recipe';document.querySelector('[data-source-url]').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#ai-draft').click()");
  await wait("document.querySelector('#feedback')?.textContent.includes('下書きを保存')");
  await navigate('app/my-recipes.html');
  await wait("document.querySelector('#ai-drafts a')!==null");
  assert.match(await evaluate("document.querySelector('#ai-drafts').textContent"),/鶏むね肉/);
  for(const width of [390,768,1440]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width===390});
    assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth'), 'no horizontal overflow at '+width);
  }
  assert.deepEqual(exceptions,[]);
  console.log('AI browser: parse, no auto-save, confirmation, IndexedDB save, favorite, detail, draft editing, responsive layout passed');
}finally{socket?.close();chrome.kill();await new Promise(r=>server.close(r))}
