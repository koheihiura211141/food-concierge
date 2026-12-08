import {norm} from './ai-recipe.js';
export function duplicateCandidates(recipe,items,hash){
 const names=new Set(recipe.ingredients.map(i=>norm(i.name))),steps=norm(recipe.steps.join(''));
 return items.filter(item=>{
  const r=item.recipe??item,title=norm(r.title??r.name);if(!title)return false;
  if(norm(recipe.title)===title)return true;
  const reference=r.sourceUrl??r.source?.url??r.url;if(recipe.sourceUrl&&recipe.sourceUrl===reference)return true;
  if(hash&&item.imageHash===hash)return true;
  const materials=Array.isArray(r.ingredients)?r.ingredients.map(i=>norm(typeof i==='string'?i:i.name??i.food)):[];
  const overlap=materials.filter(n=>names.has(n)).length;
  return steps.length>15&&steps===norm(Array.isArray(r.steps)?r.steps.join(''):'')||materials.length>=2&&overlap/Math.max(names.size,materials.length)>=.8||title.length>3&&norm(recipe.title).length>3&&(title.includes(norm(recipe.title))||norm(recipe.title).includes(title));
 });
}
