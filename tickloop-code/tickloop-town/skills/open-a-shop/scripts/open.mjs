// Lays out the folder of a shop: node open.mjs <folder with a shop.json>
// Every act of shop.json that has no file yet starts as references/skeleton.json, so that the shop builds from the first
// minute, and every act that `asks` starts on a rehearsal: a record with the question and no answer. What is there stays as
// it is, so run it again after adding an act. The form of shop.json: stage/sample/shop.json; what it may hold: stage/shop-check.mjs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import register from '../stage/people.json' with { type: 'json' };

const FOLDERS = ['acts', 'records', 'works', 'screens', 'cards'], ASKING = 'asks-tickloop'; // the beat of the skeleton in which the question is asked
const [given] = process.argv.slice(2);
if (!given) throw new Error('node open.mjs <folder with a shop.json>');
const folder = resolve(given), shop = JSON.parse(readFileSync(join(folder, 'shop.json'), 'utf8'));
const skeleton = readFileSync(new URL('../references/skeleton.json', import.meta.url), 'utf8');

function nameOf(id) {
  const person = shop.people?.[id] ?? register[id];
  if (!person) throw new Error(`the lead "${id}" is neither in "people" nor in the stage's register: node people.mjs into, or write their entry`);
  return person.name;
}
function begin(file, value) {
  const path = join(folder, file);
  if (existsSync(path)) return;
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
  console.log(`new: ${file}`);
}
for (const name of FOLDERS) mkdirSync(join(folder, name), { recursive: true });
for (const { id, asks, lead = shop.lead } of shop.acts) {
  const act = JSON.parse(skeleton.replaceAll('LEAD', lead)), name = nameOf(lead);
  if (asks === undefined) act.beats = act.beats.filter(beat => beat.name !== ASKING);
  else begin(`records/${id}.json`, { person: name, rehearsal: true, turns: [{ who: name, text: asks }] });
  begin(`acts/${id}.json`, act);
}
