import {spawn} from 'node:child_process';import {serve} from './serve.mjs';import path from 'node:path';import {mkdir} from 'node:fs/promises';
await mkdir('.qa',{recursive:true});
export const server=await serve(path.resolve('.'),4177,'/food-concierge');
export const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-sandbox','--remote-debugging-port=9337','--user-data-dir='+path.resolve('.qa/image-chrome-profile2'),'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let target;for(let i=0;i<50;i++){try{target=(await(await fetch('http://127.0.0.1:9337/json/list')).json()).find(t=>t.type==='page');if(target)break}catch{}await delay(100)}
export const socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise(r=>socket.addEventListener('open',r,{once:true}));let id=0;const pending=new Map();socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}});
export const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}))});
export const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
export const wait=async expression=>{for(let i=0;i<200;i++){if(await evaluate(expression))return;await delay(50)}throw Error('timeout '+expression)};
export const navigate=async file=>{await send('Page.navigate',{url:'http://127.0.0.1:4177/food-concierge/'+file});await wait("document.readyState==='complete'")};await send('Page.enable');await send('Runtime.enable');
