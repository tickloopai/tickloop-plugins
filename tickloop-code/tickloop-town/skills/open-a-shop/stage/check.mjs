// Checks a shop: node check.mjs <folder of a shop> [<act> ...]
// First what is written (shop-check.mjs), then what goes wrong while its acts move (moving-check.mjs). It needs no browser
// and no network. Half a shop is checked as far as it goes. Name acts to measure only those.
import { basename, resolve } from 'node:path';
import { movingFaults } from './moving-check.mjs';
import { readShop } from './shop-check.mjs';
import { shopFolder } from './shop-folder.mjs';
import { streetOf } from './town.mjs';

const [directory, ...acts] = process.argv.slice(2);
if (!directory) throw new Error('node check.mjs <folder of a shop> [<act> ...]');
const missing = [];
const shop = readShop(shopFolder(resolve(directory)), { missing });
for (const { sentence } of missing) console.log(`still missing: ${sentence}`);
for (const act of acts) if (!shop.acts.some(({ id }) => id === act)) throw new Error(`no act "${act}" in ${shop.id}`);

const street = streetOf(shop, { pictureAt: (_, path) => path, replayAt: () => undefined, cardAt: () => undefined });
const faults = (acts.length ? acts.map(act => `${shop.id}/${act}`) : [undefined]).flatMap(only => movingFaults(street, only));
for (const fault of faults) console.log(`FAULT ${fault}`);
console.log(faults.length ? `${basename(directory)}: ${faults.length} faults` : `${basename(directory)}: nothing goes wrong while it moves`);
process.exitCode = faults.length ? 1 : 0;
