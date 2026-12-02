import {runTests} from './test.mjs';import {runFoodDataTests} from './test-food-data.mjs';import {runPriceTests} from './test-prices.mjs';
const regression=await runTests();const data=await runFoodDataTests();const prices=await runPriceTests();console.log(JSON.stringify({passed:regression.passed+data.passed+prices.passed,regression,data,prices},null,2));
