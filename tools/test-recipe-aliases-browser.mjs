import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';


const qa=path.resolve('.qa');await mkdir(qa,{recursive:true});

const pack=JSON.parse(await readFile('recipe_pack/recipes.json','utf8'));
const master=JSON.parse(await readFile('assets/data/foods.json','utf8'));
const recipes=[...pack.recipes,...Object.values(pack.recipeVariants||{}).flat()].filter(r=>r.id.startsWith('eggdairy-'));
const server=await serve(path.resolve('.'),4182,'/food-concierge');
const chrome=spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',[
 '--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
 '--remote-debugging-port=9342','--user-data-dir='+path.join(qa,'alias-chrome-profile'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let target;for(let i=0;i<70;i++){try{target=(await(await fetch('http://127.0.0.1:9342/json/list',{signal:AbortSignal.timeout(500)})).json()).find(t=>t.type==='page');if(target)break;}catch{}await delay(100);}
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
 const navigate=async file=>{const url=new URL(file,'http://127.0.0.1:4182/food-concierge/');await send('Page.navigate',{url:url.href});if(url.pathname.endsWith('/recommend.html'))url.pathname=url.pathname.replace('/recommend.html','/foods.html');await wait('location.href==='+JSON.stringify(url.href)+" && document.readyState==='complete' && !!document.querySelector('#main h1') && !document.querySelector('.loading')");};
 const screenshot=async file=>{const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(path.join(qa,file),Buffer.from(shot.data,'base64'));};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 const checks=[];
 for(const [oldId,newId] of [['recipe-267','seaweed-a1'],['recipe-270','seaweed-b1'],['recipe-232','grain-m2'],['recipe-235','grain-o1']]){
  const recipe=pack.recipes.find(r=>r.id===newId);
  await navigate('recipe.html?id='+oldId);
  await wait("document.querySelector('.recipe-figure img')?.naturalWidth>0");
  assert.equal(await evaluate("document.querySelector('h1').textContent"),recipe.title);
  assert.ok(await evaluate("document.querySelector('.recipe-figure img').src.endsWith("+JSON.stringify('/recipe_pack/'+recipe.image)+")"));
  assert.equal(await evaluate("document.querySelector('[data-favorite]').dataset.favorite"),'pack:'+newId);
  checks.push(oldId+' → '+newId+': title/image/favorite canonical');
 }
 await navigate('recipe.html?id=eggdairy-a2');
 await wait("document.querySelector('.recipe-figure img')?.src.includes('eggdairy-a2.webp')");
 assert.equal(await evaluate("document.querySelector('[data-favorite]').dataset.favorite"),'pack:veg-d1');
 checks.push('eggdairy alternate retained');
 await evaluate("localStorage.setItem('food-concierge:v1:favorites',JSON.stringify(['pack:recipe-267','pack:seaweed-a1']))");
 await navigate('app/my-recipes.html');
 await wait("document.querySelectorAll('#favorite-recipes article').length===1");
 const href=await evaluate("document.querySelector('#favorite-recipes h3 a').href");
 assert.equal(new URL(href).searchParams.get('id'),'seaweed-a1');
 await evaluate("document.querySelector('#favorite-recipes [data-favorite]').click()");
 await wait("document.querySelectorAll('#favorite-recipes article').length===0");
 await navigate('app/my-recipes.html');
 assert.equal(await evaluate("document.querySelectorAll('#favorite-recipes article').length"),0);
 checks.push('legacy and canonical saved favorites deduplicate; one click removes both across reload');
 await navigate('recipe.html?id=recipe-207');
 assert.match(await evaluate("document.querySelector('h1').textContent"),/見つかりません/);
 checks.push('unmapped removed recipe207 invalid');
 await navigate('recommend.html?q=はんぺん&goal=');
 await evaluate("document.querySelector('[data-view=recipes]').click()");
 await wait("document.querySelector('#result-count').textContent==='2件'");
 assert.equal(await evaluate("document.querySelectorAll('#results .recipe-card').length"),2);
 await evaluate("document.querySelector('#minProtein').value='999';document.querySelector('#search-form').requestSubmit()");
 await wait("document.querySelector('#result-count').textContent==='0件'");
 await evaluate("document.querySelector('#minProtein').value='';document.querySelector('#search-form').requestSubmit()");
 await wait("document.querySelector('#result-count').textContent==='2件'");
 await evaluate("document.querySelector('input[name=excludedCategories][value=魚介類]').click()");
 await wait("document.querySelector('#result-count').textContent==='0件'");
 await evaluate("document.querySelector('input[name=excludedCategories][value=魚介類]').click()");
 await wait("document.querySelector('#result-count').textContent==='2件'");
 await evaluate("document.querySelector('#q').value='存在しない練り物レシピ';document.querySelector('#search-form').requestSubmit()");
 await wait("document.querySelector('#result-count').textContent==='0件'");
 checks.push('recipe-only はんぺん search2; protein999 filter0; excluded魚介類0; nonexistent0');
 await navigate('recipe.html?id=fishcake-b1');
 const detailText=await evaluate("document.querySelector('#main').textContent");
 assert.ok(detailText.includes('わさび（食物繊維）'));
 assert.ok(detailText.includes('未測定のため合計に含めていない成分'));
 assert.ok(detailText.includes('食塩相当量：約'));
 assert.ok(detailText.includes('算出可能な材料分'));
 checks.push('fishcake-b1 missing wasabi fiber and partial salt visible');
 assert.deepEqual(exceptions,[]);assert.deepEqual(failures.filter(f=>!f.url.endsWith('/favicon.ico')),[]);
 const result={passed:true,checks,uncaughtExceptions:exceptions.length,httpErrors:failures.filter(f=>!f.url.endsWith('/favicon.ico'))};
 await writeFile(path.join(qa,'recipe-aliases-browser-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{socket?.close();chrome.kill();await new Promise(r=>server.close(r));}
