import register from './people.json' with { type: 'json' };
import { askerOf, nameOf, playersOf } from './story.mjs';

/** The houses behind the street, where a shop does not choose. */
const BACKS = ['hall', 'lilac', 'blue', 'cream', 'coral'];

/**
 * The street the stage plays, a shop's, out of what `readShop` answers (shop-check.mjs): plain data, so that a build can
 * write it into a page. An act has the id `<shop>/<act>` here, as in its address.
 *
 * `pictureAt(shop, path)` is the address of a picture of the shop; `replayAt(shop, act)` that of an act's replay, and
 * `cardAt(shop, act)` that of its card, or `undefined` where there is none.
 */
export function streetOf(shop, { pictureAt, replayAt, cardAt }) {
  const lots = shop.acts.map(act => ({
    id: lotId(shop, act.id),
    shopName: shop.name,
    trade: shop.trade,
    building: act.look.building,
    state: act.state,
    look: act.look,
    lead: looksOf(shop, act.lead),
    sound: act.sound ?? shop.sound,
    music: shop.music,
    words: act.words ?? {},
    pictures: addressesOf(shop, act, pictureAt),
    picture: act.picture && pictureAt(shop, act.picture),
    sum: act.sum,
    card: cardAt(shop, act),
    title: act.title,
    says: act.says,
    work: act.work,
    replay: replayAt(shop, act),
    mine: act.mine,
    act: stagingOf(shop, act, pictureAt),
    cast: castOf(shop, act),
  }));
  return { id: shop.id, name: shop.name, lead: looksOf(shop, shop.lead), backs: shop.backs ?? BACKS, runs: !!shop.runs, lots, yours: besideWhich(lots) };
}

/** The street out of `parts`, each with some of its lots: a page reads each act from a file of its own and plays only those it is shown. */
export function joined(parts) {
  const lots = parts.flatMap(({ lots }) => lots);
  return { ...parts[0], lots, yours: besideWhich(lots) };
}

const lotId = (shop, act) => `${shop.id}/${act}`;
const personOf = (shop, id) => shop.people?.[id] ?? register[id];
/** Whoever comes to see the visitor's shop is not named there, and an act may call them otherwise. */
function looksOf(shop, id) {
  const looks = { ...personOf(shop, id) };
  delete looks.name;
  return looks;
}

/** What hangs on the house: a room without a picture of its own shows the finished work of its act. */
function addressesOf(shop, { look, picture, pictures }, pictureAt) {
  const all = { ...(look.building !== 'shop' && picture && { board: picture }), ...pictures };
  return Object.fromEntries(Object.entries(all).map(([name, path]) => [name, pictureAt(shop, path)]));
}

/** The staging with the addresses of its pictures, its question in full, and the houses it names by the ids of their lots. */
function stagingOf(shop, act, pictureAt) {
  const { staging } = act;
  return {
    ...staging,
    asker: askerOf(act),
    art: Object.fromEntries(Object.entries(staging.art ?? {}).map(([name, piece]) => [name, piece.from ? { ...piece, from: pictureAt(shop, piece.from) } : piece])),
    ...(staging.stands && { stands: lotId(shop, staging.stands) }),
    ...(staging.beside && { beside: Object.fromEntries(Object.entries(staging.beside).map(([id, far]) => [lotId(shop, id), far])) }),
    beats: staging.beats.map(beat => ({
      ...beat,
      ...(beat.asks === true && { asks: act.says }),
      ...(beat.inside && { inside: lotId(shop, beat.inside) }),
    })),
  };
}

/** Everybody who stands or speaks in the act, by the name they have there; who is only heard has no look. */
function castOf(shop, act) {
  return Object.fromEntries(playersOf(act).map(id => [id, { ...personOf(shop, id), name: nameOf(shop, act, id) }]));
}

/**
 * To the right of which houses the visitor's own lot lies: while it is `vacant`, after the first act and the last; with
 * their `shop` on it, after every other act, so that each act has it on one side and never on both.
 */
function besideWhich(lots) {
  const last = lots.length - 1, idsWhere = isBeside => lots.filter((_, i) => isBeside(i)).map(({ id }) => id);
  return { vacant: idsWhere(i => i === 0 || i === last), shop: idsWhere(i => i % 2 === 0) };
}
