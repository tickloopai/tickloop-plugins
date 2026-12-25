// The people of the town, drawn without a browser, and who could be taken for whom.
// node people.mjs who [<id> ...]              everybody another shop may use: age, trade, character
// node people.mjs all <picture> [<id> ...]     each with their name     node people.mjs small <picture> [<id> ...]   60 pixels high, by day and by night
// node people.mjs moods <picture> [<id>]       what a mood does         node people.mjs hands <picture> [<id>]       what the arms do
// node people.mjs near [<id> ...]              those too much alike
// node people.mjs into <folder of a shop> <id> [<new id> <name>]        writes somebody of the town into `people` of shop.json, voice and all; with a new id and name they are somebody else who looks like them
// --shop <folder of a shop>: with the people of that shop
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ARMS, HELD, MOODS, partsOf, personOf } from '../stage/actors.mjs';
import register from '../stage/people.json' with { type: 'json' };
import { SPEAKERS } from '../stage/score.mjs';
import town from '../references/cast.json' with { type: 'json' };
import { Canvas, fitted, lay, plain, save, sheet } from './draw.mjs';
import { option } from './shop.mjs';

const LOOKS = ['tall', 'coat', 'hair', 'style', 'build', 'scarf', 'tie', 'glasses', 'moustache'], VOICE = ['pitch', 'pace', 'mouth', 'range', 'breath'];
/** Its people belong to it alone: nobody else's shop shows them, nor their looks under another name. */
const KEPT_FOR_ITSELF = '慢半拍';
const FEET = 0.06, SMALL = 60, TALLEST = 2.3, GROWN = 1.9; // of a picture's height below the feet; pixels; units a picture is high; units
const HEAD = { tallest: 1.05, middle: 1.42 }; // units: the head and the neckerchief of somebody grown
const SHAPE = 0.14, COLOUR = 0.1; // two are near when less of their outline, and of their colours, differs
const WHITE = { back: '#ffffff', front: '#2b3350' }, NIGHT = { back: '#1c2450', front: '#c8d0f0' };

const words = process.argv.slice(2), shopFolder = option(words, '--shop'), [mode, ...rest] = words;
const pick = (from, names) => Object.fromEntries(names.filter(name => from[name] !== undefined).map(name => [name, from[name]]));
const readShopFile = folder => JSON.parse(readFileSync(join(folder, 'shop.json'), 'utf8'));
const own = shopFolder ? (readShopFile(shopFolder).people ?? {}) : {};
/** Everybody with a face: the stage's register has the looks of those it knows, cast.json of the others. */
const known = { ...Object.fromEntries(Object.keys(town).map(id => [id, { ...town[id], ...register[id] }])), ...own };

function figure(id, h, { hour = 'day', w = Math.round(h * 0.62), tallest = TALLEST, middle = tallest / 2, ...over } = {}) {
  const look = known[id], canvas = new Canvas(w, h, hour, { isPlain: true });
  const now = { s: 0, y: 0, z: 0, turn: 0, mood: MOODS.calm, mouth: 'smile', hands: ARMS.down, tip: 0, side: 0, free: 1, holds: 'nothing', wears: 'nothing', look: [0, 0], glance: [0, 0], roll: 0, stride: 0, pace: 0, sits: 0, sink: 0, lean: 0, talk: null, blink: 1, breath: 0, sway: 0, ...over };
  canvas.camera({ to: [0, 0, middle], yaw: -0.16, pitch: 0.06, far: 9, u: (h * (1 - FEET * 2)) / tallest, x: w / 2, y: h / 2 });
  for (const { thing, pose, coat } of partsOf(personOf(look), look.tall, now)) canvas.draw(thing.mesh, pose, undefined, coat);
  return canvas;
}
function show(to, all, wide, across) {
  save(to, sheet(all.map(([canvas]) => canvas.picture()), { across: Math.min(across, all.length), wide, names: all.map(([, name]) => name), ...WHITE }));
  console.log(`${to}: ${all.length}`);
}
const idsOr = (ids, others) => {
  for (const id of ids) if (!known[id]?.coat) throw new Error(`nobody with a face is called "${id}"; there are ${Object.keys(known).join(', ')}`);
  return ids.length ? ids : others;
};
const everybody = Object.keys(known), smallHigh = Math.round((SMALL * TALLEST) / GROWN / (1 - FEET * 2));

