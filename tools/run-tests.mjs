import {runMeatTests} from './test-meat-recipes.mjs';
import {runTests} from './test.mjs';import {runFoodDataTests} from './test-food-data.mjs';import {runPriceTests} from './test-prices.mjs';
import {runRecipeTests} from './test-recipes.mjs';
const regression=await runTests();const data=await runFoodDataTests();const prices=await runPriceTests();const recipes=await runRecipeTests();const meat=await runMeatTests();console.log(JSON.stringify({passed:regression.passed+data.passed+prices.passed,regression,data,prices,recipes,meat},null,2));
