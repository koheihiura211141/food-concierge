// 指示書で指定された食材別の概算換算値。既存マスタは変更しない。
export const conversions={
 '149':{大さじ:18,小さじ:6},'148':{大さじ:18,小さじ:6},
 '146':{大さじ:12,小さじ:4},'147':{大さじ:12,小さじ:4},'145':{大さじ:21,小さじ:7}
};
export const conversionSource='機能仕様書の食材別概算値（2026-12-07）。食品や計量方法により差があります。';
export function fraction(value){
 let s=String(value).replace(/([0-9])([½¼¾])/g,'$1と$2').replace(/½/g,'1/2').replace(/¼/g,'1/4').replace(/¾/g,'3/4').normalize('NFKC').replace(/⁄/g,'/').replace(/\s/g,'');
 if(s.includes('と')){const parts=s.split('と');return parts.length===2?fraction(parts[0])+fraction(parts[1]):NaN}
 if(/^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/.test(s)){const [a,b]=s.split('/').map(Number);return b?a/b:NaN}
 return /^\d+(?:\.\d+)?$/.test(s)?Number(s):NaN;
}
export function parseAmount(original){
 const s=String(original??'').replace(/([0-9])([½¼¾])/g,'$1と$2').normalize('NFKC').replace(/⁄/g,'/').replace(/\s/g,'');
 const range=s.match(/^(\d+(?:\.\d+)?)[〜～~\-](\d+(?:\.\d+)?)(.*)$/);
 if(range)return {amount:null,amountMin:Number(range[1]),amountMax:Number(range[2]),unit:range[3]};
 const prefix=s.match(/^(大さじ|小さじ|カップ)(.+)$/),suffix=s.match(/^([\d.\/と½¼¾]+)(.*)$/);
 const number=prefix?.[2]??suffix?.[1],unit=prefix?.[1]??suffix?.[2]??s;
 const amount=number===undefined?NaN:fraction(number);
 return {amount:Number.isFinite(amount)?amount:null,amountMin:null,amountMax:null,unit};
}
export function weightFor(i,custom){
 if(i.grams!==null&&i.grams!==undefined)return {grams:i.grams,basis:i.weightBasis||'利用者入力／明記された重量'};
 const n=i.amount;if(typeof n!=='number'||!Number.isFinite(n)||n<=0)return {grams:null,basis:'重量の確認が必要'};
 const unit=String(i.unit??'').normalize('NFKC').toLowerCase();
 const factor={g:1,kg:1000,mg:0.001}[unit];if(factor)return {grams:n*factor,basis:'重量単位から換算'};
 const perUnit=custom?.unitWeights?.[i.unit]??conversions[i.foodId]?.[i.unit];
 return perUnit?{grams:n*perUnit,basis:custom?'独自食材の換算値':conversionSource}:{grams:null,basis:'食品固有の換算値がありません。重量を入力してください。'};
}
export function scaleRecipe(recipe,servings){
 if(!Number.isFinite(servings)||servings<=0||servings>1000||!recipe.servings)throw Error('基準人数と作る人数を正の数値で指定してください。');
 const base=recipe.scaleBase??{servings:recipe.servings,ingredients:structuredClone(recipe.ingredients)};
 const ratio=servings/base.servings;
 return {...recipe,servings,scaleBase:base,ingredients:base.ingredients.map(i=>({...i,grams:i.grams===null?null:i.grams*ratio,amount:i.amount===null?null:i.amount*ratio,amountMin:i.amountMin===null?null:i.amountMin*ratio,amountMax:i.amountMax===null?null:i.amountMax*ratio}))};
}

// Only scale quantities. Leave product names, percentages and dimensions intact.
export function scaleAmount(text, ratio) {
  if (ratio === 1 || !text) return text;
  return text.replace(/(?<![\d./０-９])((?:[0-9０-９]+と)?[0-9０-９]+(?:[.．/／][0-9０-９]+)?)(?=\s*(?:kg|mg|g|ml|mL|L|ｇ|グラム|個|本|枚|粒|振り|かけ|袋|束|缶|丁|玉|尾|切れ|杯|合|パック|〜|～|~|$|[）(（]))/gu,
    (raw, number, offset) => {
      const value = fraction(number) * ratio;
      if (!Number.isFinite(value) || value <= 0) return raw;
      if (!Number.isInteger(value) && !/^\s*(?:kg|mg|g|ml|mL|L|ｇ|グラム)/.test(text.slice(offset+raw.length))) {
        for (let d=2; d<=12; d++) {
          const n = Math.round(value*d);
          if (n && Math.abs(value*d-n)<1e-9) return (n>=d ? Math.floor(n/d)+'と' : '') + n%d+'/'+d;
        }
      }
      return String(Number(value.toFixed(3)) || value);
    });
}
