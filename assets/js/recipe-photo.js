export async function decodePhoto(file){
 if(!(file instanceof Blob)||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('画像はJPEG・PNG・WebPを選択してください。');
 if(file.size>10_000_000)throw Error('写真は10MB以下にしてください。');
 let bitmap;try{bitmap=await createImageBitmap(file)}catch{throw Error('画像を読み取れません。別の画像を選択してください。')}
 if(bitmap.width*bitmap.height>40_000_000){bitmap.close();throw Error('画像の画素数が大きすぎます。縮小してから選択してください。')}
 return bitmap;
}
export async function cropPhoto(bitmap,x=50,y=50,quality=.85){
 const side=Math.min(bitmap.width,bitmap.height),sx=(bitmap.width-side)*x/100,sy=(bitmap.height-side)*y/100;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;canvas.getContext('2d').drawImage(bitmap,sx,sy,side,side,0,0,512,512);
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('写真を変換できませんでした。')),'image/webp',quality));
}
export async function imageHash(blob){const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('')}
export const blobData=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('画像を書き出せません。'));r.readAsDataURL(blob)});
