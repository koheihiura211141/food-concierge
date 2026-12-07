import {currentRecipeCount,latestRemoved} from './current-recipe-migrations.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyReferencePrices,withPrices} from '../assets/js/food-service.js';
import {calculateEggDairyRecipe} from '../assets/js/eggdairy-recipe-calculation.js';
import {selectRecipeVersion,recipeImageURL} from '../assets/js/recipe-service.js';
const root=new URL('../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
const hash=v=>createHash('sha256').update(v).digest('hex');
export async function runEggDairyTests(){
 const p=await read('recipe_pack/recipes.json'),f=await read('tools/eggdairy-migration-fixture.json');
 const masterText=await readFile(new URL('assets/data/foods.json',root)),master=JSON.parse(masterText);
 assert.equal(hash(masterText),f.foodMasterHash);assert.equal(master.length,150);assert.equal(p.foods.length,150);assert.equal(p.recipes.length,currentRecipeCount);
 assert.equal(f.removed.length,20);assert.equal(f.retained.length,281);
 for(const old of f.retained.filter(r=>!latestRemoved.some(old=>old.id===r.id)))assert.equal(hash(JSON.stringify(p.recipes.find(r=>r.id===old.id))),old.hash,'内容・写真を保持: '+old.id);
 for(const old of f.removed){assert.ok(!JSON.stringify(p).includes('"'+old.id+'"'));await assert.rejects(stat(new URL('recipe_pack/images/'+old.id+'.svg',root)));}
 const versions=Object.values(p.recipeVariants||{}).flat();
 const incoming=[...p.recipes,...versions].filter(r=>r.id.startsWith('eggdairy-'));
 assert.equal(incoming.length,20);assert.equal(p.recipes.filter(r=>r.id.startsWith('eggdairy-')).length,19);assert.equal(versions.length,1);
 assert.equal(p.recipeAliases['eggdairy-a2'],'veg-d1');
 const canonical=p.recipes.find(r=>r.id==='veg-d1');
 assert.equal(canonical.image,'images/veg-d1.webp');
 assert.equal(selectRecipeVersion(p,canonical,'鶏卵（全卵）').id,'eggdairy-a2');
 assert.equal(selectRecipeVersion(p,canonical,'トマト').id,'veg-d1');
 assert.equal(selectRecipeVersion(p,canonical,null,'eggdairy-a2').id,'eggdairy-a2');
 const foods=withPrices(applyReferencePrices(master,(await read('assets/data/prices.json')).entries)),hashes=new Set();
 for(const r of incoming){
  const expected=f.added.find(e=>e.id===r.id);assert.equal(r.title,expected.title);assert.ok(recipeImageURL(r));
  const image=await readFile(new URL('recipe_pack/'+r.image,root));assert.equal(hash(image),expected.imageHash);hashes.add(hash(image));
  assert.equal(image.toString('ascii',8,12),'WEBP');assert.equal(r.image,'images/'+r.id+'.webp');
  const result=calculateEggDairyRecipe(r,foods);assert.deepEqual(result.nutrition,r.nutrition);assert.equal(result.costPerServingYen,r.costPerServingYen);
  assert.match(r.calculationMethod,/目安/);assert.match(r.imageCredit,/AI生成/);assert.equal(new URL(r.reference.url).protocol,'https:');
  const linkId=p.recipeAliases[r.id]||r.id;
  for(const i of r.ingredients){const food=master.find(food=>food.name===i.name);assert.equal(i.foodId,food?.id??null);assert.ok(i.grams>0);if(food){const entry=p.foods.find(e=>e.name===i.name);assert.ok([...entry.recipeIds,...entry.relatedRecipeIds].includes(linkId));}}
  const primary=foods.find(food=>food.name===r.primaryFood),grams=r.ingredients.filter(i=>i.foodId===primary.id).reduce((n,i)=>n+i.grams,0);
  const cost=calculateEggDairyRecipe(r,foods.map(food=>food.id===primary.id?{...food,price:food.price+100}:food)).costPerServingYen;
  assert.ok(Math.abs(cost-r.costPerServingYen-grams/r.servings)<0.11);
 }
 assert.equal(hashes.size,20);
 const yolk=incoming.find(r=>r.id==='eggdairy-c1');assert.equal(yolk.ingredients.find(i=>i.name==='卵黄').grams,54);assert.match(yolk.ingredients[0].amount,/3個/);assert.ok(yolk.notes.some(n=>n.includes('生食期限')&&n.includes('冷蔵')&&n.includes('早め')));
 for(const id of ['eggdairy-f1','eggdairy-g1','eggdairy-g2'])assert.ok(incoming.find(r=>r.id===id).notes.some(n=>n.includes('調理時間に含みません')));
 const dip=incoming.find(r=>r.id==='eggdairy-g2');assert.match(dip.ingredients[0].amount,/水切り前/);assert.ok(dip.notes.some(n=>n.includes('ホエイ')));
 for(let n=45;n<=54;n++){const entry=p.foods.find(e=>e.id==='food-'+String(n).padStart(3,'0'));assert.equal(entry.recipeIds.length,2);for(const id of entry.recipeIds){const base=p.recipes.find(r=>r.id===id);assert.ok(base);assert.equal(selectRecipeVersion(p,base,entry.name).primaryFoodId,entry.id);}}
 for(const entry of p.foods)for(const key of ['recipeIds','relatedRecipeIds']){assert.equal(new Set(entry[key]).size,entry[key].length);for(const id of entry[key])assert.ok(p.recipes.some(r=>r.id===id));}
 for(const [alias,id] of Object.entries(p.recipeAliases)){assert.ok(!p.recipes.some(r=>r.id===alias));assert.ok(p.recipes.some(r=>r.id===id));if(alias.startsWith('eggdairy-'))assert.ok(versions.some(r=>r.id===alias));}
 assert.equal(new Set(p.recipes.map(r=>r.title)).size,currentRecipeCount);assert.equal(new Set([...p.recipes,...versions].map(r=>r.id)).size,currentRecipeCount+1);
 const result={removed:20,added:19,merged:1,sourceRecipes:20,retainedUnchanged:281,total:currentRecipeCount,foods:150,imageHashesMatched:20,masterUnchanged:true,duplicateCanonicalRecipes:0,brokenReferences:0,ambiguous:[],mappingCorrections:f.mappings.length};
 await writeFile(new URL('.qa/eggdairy-data-results.json',root),JSON.stringify(result,null,2));return result;
}
if(process.argv[1]?.endsWith('test-eggdairy-recipes.mjs'))console.log(await runEggDairyTests());
