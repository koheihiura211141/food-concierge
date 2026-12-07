import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';


const qa=path.resolve('.qa');await mkdir(qa,{recursive:true});

const pack=JSON.parse(await readFile('recipe_pack/recipes.json','utf8'));
const master=JSON.parse(await readFile('assets/data/foods.json','utf8'));
const recipes=[...pack.recipes,...Object.values(pack.recipeVariants||{}).flat()].filter(r=>r.id.startsWith('eggdairy-'));
const server=await serve(path.resolve('.'),4183,'/food-concierge');
const chrome=spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',[
 '--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
 '--remote-debugging-port=9343','--user-data-dir='+path.join(qa,'pagination-chrome-profile'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let target;for(let i=0;i<70;i++){try{target=(await(await fetch('http://127.0.0.1:9343/json/list',{signal:AbortSignal.timeout(500)})).json()).find(t=>t.type==='page');if(target)break;}catch{}await delay(100);}
 assert.ok(target,'Chrome起動');socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
 let serial=0;const pending=new Map(),exceptions=[],failures=[];
 socket.addEventListener('message',e=>{
  const m=JSON.parse(e.data);
  if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(Error(JSON.stringify(m.error))):p?.resolve(m.result);}
  else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);
  else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failures.push({url:m.params.response.url,status:m.params.response.status});
 });
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},12000);pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r);},reject:e=>{clearTimeout(timer);reject(e);}});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const wait=async expression=>{for(let i=0;i<180;i++){if(await evaluate(expression))return;await delay(50);}throw Error('Timeout '+expression);};
 const navigate=async file=>{const url=new URL(file,'http://127.0.0.1:4183/food-concierge/');await send('Page.navigate',{url:url.href});if(url.pathname==='/food-concierge/recommend.html')url.pathname=url.pathname.replace('/recommend.html','/foods.html');await wait('location.href==='+JSON.stringify(url.href)+" && document.readyState==='complete' && !!document.querySelector('#main h1') && !document.querySelector('.loading')");};
 const screenshot=async file=>{const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(path.join(qa,file),Buffer.from(shot.data,'base64'));};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');

 const checks=[];
 await navigate('foods.html?goal=');
 await evaluate("localStorage.setItem('food-concierge:v1:session','true')");
 for(const [label,width,height] of [['pc',1440,1000],['tablet',768,1024],['sp',390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='sp'});
  for(const file of ['foods.html?goal=','app/recommend.html?goal=']){
   await navigate(file);
   for(const mode of ['foods','recipes']){
    await evaluate("document.querySelector('[data-view="+mode+"]').click()");
    await wait("document.querySelectorAll('#pagination button').length>2");
    for(const page of [2,3,1]){
     await evaluate("document.querySelector('#pagination').scrollIntoView({block:'end',behavior:'instant'})");
     await evaluate("document.querySelectorAll('#pagination button')["+(page-1)+"].click()");
     await delay(300);
     const position=await evaluate("({top:document.querySelector('[aria-label=\"検索結果\"] .section-head').getBoundingClientRect().top,active:document.activeElement.tagName,page:document.querySelector('#pagination [aria-current]').textContent,overflow:document.documentElement.scrollWidth>innerWidth})");
     assert.ok(Math.abs(position.top)<2,JSON.stringify({label,file,mode,page,...position}));
     assert.equal(position.active,'H2');assert.equal(position.page,String(page));assert.equal(position.overflow,false);
     checks.push({label,file,mode,page,top:position.top});
    }
   }
  }
 }
 assert.deepEqual(exceptions,[]);assert.deepEqual(failures.filter(f=>!f.url.endsWith('/favicon.ico')),[]);
 await writeFile(path.join(qa,'pagination-browser-results.json'),JSON.stringify({passed:true,checks,exceptions,failures},null,2));console.log('Pagination: '+checks.length+' checks passed');
}finally{socket?.close();chrome.kill();await new Promise(r=>server.close(r));}
