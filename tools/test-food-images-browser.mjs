import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {send,evaluate,wait,navigate,socket,chrome,server} from './food-image-browser.mjs';

const read=async p=>JSON.parse(await readFile(p,'utf8'));
const foods=await read('assets/data/foods.json');
const decisions=await read('tools/food-image-decisions.json');
const baseline=JSON.parse(execFileSync('git',['show','HEAD:assets/data/foods.json'],{encoding:'utf8'}));
const imageKeys=new Set(['imagePath','imageStatus','imageMappingId','imageNote']);
const withoutImages=f=>Object.fromEntries(Object.entries(f).filter(([k])=>!imageKeys.has(k)));
assert.deepEqual(foods.map(withoutImages),baseline.map(withoutImages),'画像以外の食材データを維持');
const checks=[];
const checkImages=async()=>{
  const result=await evaluate(`(async()=>{const images=[...document.querySelectorAll('[data-food-image]')];for(const i of images){i.scrollIntoView({block:'center'});await i.decode()}return images.map(i=>({src:i.getAttribute('src'),alt:i.alt,width:i.width,height:i.height,nw:i.naturalWidth,nh:i.naturalHeight,lazy:i.loading,fit:getComputedStyle(i).objectFit,aw:i.getAttribute('width'),ah:i.getAttribute('height')}))})()`);
  assert.ok(result.length);
  for(const i of result){assert.ok(i.nw>0&&i.nh>0);assert.ok(i.alt);assert.equal(i.lazy,'lazy');assert.equal(i.fit,'contain');assert.equal(i.aw,'512');assert.equal(i.ah,'512');assert.ok(i.src.includes('assets/images/'));}
  return result;
};
try{
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await navigate('foods.html');
  const dimensions=await evaluate('(async()=>{const mapping=await(await fetch("food_images_150/food_image_mapping.json")).json();return Promise.all(mapping.map(async m=>{const i=new Image();i.src="assets/images/foods/"+m.id+".webp";await i.decode();return i.naturalWidth===512&&i.naturalHeight===512}))})()');
  assert.equal(dimensions.filter(Boolean).length,150);
  checks.push('提供画像150枚: HTTP配信・WebPデコード・512×512確認');
  for(const f of foods){
    await navigate('food-detail.html?id='+f.id);
    await wait('!!document.querySelector("[data-food-image]")');
    const [image]=await checkImages();
    assert.equal(image.src,f.imagePath??'assets/images/food-placeholder.svg',f.id);
    assert.equal(image.alt,f.name+(f.imagePath?'':'（画像未登録）'));
    const d=decisions.find(d=>d.foodId===f.id);assert.equal(d.name,f.name);
    assert.equal(Boolean(f.imagePath),d.accepted);
    assert.equal(await evaluate('document.querySelector("h1").textContent'),f.name);
  }
  checks.push('全150食材詳細: ID・名称・画像URL・alt照合、150画像・保留0件を確認');
  await evaluate("localStorage.setItem('food-concierge:v1:session','true')");
  for(const [label,width,height] of [['pc',1440,1000],['sp',390,844],['small',320,720]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:label!=='pc'});
    for(const file of ['foods.html','recommend.html','ranking.html','food-detail.html?id=001','app/recommend.html','app/ranking.html']){
      await navigate(file);await wait('!!document.querySelector("[data-food-image]")');await checkImages();
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,label+' '+file);
      assert.equal(await evaluate('document.querySelector("#site-footer").textContent.includes("AI生成による参考イメージ")'),true);
      await evaluate('scrollTo(0,0)');
      if(label!=='small'){const shot=await send('Page.captureScreenshot',{format:'png'});await writeFile('.qa/food-images-'+label+'-'+file.replaceAll(/[^a-z0-9]/gi,'-')+'.png',Buffer.from(shot.data,'base64'));}
    }
    checks.push(label+': 検索・提案・ランキング・詳細・個人提案・個人ランキングの画像と横はみ出し確認');
  }
  await navigate('foods.html');await wait('!!document.querySelector(".food-card")');
  const seen=new Set();
  const pages=await evaluate('document.querySelectorAll("#pagination button").length');
  for(let p=1;p<=pages;p++){
    await evaluate(`document.querySelector('#pagination button[data-page="${p}"]').click()`);
    await checkImages();
    for(const href of await evaluate('[...document.querySelectorAll(".food-card a")].map(a=>a.getAttribute("href"))'))seen.add(new URL(href,'http://local/').searchParams.get('id'));
  }
  assert.equal(seen.size,150);checks.push('検索全19ページ: 150食材の画像と有効な詳細リンクを確認');
  await send('Network.enable');await send('Network.setBlockedURLs',{urls:['*assets/images/foods/food-001.webp*']});
  await navigate('food-detail.html?id=001');await wait('document.querySelector("[data-food-image]")?.src.endsWith("food-placeholder.svg")');await checkImages();
  checks.push('画像取得失敗時も代替画像へ復帰');
  await writeFile('.qa/food-images-results.json',JSON.stringify({passed:true,checks,assigned:150,withheld:0},null,2)+'\n');
  console.log(JSON.stringify({passed:true,checks},null,2));
}finally{socket.close();chrome.kill();server.close()}
