const DB='food-concierge-personal-recipes';
function open(){return new Promise((resolve,reject)=>{
 if(!globalThis.indexedDB){reject(Error('このブラウザではIndexedDBを利用できません。'));return}
 const req=indexedDB.open(DB,1);
 req.onupgradeneeded=()=>req.result.createObjectStore('entries',{keyPath:'id'});
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('別のタブを閉じてから再試行してください。'));
})}
export async function entries(){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('entries');const r=tx.objectStore('entries').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.oncomplete=()=>db.close();tx.onabort=()=>{db.close();reject(tx.error)}})}
export async function writeEntries(items,remove=[]){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('entries','readwrite');const store=tx.objectStore('entries');for(const id of remove)store.delete(id);for(const item of items)store.put(item);tx.oncomplete=()=>{db.close();resolve()};tx.onabort=tx.onerror=()=>{db.close();reject(Error('保存できませんでした。ブラウザの空き容量と保存設定を確認してください。'))}})}
