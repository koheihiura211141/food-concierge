import {parseRecipes,limits,safeSource} from './ai-recipe.js';
import {blobData,decodePhoto} from './recipe-photo.js';
import {nutrients} from './food-service.js';
const string=(v,max=10000)=>{if(typeof v!=='string'||v.length>max)throw Error('バックアップの文字列を確認してください。');return v};
const number=v=>{if(v===null||v===undefined)return null;if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>10000000)throw Error('バックアップの数値を確認してください。');return v};
export async function serializeBackup(records,legacy=[],images=true){
 const out=[];
 for(const r of records){
  const record={...r};delete record.image;
  if(images&&r.image)record.imageData=await blobData(r.image);
  if(r.states)record.states=await Promise.all(r.states.map(async s=>{const state={...s};delete state.image;if(images&&s.image)state.imageData=await blobData(s.image);return state}));
  out.push(record);
 }
 return {format:'food-concierge-backup',version:1,exportedAt:new Date().toISOString(),entries:out,legacyRecipes:legacy.map(r=>images?r:{...r,photo:''})};
}
async function restoreImage(data){
 if(!data)return null;if(typeof data!=='string'||data.length>14_000_000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data))throw Error('バックアップの画像形式が不正です。');
 const encoded=data.slice(data.indexOf(',')+1),binary=atob(encoded),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0)),blob=new Blob([bytes],{type:data.slice(5,data.indexOf(';'))});
 const bitmap=await decodePhoto(blob);bitmap.close();return blob;
}
function restoreRecipe(value,foods,draft=false){
 let source=value;if(draft&&Array.isArray(value?.ingredients))source={...value,ingredients:value.ingredients.map(i=>({...i,name:i.name||'（未入力）'}))};
 const recipe=parseRecipes(JSON.stringify(source),foods,{trusted:true})[0];
 if(draft)recipe.ingredients.forEach((i,n)=>{if(!value.ingredients[n].name)i.name=''});
 return recipe;
}
export async function validateBackup(raw,foods){
 if(new TextEncoder().encode(raw).length>limits.backupBytes)throw Error('バックアップは50MB以下にしてください。');
 const data=JSON.parse(raw);if(data.format!=='food-concierge-backup'||data.version!==1||!Array.isArray(data.entries)||data.entries.length>1000)throw Error('対応するバックアップではありません。');
 const restored=[],ids=new Set();
 for(const item of data.entries){
  const id=string(item.id,100);if(!id||!/^[\w-]+$/.test(id)||ids.has(id))throw Error('バックアップ内のIDが不正または重複しています。');ids.add(id);
  const base={id,kind:item.kind,createdAt:typeof item.createdAt==='string'&&Number.isFinite(Date.parse(item.createdAt))?item.createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(item.kind==='recipe')restored.push({...base,schemaVersion:1,recipe:restoreRecipe(item.recipe,foods),image:await restoreImage(item.imageData),imageHash:typeof item.imageHash==='string'?string(item.imageHash,64):null,favorite:item.favorite===true,...(typeof item.originalAI==='string'?{originalAI:string(item.originalAI,2_000_000)}:{})});
  else if(item.kind==='food'){
   const f=item.food;if(!f||f.id!==id)throw Error('独自食材の関連IDが不正です。');const food={id,name:string(f.name,200),notes:string(f.notes??''),unitWeights:{}};
   for(const k of [...Object.keys(nutrients),'price'])food[k]=number(f[k]);
   if(f.unitWeights)for(const [unit,weight] of Object.entries(f.unitWeights)){if(['__proto__','prototype','constructor'].includes(unit))throw Error('単位が不正です。');const n=number(weight);if(!n)throw Error('独自食材の換算重量が不正です。');food.unitWeights[string(unit,30)]=n}
   restored.push({...base,food});
  }else if(item.kind==='draft'){
   const record={...base,title:string(item.title??'下書き',200)};
   if(item.raw!==undefined)record.raw=string(item.raw,2_000_000);
   if(item.states!==undefined){if(!Array.isArray(item.states)||item.states.length>limits.recipes)throw Error('下書きの件数が不正です。');record.states=[];for(const s of item.states)record.states.push({recipe:restoreRecipe(s.recipe,foods,true),selected:s.selected!==false,id:typeof s.id==='string'?string(s.id,100):null,image:await restoreImage(s.imageData),imageHash:typeof s.imageHash==='string'?string(s.imageHash,64):null,favorite:s.favorite===true})}
   restored.push(record);
  }else throw Error('対応していない保存データ種別です。');
 }
 const customIds=new Set(restored.filter(r=>r.kind==='food').map(r=>r.id));
 for(const r of restored){const recipes=r.kind==='recipe'?[r.recipe]:r.kind==='draft'?r.states?.map(s=>s.recipe)??[]:[];for(const recipe of recipes)for(const i of recipe.ingredients)if(i.customFoodId&&!customIds.has(i.customFoodId))throw Error('関連する独自食材がバックアップにありません。')}
 const legacy=[];if(data.legacyRecipes!==undefined){if(!Array.isArray(data.legacyRecipes)||data.legacyRecipes.length>1000)throw Error('旧レシピの件数が不正です。');for(const r of data.legacyRecipes){const row={id:string(r.id,100),title:string(r.title,100),ingredients:string(r.ingredients,5000),steps:string(r.steps,10000),photo:string(r.photo,14_000_000),url:safeSource(r.url),calories:number(r.calories),price:number(r.price)};if(row.photo)await restoreImage(row.photo);legacy.push(row)}}
 return {records:restored,legacy,imageCount:restored.filter(r=>r.image).length+restored.reduce((n,r)=>n+(r.states?.filter(s=>s.image).length??0),0)+legacy.filter(r=>r.photo).length};
}
