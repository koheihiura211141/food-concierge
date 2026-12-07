import {readFile} from 'node:fs/promises';
// Earlier preservation snapshots remain immutable. These later migrations explicitly
// supersede only their listed old SVG recipes.
export const sampleCleanup=JSON.parse(await readFile(new URL('./sample-cleanup-fixture.json',import.meta.url),'utf8'));
export const currentRecipeCount=sampleCleanup.after;
export const latestRemoved=[...sampleCleanup.removed,...(await Promise.all(['staple','nuts'].map(async name=>JSON.parse(await readFile(new URL('./'+name+'-migration-fixture.json',import.meta.url),'utf8'))))).flatMap(f=>f.removed)];
