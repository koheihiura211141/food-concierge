import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {serve} from './serve.mjs';

const qa=path.resolve('.qa/price-review');
await mkdir(qa,{recursive:true});
const server=await serve(path.resolve('.'),4177,'/food-concierge');
const chrome=spawn(globalThis.process?.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=9337','--user-data-dir='+path.join(qa,'chrome-profile'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let socket;
try{
  let target;
  for(let i=0;i<50;i++){
    try{target=(await(await fetch('http://127.0.0.1:9337/json/list',{signal:AbortSignal.timeout(500)})).json()).find(t=>t.type==='page');if(target)break}catch{}
    await delay(100);
  }
  assert.ok(target,'Chrome DevTools起動');
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  let serial=0;
  const pending=new Map(),exceptions=[];
  socket.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.id){const callback=pending.get(message.id);pending.delete(message.id);message.error?callback?.reject(Error(JSON.stringify(message.error))):callback?.resolve(message.result)}else if(message.method==='Runtime.exceptionThrown')exceptions.push(message.params.exceptionDetails)});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},10000);pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value)},reject:error=>{clearTimeout(timer);reject(error)}});socket.send(JSON.stringify({id,method,params}))});
  const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value};
  const navigate=async file=>{await send('Page.navigate',{url:'http://127.0.0.1:4177/food-concierge/'+file});for(let i=0;i<100;i++){if(await evaluate("document.readyState==='complete' && !document.querySelector('.loading') && document.querySelector('main')?.innerText.includes('価格')"))return;await delay(50)}throw Error('ページ読み込み失敗 '+file)};
  await send('Page.enable');await send('Runtime.enable');
  await navigate('food-detail.html?id=031');
  const detail=await evaluate("({text:document.querySelector('main').innerText,link:document.querySelector('a[href*=\"4035a.xlsx\"]')?.href})");
  assert.match(detail.text,/鶏むね肉（皮あり）/);assert.match(detail.text,/111/);assert.match(detail.text,/推定参考価格/);assert.match(detail.text,/皮の有無が未指定/);assert.match(detail.text,/2026年10月 月次/);
  assert.equal(detail.link,'https://lin.alic.go.jp/alic/statis/dome/data2/j_excel/4035a.xlsx');
  const data=await evaluate("(async()=>{const s=await import('./assets/js/food-service.js');const foods=s.withPrices(await s.getFoods());return {total:foods.length,priced:foods.filter(f=>f.price>0).length,missing:foods.filter(f=>f.price===null).length,skinless:foods.find(f=>f.id==='001').price,personal:s.withPrices(await s.getFoods(),[{foodId:'031',price:400,weight:500,date:'2026-12-01'}]).find(f=>f.id==='031').price}})()");
  assert.deepEqual(data,{total:150,priced:150,missing:0,skinless:214,personal:80});
  await navigate('food-detail.html?id=001');
  const skinlessDetail=await evaluate("document.querySelector('main').innerText");
  assert.match(skinlessDetail,/214/);assert.match(skinlessDetail,/推定参考価格（店舗販売価格）/);assert.match(skinlessDetail,/標準150g|130～170g/);
  await navigate('food-detail.html?id=031');
  const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
  await writeFile(path.join(qa,'chicken-breast-detail.png'),Buffer.from(screenshot.data,'base64'));
  await navigate('ranking.html');
  const ranked=await evaluate("(async()=>{const s=await import('./assets/js/food-service.js');return s.rank(s.withPrices(await s.getFoods())).find(f=>f.id==='031')?.price})()");
  assert.ok(Math.abs(ranked-111)<1e-10);
  assert.equal(exceptions.length,0,JSON.stringify(exceptions));
  const result={passed:9,checks:['鶏むね皮あり詳細','111円表示','推定条件・調査月','ALIC公式リンク','HTTPで150食材・150価格取得','皮なし214円の独立出典','店舗販売価格と重量仮定表示','個人購入価格優先','ランキング反映・JS例外なし'],data};
  await writeFile(path.join(qa,'browser-results.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
}finally{socket?.close();chrome.kill();await new Promise(resolve=>server.close(resolve))}