const isKept = ({ shops = [] }) => shops.includes(KEPT_FOR_ITSELF);
const MODES = {
  who(ids) {
    for (const id of idsOr(ids, everybody.filter(id => !isKept(known[id])))) {
      const { name, age, trade, character, carries } = known[id], isOnStage = id in register;
      console.log(`${id} ${name}${isOnStage ? ' (the stage knows them)' : ''}: ${[age, trade, character, carries && `carries ${carries}`].filter(Boolean).join('; ')}`);
    }
  },
  all: ([to, ...ids]) => show(to, idsOr(ids, everybody).map(id => [figure(id, 330), `${known[id].name} ${id}`]), 205, 8),
  moods([to, ...ids]) {
    const [id] = idsOr(ids, ['fangyuan']);
    show(to, Object.entries(MOODS).map(([name, mood]) => [figure(id, 300, { w: 300, ...HEAD, mood, mouth: mood.mouth }), name]), 240, 5);
  },
  hands([to, ...ids]) {
    const [id] = idsOr(ids, ['fangyuan']), things = { read: 'phone', call: 'phone', film: 'camera', write: 'notebook', hold: 'cup', wipe: 'cloth' };
    show(to, Object.entries(ARMS).map(([arms, { r, l, tip = 0, side = 0 }]) => [figure(id, 300, { w: 230, hands: { r, l }, tip, side, free: +(arms === 'down'), holds: things[arms] in HELD ? things[arms] : 'nothing' }), things[arms] ? `${arms} + ${things[arms]}` : arms]), 190, 6);
  },
  small([to, ...asked]) {
    const ids = idsOr(asked, everybody), CELL = 72, SKY = [0.11, 0.141, 0.314];
    const rows = [['day', WHITE], ['night', NIGHT]].map(([hour, colours]) => {
      const pictures = ids.map(id => {
        const canvas = figure(id, smallHigh * 2, { hour });
        if (hour === 'night') canvas.depth.forEach((deep, spot) => deep === Infinity && canvas.colour.set(SKY, spot * 3));
        const one = canvas.picture(), w = Math.round(one.w / 2);
        return lay(plain(CELL, smallHigh, colours.back), fitted(one, [0, 0, one.w, one.h], w, smallHigh), Math.round((CELL - w) / 2));
      });
      return sheet(pictures, { across: 13, names: ids.map(id => known[id].name), ...colours });
    });
    save(to, sheet(rows, { across: 1 }));
    console.log(`${to}: ${ids.length} people, about ${SMALL} pixels high, by day and by night`);
  },
  near(ids) {
    idsOr(ids, []);
    const small = Object.fromEntries(everybody.map(id => [id, figure(id, smallHigh)])), found = [];
    everybody.forEach((a, i) => {
      for (const b of everybody.slice(i + 1)) {
        if (ids.length && !ids.includes(a) && !ids.includes(b)) continue;
        const [one, other, p, q] = [known[a], known[b], small[a], small[b]], names = `${one.name} ${a} and ${other.name} ${b}`;
        let together = 0, apart = 0, far = 0;
        for (let spot = 0; spot < p.depth.length; spot++) {
          const inP = p.depth[spot] < Infinity, inQ = q.depth[spot] < Infinity;
          if (!inP && !inQ) continue;
          together += 1;
          apart += +(inP !== inQ);
          far += Math.hypot(...[0, 1, 2].map(c => p.colour[spot * 3 + c] - q.colour[spot * 3 + c])) / Math.sqrt(3);
        }
        if (one.name === other.name) found.push([-1, `FAIL two have one name: ${names}`]);
        if (apart / together < SHAPE && far / together < COLOUR) found.push([far / together, `look ${names}: outline ${((apart / together) * 100).toFixed(0)}% apart, colours ${((far / together) * 100).toFixed(0)}%; never in one picture`]);
      }
    });
    for (const [, line] of found.sort((a, b) => a[0] - b[0])) console.log(line);
    console.log(`${found.length} pairs to look at`);
    process.exitCode = found.some(([far]) => far < 0) ? 1 : 0;
  },
  into([folder, id, newId, name]) {
    if (!folder || !id || (newId && !name)) throw new Error('node people.mjs into <folder of a shop> <id> [<new id> <name>]');
    const one = known[id];
    if (!one?.coat) throw new Error(`nobody with a face is called "${id}"`);
    if (isKept(one)) throw new Error(`${one.name} belongs to ${KEPT_FOR_ITSELF}, and is not taken for another shop, under no name`);
    if (id in register && !newId) throw new Error(`${one.name} is in the stage's register: use "${id}" in the shop as it is, and write nothing`);
    const shop = readShopFile(folder), as = newId ?? id, taken = { ...known, ...shop.people };
    if (newId && newId in taken) throw new Error(`"${newId}" is somebody already`);
    if (newId && Object.values(taken).some(other => other.name === name)) throw new Error(`somebody is called ${name} already`);
    shop.people = { ...shop.people, [as]: { name: name ?? one.name, ...pick(one, LOOKS), voice: pick(one.voice ?? SPEAKERS[id], VOICE) } };
    writeFileSync(join(folder, 'shop.json'), `${JSON.stringify(shop, null, 2)}\n`);
    console.log(`${shop.people[as].name} is "${as}" in shop.json`);
  },
};
if (!MODES[mode]) throw new Error(`node people.mjs ${Object.keys(MODES).join('|')} ...; the head of this file says more`);
MODES[mode](rest);
