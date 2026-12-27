// A shop as the stage plays it, for the scripts beside this one. The stage is the Skill's own, ../stage, and only read.
import { join, resolve } from 'node:path';
import { layOut } from '../stage/buildings.mjs';
import { readShop } from '../stage/shop-check.mjs';
import { shopFolder } from '../stage/shop-folder.mjs';
import { buildStreet } from '../stage/street.mjs';
import { streetOf } from '../stage/town.mjs';

/** The visitor has no shop here: their lot stays empty. */
const NO_SHOP = { mention: () => undefined };

/** The shop in `folder`, its street with every picture as a path on the disk, and what it still `missing`. */
export function shopIn(folder) {
  const directory = resolve(folder), missing = [];
  const shop = readShop(shopFolder(directory), { missing });
  const street = streetOf(shop, { pictureAt: (_, path) => join(directory, path), replayAt: () => undefined, cardAt: () => undefined });
  return { shop, street, missing };
}

/** The street built for the painter; a lot's act is in `stages` under `<shop>/<act>`. */
export function standing(street) {
  const plan = { ...layOut(street.lots, street.yours.vacant), yours: [] };
  return { plan, built: buildStreet({ ...street, plan }, NO_SHOP) };
}

/** Takes `name` and its value out of the words of a command. */
export function option(words, name) {
  const at = words.indexOf(name);
  return at < 0 ? undefined : words.splice(at, 2)[1];
}
