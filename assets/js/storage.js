const PREFIX='food-concierge:v1:';
let failure='';let memory={};const unsaved=new Set();
const defaults={favorites:[],myRecipes:[],purchases:[],inventory:[],shopping:[],waste:[],settings:{displayName:'ゲスト',budget:30000,goal:'protein',targetProtein:60,targetCalories:2000,excluded:''},session:false,search:{}};
const clone=v=>JSON.parse(JSON.stringify(v));
const number=(v,min=0)=>typeof v==='number'&&Number.isFinite(v)&&v>=min;
const text=(v)=>typeof v==='string';
const date=v=>{if(!text(v)||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v};
function valid(k,v){
 if(k==='favorites')return Array.isArray(v)&&v.every(text);
 if(k==='myRecipes')return Array.isArray(v)&&v.every(x=>x&&text(x.id)&&text(x.title)&&text(x.ingredients)&&text(x.steps)&&text(x.photo)&&text(x.url)&&[x.calories,x.price].every(v=>v==null||number(v)));

 if(['purchases','inventory','shopping','waste'].includes(k))return Array.isArray(v)&&v.every(x=>{if(!x||!text(x.id))return false;if(k==='shopping')return text(x.text)&&typeof x.done==='boolean';if(!text(x.foodId)||!date(x.date))return false;if(k==='purchases')return number(x.price,Number.MIN_VALUE)&&number(x.weight,Number.MIN_VALUE)&&text(x.store)&&text(x.memo)&&text(x.updatedAt);if(k==='inventory')return number(x.quantity)&&['冷蔵','冷凍','常温'].includes(x.place)&&['消費期限','賞味期限'].includes(x.expiryType)&&date(x.expiry)&&text(x.memo);return number(x.quantity,Number.MIN_VALUE)&&number(x.amount)});
 if(k==='settings')return v&&typeof v==='object'&&!Array.isArray(v)&&text(v.displayName)&&number(v.budget)&&number(v.targetProtein,Number.MIN_VALUE)&&number(v.targetCalories,Number.MIN_VALUE)&&text(v.excluded)&&['saving','protein','diet','fiber','nutrition'].includes(v.goal);
 if(k==='session')return typeof v==='boolean';
 return v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(c=>c&&typeof c==='object'&&!Array.isArray(c)&&Object.entries(c).every(([key,value])=>['excludedCategories','avoidNutrients'].includes(key)?Array.isArray(value)&&value.every(text):text(value)));
}
export function read(k){if(unsaved.has(k))return clone(memory[k]);try{const raw=localStorage.getItem(PREFIX+k);if(raw===null)return clone(memory[k]??defaults[k]);const v=JSON.parse(raw);if(!valid(k,v))throw Error('invalid');return v}catch(e){failure='保存データを読み込めません。初期値または一時データで表示しています。設定から初期化できます。';return clone(memory[k]??defaults[k])}}
export function save(k,v){if(!valid(k,v)){failure='保存内容の形式が不正です。入力内容をご確認ください。';return false}memory[k]=clone(v);try{localStorage.setItem(PREFIX+k,JSON.stringify(v));unsaved.delete(k);return true}catch(e){unsaved.add(k);failure='ブラウザに保存できません。この画面の一時データのみ使用します。保存を許可して再度お試しください。';return false}}
export function storageError(){return failure}
export function reset(){for(const k of Object.keys(defaults)){try{localStorage.removeItem(PREFIX+k)}catch(e){failure='保存領域を初期化できません。ブラウザの設定をご確認ください。';return false}}memory={};unsaved.clear();failure='';return true}
export function uid(){return globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2)}
