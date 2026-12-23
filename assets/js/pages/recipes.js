import {recipeMetadata} from '../recipe-metadata.js';
import {mountServings,scaleAmount} from './servings.js';
import {format,formatNutrient} from '../food-service.js';
import {favoriteButton} from './my-recipes.js';
import {getRecipePack, matchFood, recipeImageURL, selectRecipeVersion} from '../recipe-service.js';
import {calculateMeatRecipe} from '../meat-recipe-calculation.js';
import {calculateVegetableRecipe} from '../vegetable-recipe-calculation.js';
import {calculateSeafoodRecipe} from '../seafood-recipe-calculation.js';
import {calculateSoyMushroomRecipe} from '../soy-mushroom-recipe-calculation.js';
import {calculateEggDairyRecipe} from '../eggdairy-recipe-calculation.js';
import {calculateStapleRecipe} from '../staple-recipe-calculation.js';
import {calculateNutsRecipe} from '../nuts-recipe-calculation.js';
import {calculateFruitSeasoningRecipe} from '../fruit-seasoning-recipe-calculation.js';

const notice = 'レシピは実調理未検証です。分量・調理時間は目安です。画像は完成イメージで、実際の材料や盛り付けと異なる場合があります。栄養価の表示がない既存レシピは未算出です。';
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function anchor(path, text, cls) {
  const node = el('a', text, cls); node.href = path; return node;
}
function image(recipe) {
  const figure = el('figure', null, 'recipe-figure');
  const img = el('img');
  img.width = 640; img.height = 420; img.loading = 'lazy';
  img.alt = recipe.imageAlt || recipe.title + 'の完成イメージ（イラスト）';
  const caption = el('figcaption', recipe.imageCredit || '完成イメージ（イラスト）', 'small muted');
  const fallback = () => { img.hidden = true; caption.textContent = '画像を表示できません。盛り付けイメージは準備中です。'; figure.classList.add('recipe-image-missing'); };
  img.addEventListener('error', fallback, {once: true});
  const src = recipeImageURL(recipe);
  if (src) img.src = src; else fallback();
  figure.append(img, caption); return figure;
}
const metadata = recipeMetadata;
function card(recipe, food, canonicalId=recipe.id) {
  const article = el('article', null, 'card recipe-card');
  const title = el('h3');
  title.append(anchor('recipe.html?id=' + encodeURIComponent(canonicalId) + '&food=' + encodeURIComponent(food.id), recipe.title));
  article.append(image(recipe), title, favoriteButton('pack:'+canonicalId), el('p', metadata(recipe), 'small muted'));
  return article;
}
function errorPanel(host, retry) {
  const panel = el('div', null, 'alert error'); panel.setAttribute('role', 'alert');
  panel.append(el('p', 'レシピデータを取得できませんでした。通信状態を確認して再度お試しください。'));
  const button = el('button', '再試行', 'btn secondary'); button.type = 'button';
  button.onclick = () => { panel.remove(); retry(); }; panel.append(button); host.append(panel);
}
export async function mountFoodRecipes(main, foods) {
  const food = foods.find(f => f.id === new URLSearchParams(location.search).get('id'));
  if (!food) return;
  const section = el('section', null, 'section'); section.id = 'food-recipes';
  section.append(el('h2', 'この食材で作れるレシピ'));
  const overview = main.querySelector('.split');
  if (overview) overview.after(section); else main.append(section);
  const load = async () => {
    const status = el('p', 'レシピを読み込み中…'); status.setAttribute('role', 'status'); section.append(status);
    try {
      const pack = await getRecipePack();
      const entry = pack.foods.find(p => matchFood(p.name, foods)?.id === food.id);
      if (!entry) { section.append(el('p', 'この食材のレシピはまだ登録されていません。')); return; }
      for (const [ids, title] of [[entry.recipeIds, null], [entry.relatedRecipeIds, '関連レシピ']]) {
        const recipes = (ids ?? []).map(id => pack.recipes.find(r => r.id === id)).filter(Boolean);
        if (!recipes.length) continue;
        if (title) section.append(el('h3', title));
        const grid = el('div', null, 'grid two recipe-grid');
        grid.append(...recipes.map(r => card(selectRecipeVersion(pack,r,food.name), food, r.id))); section.append(grid);
      }
      section.append(el('p', notice, 'small muted'));
    } catch { errorPanel(section, load); } finally { status.remove(); }
  };
  await load();
}
export async function mountRecipe(main, foods, initialServings) {
  main.replaceChildren();
  const back = anchor('foods.html', '食材一覧へ戻る', 'btn secondary'); main.append(back);
  try {
    const pack = await getRecipePack();
    const params = new URLSearchParams(location.search);
    const canonicalId=pack.recipeAliases?.[params.get('id')]||params.get('id');
    let recipe = pack.recipes.find(r => r.id === canonicalId);
    if (!recipe) { main.append(el('h1', 'レシピが見つかりません'), el('p', 'レシピIDが無効か、登録されていません。')); return; }
    const origin = foods.find(f => f.id === params.get('food'));
    const originPack = origin && pack.foods.find(p => matchFood(p.name, foods)?.id === origin.id);
    const canonicalRecipe=recipe;
    recipe=selectRecipeVersion(pack,recipe,origin?.name,params.get('id'));
    recipe = calculateMeatRecipe(recipe, foods, params.get('variant') || origin?.name || recipe.primaryFood);
    recipe = calculateVegetableRecipe(recipe, foods);
    recipe = calculateSeafoodRecipe(recipe, foods);
    recipe = calculateSoyMushroomRecipe(recipe, foods);
    recipe = calculateEggDairyRecipe(recipe, foods);
    recipe = calculateStapleRecipe(recipe, foods);
    recipe = calculateNutsRecipe(recipe, foods);
    recipe = calculateFruitSeasoningRecipe(recipe, foods);
    let selectedServings = initialServings ?? recipe.servings;
    const primary = matchFood(recipe.primaryFood, foods);
    const returnFood = originPack && [...originPack.recipeIds, ...(originPack.relatedRecipeIds ?? [])].includes(canonicalId) ? origin : primary;
    if (returnFood) { back.href = 'food-detail.html?id=' + encodeURIComponent(returnFood.id) + '#food-recipes'; back.textContent = returnFood.name + 'の食材詳細へ戻る'; }
    document.title = recipe.title + ' | 食材コンシェルジュ';
    main.append(favoriteButton('pack:'+canonicalId), el('h1', recipe.title), el('p', metadata(recipe), 'tag'));
    if(pack.recipeVariants?.[canonicalId]?.length){
      const choices=el('nav',null,'actions');choices.setAttribute('aria-label','同じ料理の調理例');
      for(const version of [canonicalRecipe,...pack.recipeVariants[canonicalId]])choices.append(anchor('recipe.html?id='+encodeURIComponent(version.id),version.primaryFood+'を主材料にした調理例','btn secondary'));
      main.append(choices);
    }
    if (recipe.description) main.append(el('p', recipe.description.replace(/鶏もも肉（皮(?:あり|なし)）/g, recipe.primaryFood)));
    if (recipe.primaryFoodNames?.length > 1) {
      const label = el('label', '使用する主材料（栄養・食費を再計算） ');
      const select = el('select'); select.id = 'recipe-primary-food';
      for (const name of recipe.primaryFoodNames) { const option = el('option',name); option.value=name; option.selected=name===recipe.primaryFood; select.append(option); }
      select.onchange = () => { const next = new URL(location.href); next.searchParams.set('variant',select.value); history.replaceState(null,'',next); mountRecipe(main,foods,selectedServings); };
      label.append(select); main.append(label);
    }
    const intro = el('div', null, 'split section');
    const ingredients = el('section', null, 'card recipe-ingredients'); ingredients.append(el('h2', '材料・分量'));
    const list = el('dl', null, 'data-list');
    for (const item of recipe.ingredients) {
      const term = el('dt'); const matched = foods.find(f=>f.id===item.foodId) || matchFood(item.name, foods);
      term.append(matched ? anchor('food-detail.html?id=' + encodeURIComponent(matched.id), item.name) : document.createTextNode(item.name));
      list.append(term, el('dd', item.amount));
    }
    ingredients.append(list);
    const amounts = list.querySelectorAll('dd');
    mountServings(ingredients,recipe.servings,recipe.costPerServingYen,(ratio,count) => {
      selectedServings = count;
      main.querySelector('h1 + .tag').textContent = metadata({...recipe,servings:count});
      return recipe.ingredients.map((item,index) => {
        const amount = scaleAmount(item.amount,ratio);
        amounts[index].textContent = amount;
        return {name:item.name,amount};
      });
    },selectedServings);
    intro.append(image(recipe), ingredients); main.append(intro);
    if (recipe.nutrition) {
      const summary = el('section', null, 'card section'); summary.append(el('h2', '費用・栄養（1人分・推定概算）'));
      const n = recipe.nutrition;
      summary.append(el('p', '費用：約' + format(recipe.costPerServingYen) + '円 · エネルギー：約' + formatNutrient(n.kcal) + 'kcal'), el('p', 'たんぱく質 ' + formatNutrient(n.proteinG) + 'g · 脂質 ' + formatNutrient(n.fatG) + 'g · 炭水化物 ' + formatNutrient(n.carbohydrateG) + 'g' + (n.fiberG == null ? '' : ' · 食物繊維 ' + formatNutrient(n.fiberG) + 'g')));
      if (recipe.calculationMethod) summary.append(el('p',recipe.calculationMethod,'small muted'));
      if (n.saltG != null) summary.append(el('p','食塩相当量：約'+formatNutrient(n.saltG)+'g'+(recipe.missingSalt?.length?'（算出可能な材料分）':'')));
      if (recipe.missingSalt?.length) summary.append(el('p','食塩相当量を合計に含めていない材料：'+recipe.missingSalt.join('、')+'。製品によって値が異なるため、商品表示も確認してください。','small muted'));
      if (recipe.missingNutrients?.length) summary.append(el('p','未測定のため合計に含めていない成分：'+recipe.missingNutrients.join('、')+'。表示値は算出可能な材料分の概算です。','small muted'));
      main.append(summary);
    }
    if (recipe.reference) {
      const reference = el('section', null, 'card section'); reference.append(el('h2', 'タグ・参考元'));
      const link = anchor(recipe.reference.url, recipe.reference.name + '（アレンジの参考元・外部サイト）');
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      reference.append(el('p', recipe.tags.join(' · ')), link);
      const sourceURL = el('p', recipe.reference.url, 'small muted');
      sourceURL.style.overflowWrap = 'anywhere'; reference.append(sourceURL);
      main.append(reference);
    }
    const steps = el('section', null, 'card section'); steps.append(el('h2', '作り方'));
    const ordered = el('ol', null, 'recipe-steps'); ordered.append(...recipe.steps.map(s => el('li', s))); steps.append(ordered); main.append(steps);
    const notes = el('section', null, 'card section'); notes.append(el('h2', '注意点'));
    const bullets = el('ul'); bullets.append(...recipe.notes.map(n => el('li', n))); notes.append(bullets, el('p', notice, 'small muted')); main.append(notes);
    main.append(anchor(back.getAttribute('href'), back.textContent, 'btn secondary'));
  } catch { main.append(el('h1', 'レシピを表示できませんでした')); errorPanel(main, () => mountRecipe(main, foods)); }
}
