import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';

const qa=path.resolve('.qa'); await mkdir(qa,{recursive:true});
const pack=JSON.parse(await readFile('recipe_pack/recipes.json','utf8'));
const master=JSON.parse(await readFile('assets/data/foods.json','utf8'));
const recipes=pack.recipes.filter(r=>/^(grain|seaweed|fishcake|nuts)-/.test(r.id));
assert.equal(recipes.length,68,'All 68 new recipes must be registered');
assert.equal(new Set(recipes.map(r=>r.id)).size,68);
const server=await serve(path.resolve('.'),4181,'/food-concierge');
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
 '--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
 '--remote-debugging-port=9341','--user-data-dir='+path.join(qa,'latest-chrome-profile'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let target; for(let i=0;i<70;i++){try{target=(await(await fetch('http://127.0.0.1:9341/json/list',{signal:AbortSignal.timeout(500)})).json()).find(t=>t.type==='page');if(target)break;}catch{}await delay(100);}
 assert.ok(target,'Chrome started'); socket=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((r,j)=>{socket.addEventListener('open',r,{once:true});socket.addEventListener('error',j,{once:true});});
 let serial=0;const pending=new Map(),exceptions=[],failures=[];
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failures.push({url:m.params.response.url,status:m.params.response.status});});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},12000);pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r);},reject:e=>{clearTimeout(timer);reject(e);}});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const wait=async expression=>{for(let i=0;i<180;i++){if(await evaluate(expression))return;await delay(50);}throw Error('Timeout '+expression);};
 const navigate=async file=>{const url=new URL(file,'http://127.0.0.1:4181/food-concierge/');await send('Page.navigate',{url:url.href});if(url.pathname.endsWith('/recommend.html'))url.pathname=url.pathname.replace('/recommend.html','/foods.html');await wait('location.href==='+JSON.stringify(url.href)+" && document.readyState==='complete' && !!document.querySelector('#main h1') && !document.querySelector('.loading')");};
 const screenshot=async file=>{const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(path.join(qa,file),Buffer.from(shot.data,'base64'));};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');const checks=[];
 for(const [label,width,height] of [['pc',1440,1000],['tablet',768,1024],['sp',390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='sp'});
  for(const recipe of recipes){
   await navigate('recipe.html?id='+recipe.id);
   await wait("document.querySelector('.recipe-figure img')?.naturalWidth>0");
   assert.equal(await evaluate("document.querySelector('h1').textContent"),recipe.title,recipe.id);
   assert.equal(await evaluate("document.querySelector('.recipe-figure img').getAttribute('src').endsWith('/'+"+JSON.stringify(recipe.image)+")"),true,recipe.id+' image');
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,recipe.id+' overflow');
   assert.equal(await evaluate("document.querySelector('a[target=_blank]')?.href"),new URL(recipe.reference.url).href,recipe.id+' source');
   assert.equal(await evaluate("document.querySelector('a[target=_blank]')?.rel"),'noopener noreferrer');
   const text=await evaluate("document.querySelector('#main').textContent");
   for(const expected of ['AI生成の完成イメージ','食物繊維',recipe.reference.url])assert.ok(text.includes(expected),recipe.id+' '+expected);
   assert.match(text,/栄養価(?:・|と)食費は目安/,recipe.id+' estimate notice');
   assert.ok(!text.includes('NaN'),recipe.id+' numeric nutrients');
   if(/^(grain-a1|seaweed-a1|fishcake-a1|nuts-a1)$/.test(recipe.id))await screenshot('latest-detail-'+recipe.id+'-'+label+'.png');
  }
  const entries=pack.foods.filter(f=>f.recipeIds?.some(id=>/^(grain|seaweed|nuts)-/.test(id)));
  for(const entry of entries){
   const food=master.find(f=>f.name===entry.name);assert.ok(food,entry.name+' registered master');
   await navigate('food-detail.html?id='+food.id);
   await wait("document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type .recipe-card').length>0");
   const ids=await evaluate("[...document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type a')].map(a=>new URL(a.href).searchParams.get('id'))");
   assert.deepEqual(ids,entry.recipeIds,entry.name+' food links');
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,entry.name+' overflow');
  }
  for(const query of ['はんぺん','かまぼこ','さつま揚げ','カニカマ','アーモンド']){
   await navigate('recommend.html?q='+encodeURIComponent(query)+'&goal=');
   await evaluate("document.querySelector('[data-view=recipes]').click()");
   await wait("document.querySelectorAll('#results .recipe-card').length>0");
   const links=await evaluate("[...document.querySelectorAll('#results a')].map(a=>a.href)");
   assert.ok(links.some(h=>/id=(fishcake|nuts)-/.test(h)),query+' recipe search');
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,query+' search overflow');
  }
  checks.push({viewport:label,details:recipes.length,foodEntries:entries.length,searches:5});console.log(label+': '+recipes.length+' recipe pages verified');
 }
 await send('Emulation.setDeviceMetricsOverride',{width:1400,height:1200,deviceScaleFactor:1,mobile:false});
 for(let page=0;page<Math.ceil(recipes.length/16);page++){
  const html='<main style="font-family:sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:12px;background:white">'+recipes.slice(page*16,page*16+16).map(r=>'<div><img width="300" height="300" style="object-fit:cover" src="recipe_pack/'+r.image+'"><p style="margin:4px;font-size:16px">'+r.id+' '+r.title+'</p></div>').join('')+'</main>';
  await evaluate('document.body.innerHTML='+JSON.stringify(html));await wait('[...document.images].every(i=>i.complete&&i.naturalWidth>0)');await screenshot('latest-contact-'+(page+1)+'.png');
 }
 assert.deepEqual(exceptions,[]);assert.deepEqual(failures.filter(f=>!f.url.endsWith('/favicon.ico')),[]);
 const result={recipeCount:recipes.length,catalogCount:pack.recipes.length,checks,viewports:['1440x1000','768x1024','390x844'],uncaughtExceptions:exceptions.length,httpErrors:failures.filter(f=>!f.url.endsWith('/favicon.ico')),hosting:'/food-concierge/'};
 await writeFile(path.join(qa,'latest-browser-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{socket?.close();chrome.kill();await new Promise(r=>server.close(r));}
