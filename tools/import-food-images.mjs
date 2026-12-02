import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const [foods,selection,mapping,decisions]=await Promise.all(['assets/data/foods.json','tools/food-selection.json','food_images_150/food_image_mapping.json','tools/food-image-decisions.json'].map(read));
assert.equal(mapping.length,150);assert.equal(decisions.length,150);
for(const values of [foods,selection,mapping,decisions])assert.equal(new Set(values.map(x=>x.id??x.mappingId)).size,values.length);
await mkdir('assets/images/foods',{recursive:true});
for(const m of mapping){const d=decisions.find(x=>x.mappingId===m.id);assert.ok(d,m.id);const matches=foods.filter(f=>f.name===m.name);assert.equal(matches.length,1,m.id+' 名称の一意照合');const f=matches[0];assert.equal(f.id,d.foodId);assert.equal(f.state,d.state);assert.equal(f.name,d.name);assert.equal(m.image,'images/'+m.id+'.webp');const s=selection.find(x=>x.id===f.id);assert.equal(s.name,f.name);assert.equal(s.state,f.state);if(d.replacementPath)assert.equal(d.replacementPath,'tools/food-image-replacements/'+m.id+'.webp');await copyFile(d.replacementPath??('food_images_150/'+m.image),'assets/images/foods/'+m.id+'.webp');for(const item of [f,s]){item.imagePath=d.accepted?'assets/images/foods/'+m.id+'.webp':null;item.imageStatus=d.accepted?'registered':'placeholder';item.imageMappingId=m.id;item.imageNote=d.reason;}}
for(const [file,data] of [['assets/data/foods.json',foods],['tools/food-selection.json',selection]])await writeFile(file,JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({images:mapping.length,assigned:decisions.filter(d=>d.accepted).length,withheld:decisions.filter(d=>!d.accepted).map(d=>({foodId:d.foodId,mappingId:d.mappingId,reason:d.reason}))},null,2));
