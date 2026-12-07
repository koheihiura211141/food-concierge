import {spawn} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';
import {runEggDairyTests} from './test-eggdairy-recipes.mjs';

const qa=path.resolve('.qa');await mkdir(qa,{recursive:true});
const data=await runEggDairyTests();
const pack=JSON.parse(await readFile('recipe_pack/recipes.json','utf8'));
const master=JSON.parse(await readFile('assets/data/foods.json','utf8'));
const recipes=[...pack.recipes,...Object.values(pack.recipeVariants||{}).flat()].filter(r=>r.id.startsWith('eggdairy-'));
const server=await serve(path.resolve('.'),4180,'/food-concierge');
const chrome=spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',[
 '--headless=new','--disable-gpu','--no-sandbox','--no-first-run','--no-default-browser-check',
 '--remote-debugging-port=9340','--user-data-dir='+path.join(qa,'eggdairy-chrome-profile'),'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let socket;
try{
 let target;for(let i=0;i<70;i++){try{target=(await(await fetch('http://127.0.0.1:9340/json/list',{signal:AbortSignal.timeout(500)})).json()).find(t=>t.type==='page');if(target)break;}catch{}await delay(100);}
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
 const navigate=async file=>{const url=new URL(file,'http://127.0.0.1:4180/food-concierge/');await send('Page.navigate',{url:url.href});if(url.pathname.endsWith('/recommend.html'))url.pathname=url.pathname.replace('/recommend.html','/foods.html');await wait('location.href==='+JSON.stringify(url.href)+" && document.readyState==='complete' && !!document.querySelector('#main h1') && !document.querySelector('.loading')");};
 const screenshot=async file=>{const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});await writeFile(path.join(qa,file),Buffer.from(shot.data,'base64'));};
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 const checks=[];
 for(const [label,width,height] of [['pc',1440,1000],['tablet',768,1024],['sp',390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label==='sp'});
  for(const recipe of recipes){
   await navigate('recipe.html?id='+recipe.id);
   await wait("document.querySelector('.recipe-figure img')?.naturalWidth===512");
   assert.equal(await evaluate("document.querySelector('h1').textContent"),recipe.title);
   assert.equal(await evaluate("document.querySelector('.recipe-figure img').getAttribute('src').endsWith('/'+"+JSON.stringify(recipe.image)+")"),true);
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,recipe.id+'横幅');
   assert.equal(await evaluate("document.querySelector('a[target=_blank]')?.href"),new URL(recipe.reference.url).href);
   assert.equal(await evaluate("document.querySelector('a[target=_blank]')?.rel"),'noopener noreferrer');
   const text=await evaluate("document.querySelector('#main').textContent");
   for(const expected of ['AI生成の完成イメージ','栄養価・食費は目安','微量栄養素は未算出','食物繊維',recipe.reference.url])assert.ok(text.includes(expected),recipe.id+expected);
   if(['eggdairy-c1','eggdairy-g2','eggdairy-a2'].includes(recipe.id))await screenshot('eggdairy-detail-'+recipe.id+'-'+label+'.png');
  }
  // 10食材からそれぞれ新規2品へ遷移でき、関連レシピも実在する。
  for(const entry of pack.foods.filter(f=>Number(f.id.slice(5))>=45&&Number(f.id.slice(5))<=54)){
   const food=master.find(f=>f.name===entry.name);await navigate('food-detail.html?id='+food.id);
   await wait("document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type .recipe-card').length===2");
   const ids=await evaluate("[...document.querySelectorAll('#food-recipes > .recipe-grid:first-of-type a')].map(a=>new URL(a.href).searchParams.get('id'))");
   assert.deepEqual(ids,entry.recipeIds);
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
  }
  await navigate('food-detail.html?id=001');await wait("document.querySelector('#food-recipes a[href*=eggdairy-f1]')");
  await navigate('food-detail.html?id=010');await wait("document.querySelector('#food-recipes a[href*=eggdairy-f2]')");
  await navigate('recommend.html?q=卵黄&goal=');
  await evaluate("document.querySelector('[data-view=recipes]').click()");await wait("document.querySelector('#result-count').textContent==='2件'");
  assert.equal(await evaluate("document.querySelectorAll('#results .recipe-card').length"),2);
  assert.ok(await evaluate("!!document.querySelector('#results a[href*=eggdairy-c1]')"));
  await evaluate("document.querySelector('#q').value='存在しない卵乳';document.querySelector('#search-form').requestSubmit()");await wait("document.querySelector('#result-count').textContent==='0件'");
  await navigate('recipe.html?id=recipe-089');assert.match(await evaluate("document.querySelector('h1').textContent"),/見つかりません/);
  checks.push(label+': 卵乳20調理例の料理名・画像・栄養・参考元、10食材の主材料2品、関連レシピ、検索2件/0件、旧ID非表示、横はみ出しなし');
  console.log(label+': 20調理例と食材リンクの画面検証成功');
 }
 // 同名料理は卵の食材から新しい調理例、トマトから既存の調理例へ遷移する。
 await navigate('recipe.html?id=veg-d1&food=006');await wait("document.querySelector('.recipe-figure img')?.src.includes('eggdairy-a2.webp')");
 assert.equal(await evaluate("document.querySelector('[data-favorite]')?.dataset.favorite"),'pack:veg-d1');
 await navigate('recipe.html?id=veg-d1&food=083');await wait("document.querySelector('.recipe-figure img')?.src.includes('veg-d1.webp')");
 await navigate('recipe.html?id=eggdairy-a2');await wait("document.querySelector('.recipe-figure img')?.src.includes('eggdairy-a2.webp')");
 assert.equal(await evaluate("document.querySelectorAll('nav[aria-label=\"同じ料理の調理例\"] a').length"),2);
 checks.push('同名料理の直接ID・食材別表示・既存写真保持・お気に入りのID統一');
 // 添付画像と料理名を目視照合するための一覧。製品UIには追加しない。
 await send('Emulation.setDeviceMetricsOverride',{width:1400,height:1200,deviceScaleFactor:1,mobile:false});
 for(let page=0;page<2;page++){
  const html='<main style="font-family:sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:12px;background:white">'+recipes.slice(page*16,page*16+16).map(r=>'<div><img width="300" height="300" style="object-fit:cover" src="recipe_pack/'+r.image+'"><p style="margin:4px;font-size:16px">'+r.id+' '+r.title+'</p></div>').join('')+'</main>';
  await evaluate('document.body.innerHTML='+JSON.stringify(html));await wait('[...document.images].every(i=>i.complete&&i.naturalWidth>0)');
  await screenshot('eggdairy-contact-'+(page+1)+'.png');
 }
 assert.deepEqual(exceptions,[]);assert.deepEqual(failures.filter(f=>!f.url.endsWith('/favicon.ico')),[]);
 const result={data,checks,viewports:['1440x1000','768x1024','390x844'],uncaughtExceptions:exceptions.length,httpErrors:failures.filter(f=>!f.url.endsWith('/favicon.ico')),hosting:'/food-concierge/ サブパス'};
 await writeFile(path.join(qa,'eggdairy-browser-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{socket?.close();chrome.kill();await new Promise(r=>server.close(r));}
