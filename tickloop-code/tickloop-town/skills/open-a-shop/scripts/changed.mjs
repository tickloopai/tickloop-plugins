// What of a shop Tickloop does not have yet: node changed.mjs <folder of a shop> [--created <artifact_id> | --saved pictures | --saved texts]
// Alone it checks the shop and prints, as JSON, what to send: only shop.json, its acts and the pictures they show, never records/.
// `texts` has the sha256 of each file, and in `saved_as` that of the one Tickloop has; `remove` are acts taken out
// since, and pictures no act shows any more. --created notes which artifact the shop is, with nothing in it yet; --saved notes
// that the pictures, or the texts with what was to be removed, are there as they lie in the folder now. The note is saved.json.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cardOf, readShop, STILLS } from '../stage/shop-check.mjs';
import { shopFolder } from '../stage/shop-folder.mjs';

const USAGE = 'node changed.mjs <folder of a shop> [--created <artifact_id> | --saved pictures | --saved texts]';
const [given, step, what, ...more] = process.argv.slice(2);
const isStep = step === undefined || (step === '--created' && what) || (step === '--saved' && ['pictures', 'texts'].includes(what));
if (!given || !isStep || more.length) throw new Error(USAGE);
const folder = resolve(given), note = join(folder, 'saved.json');

const { acts } = readShop(shopFolder(folder), { missing: [] });
const shownIn = act => [
  act.picture, ...Object.values(act.pictures ?? {}), ...Object.values(act.staging.art ?? {}).map(({ from }) => from),
  ...[cardOf(act), STILLS.tall(act.id), STILLS.wide(act.id)].filter(path => existsSync(join(folder, path))),
];
const shop = {
  texts: ['shop.json', ...acts.map(({ id }) => `acts/${id}.json`)],
  pictures: [...new Set(acts.flatMap(shownIn).filter(Boolean))],
};
const hashOf = path => createHash('sha256').update(readFileSync(join(folder, path))).digest('hex');

const saved = existsSync(note) ? JSON.parse(readFileSync(note, 'utf8')) : { artifact_id: null, files: {} };
const keep = value => writeFileSync(note, `${JSON.stringify(value, null, 2)}\n`);
if (step === '--created') keep({ artifact_id: what, files: {} });
else if (step === '--saved') {
  if (!saved.artifact_id) throw new Error('nobody noted which artifact this shop is: --created <artifact_id> first');
  const others = Object.entries(saved.files).filter(([path]) => what === 'pictures' || shop.pictures.includes(path));
  keep({ ...saved, files: { ...Object.fromEntries(others), ...Object.fromEntries(shop[what].map(path => [path, hashOf(path)])) } });
} else {
  const changed = paths => paths.filter(path => saved.files[path] !== hashOf(path));
  const gone = Object.keys(saved.files).filter(path => !shop.texts.includes(path) && !shop.pictures.includes(path));
  const pictures = changed(shop.pictures);
  console.log(JSON.stringify({
    artifact_id: saved.artifact_id,
    pictures: { files: pictures.length, bytes: pictures.reduce((sum, path) => sum + statSync(join(folder, path)).size, 0), paths: pictures },
    texts: changed(shop.texts).map(path => ({ path, sha256: hashOf(path), saved_as: saved.files[path] })),
    remove: gone,
  }, null, 2));
}
