import assert from 'node:assert/strict';
import {readFile,stat,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),hash=v=>createHash('sha256').update(v).digest('hex');
export async function runSampleCleanupTests(){
 const read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
 const fixture=await read('tools/sample-cleanup-fixture.json'),pack=await read('recipe_pack/recipes.json');
 assert.equal(fixture.removed.length,36);assert.equal(fixture.removedStandaloneSamples.length,3);assert.equal(pack.recipes.length,306);
 assert.equal(hash(await readFile(new URL('assets/data/foods.json',root))),fixture.foodMasterHash);
 assert.ok(pack.recipes.every(r=>r.image.endsWith('.webp')));
 assert.equal((await readdir(new URL('recipe_pack/images/',root))).filter(f=>f.endsWith('.svg')).length,0);
 const deleted=new Set(fixture.removed.map(r=>r.id));
 for(const r of fixture.retained)assert.equal(hash(JSON.stringify(pack.recipes.find(x=>x.id===r.id))),r.hash,'retained '+r.id);
 for(const r of fixture.removed){assert.ok(!pack.recipes.some(x=>x.id===r.id));await assert.rejects(stat(new URL('recipe_pack/'+r.image,root)));}
 for(const f of pack.foods)for(const id of [...f.recipeIds,...f.relatedRecipeIds])assert.ok(!deleted.has(id));
 for(const [a,b] of Object.entries(pack.recipeAliases||{}))assert.ok(!deleted.has(a)&&!deleted.has(b));
 await assert.rejects(stat(new URL('assets/js/pages/sample-recipes.js',root)));
 for(const file of ['assets/js/pages/extras.js','assets/js/pages/my-recipes.js'])assert.ok(!(await readFile(new URL(file,root),'utf8')).includes('sample-recipes.js'));
 return {removedCatalogSamples:36,removedStandaloneSamples:3,total:306,remainingNonPhotoSamples:0,masterUnchanged:true};
}
if(process.argv[1]?.endsWith('test-sample-cleanup.mjs'))console.log(await runSampleCleanupTests());
