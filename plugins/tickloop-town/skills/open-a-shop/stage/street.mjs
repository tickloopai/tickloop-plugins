import { passer } from './actors.mjs';
import { BUILDINGS, HOUSES, HOUSE_EVERY, INSIDE_LAMPS, KERB, KINDS, LETTERING, ROAD_TOP, ROOM, SIGNS, Street, back, car, cloud, figure, frame, ground, house, isTaken, lamp, roofSign, skyline, tree } from './buildings.mjs';
import { HOURS } from './hours.mjs';
import { ink, noise } from './paint.mjs';
import { HOME, NEAR_BOARDS, NEAR_LAMPS, NEAR_ROOMS, SUN, Thing, lightAt, place, rgb, sunAt } from './painter.mjs';
import { eyeOf } from './place.mjs';
import { root } from './root.mjs';
import { stageOf } from './stage.mjs';

const SCREEN_PIXELS = 640; // across, as the style sheet has a big screen; TALL has its height
const ROPE = 1.4,
  AIRSHIP = { long: 1.25, up: 0.94 }; // it pulls the town's name along
const airship = () => {
  const g = new Street().ball(0, 0, 0, 0.56, ink('cream'), 1, 16);
  for (let i = 0; i < g.data.length; i += 10) g.data[i] *= 2.3; // a ball drawn long
  for (const up of [-1, 1]) g.block(-1.18, -0.04, up > 0 ? 0.1 : -0.56, 0.42, 0.08, 0.46, 'coral');
  return g
    .block(-1.18, -0.45, -0.04, 0.42, 0.9, 0.08, 'coral')
    .block(0.05, -0.16, -0.74, 0.62, 0.32, 0.22, 'roof')
    .block(-AIRSHIP.long - ROPE / 2, -0.015, -0.015, ROPE, 0.03, 0.03, 'dark');
};

/* The works and the few words of one street, laid out on one sheet: a picture two lots show lies there once. */
const SHEET_WIDE = 2048,
  SHEET_MOST = 4096,
  GAP = 8; // pixels
const kindOfArt = name => name.split('-')[0],
  sizeOfArt = ({ kind, size }) => size ?? KINDS[kind];
const actArt = ({ act }) =>
  Object.fromEntries(
    Object.entries(act?.art ?? {}).map(([name, { text, from, cut, wide }]) => [
      name,
      text
        ? { kind: kindOfArt(name), text }
        : { kind: kindOfArt(name), src: from, cut, size: cut && (wide ? [wide, (wide * cut[3]) / cut[2]] : [cut[2], cut[3]]) },
    ]),
  );
const artOf = lot => {
  const { building, state, shopName, trade, look, pictures, words } = lot;
  const { words: own, hasSign } = BUILDINGS[building][state],
    all = { ...own, ...(building === 'shop' ? { sign: shopName } : {}), ...words };
  return {
    ...Object.fromEntries(Object.entries(all).map(([name, text]) => [name, { kind: kindOfArt(name), text }])),
    ...Object.fromEntries(Object.entries(pictures).map(([name, src]) => [name, { kind: kindOfArt(name), src }])),
    ...(hasSign ? Object.fromEntries(SIGNS.map(kind => [kind, { kind, text: words[kind] ?? `${shopName}\n${trade}`, paint: look.trim }])) : {}),
    ...actArt(lot),
  };
};
const MINE_SLOT = 'mine',
  TO_LET = 'to-let',
  TAKEN = 'taken',
  FRESH = 'opening'; // states of the visitor's shop
function sheetOf(lots, canvas) {
  // `canvas`: the sheet of the visitor's shop, if it stands here
  const slots = new Map(),
    keyOf = ({ kind, src, text, paint, cut, size }) => `${kind} ${src ?? text} ${paint ?? ''} ${cut ?? ''} ${size ?? ''}`;
  if (canvas) slots.set(MINE_SLOT, { kind: MINE_SLOT, canvas });
  for (const lot of lots)
    for (const art of Object.values(artOf(lot))) {
      const key = keyOf(art);
      if (!slots.has(key)) slots.set(key, { ...art, lots: new Set() });
      slots.get(key).lots.add(lot.id);
    }
  const inOrder = [...slots.values()].sort((a, b) => sizeOfArt(b)[1] - sizeOfArt(a)[1]);
  let tall;
  for (let scale = 1; ; scale /= 2) {
    let x = 0,
      y = 0,
      row = 0;
    for (const slot of inOrder) {
      const [w, h] = sizeOfArt(slot).map(n => n * scale);
      if (x + w > SHEET_WIDE) {
        x = 0;
        y += row + GAP;
        row = 0;
      }
      slot.at = [x, y, w, h];
      x += w + GAP;
      row = Math.max(row, h);
    }
    tall = Math.ceil(y + row) || 1;
    if (tall <= SHEET_MOST) break;
  }
  const lies = key => {
    const [x, y, w, h] = slots.get(key).at;
    return [x / SHEET_WIDE, y / tall, (x + w) / SHEET_WIDE, (y + h) / tall];
  };
  return {
    slots: inOrder,
    tall,
    mine: canvas && { [MINE_SLOT]: lies(MINE_SLOT) },
    places: lot => Object.fromEntries(Object.entries(artOf(lot)).map(([name, art]) => [name, lies(keyOf(art))])),
    aspects: lot =>
      Object.fromEntries(
        Object.entries(artOf(lot)).map(([name, art]) => {
          const [w, h] = sizeOfArt(art);
          return [name, h / w];
        }),
      ),
  };
}
/*
 * A shop's own sign, on the colour of its house: standing, the name to the right and the trade beside it, as signs are
 * read; or lying, the trade under the name.
 */
function letterSign(pen, face, { kind, text, paint, at: [x, y, w, h] }) {
  const [name, trade] = text.split('\n'),
    [r, g, b] = rgb(`--t-${paint}`).map(part => Math.round(part * 255)),
    front = r * 0.3 + g * 0.59 + b * 0.11 > 165 ? '#1d2b4f' : '#ffffff';
  pen.fillStyle = `rgb(${r} ${g} ${b})`;
  pen.fillRect(x, y, w, h);
  pen.fillStyle = front;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const write = (words, letters, left, top) => {
    pen.font = `900 ${letters}px ${face}`;
    pen.fillText(words, left, top + letters * 0.05);
  };
  if (kind === 'roof') {
    const letters = Math.min(h * 0.52, (w * 0.9) / name.length);
    write(name, letters, x + w / 2, y + h * 0.36);
    write(trade, Math.min(h * 0.26, (w * 0.9) / trade.length), x + w / 2, y + h * 0.79);
    return;
  }
  const column = (words, middle, most) => {
    const each = Math.min(most, (h * 0.92) / words.length);
    [...words].forEach((c, i) => write(c, each * 0.92, x + w * middle, y + h / 2 + (i - (words.length - 1) / 2) * each));
  };
  column(name, 0.66, w * 0.56);
  column(trade, 0.19, w * 0.26);
}
/* Notes with a sum on them: one to pay, one lost, one put by. */
const BILLS = {
  bill: { paper: '#fffdf6', lines: '#d9d2c4', words: '#5a5f73', much: '#c8321f' },
  owed: { paper: '#c8321f', lines: '#e2705f', words: '#ffe9e2', much: '#ffffff' },
  saved: { paper: '#ffd35c', lines: '#e0ac2c', words: '#2b3350', much: '#2b3350' },
};
function letterBill(pen, face, { kind, text, at: [x, y, w, h] }) {
  // what for, how much, and in a third row what more there is to say
  const { paper, lines, words, much } = BILLS[kind],
    [what, sum, more] = text.split('\n'),
    [first, second, ...rules] = more ? [0.2, 0.54, 0.35, 0.76] : [0.26, 0.71, 0.46, 0.93];
  pen.fillStyle = paper;
  pen.fillRect(x, y, w, h);
  pen.fillStyle = lines;
  for (const k of rules) pen.fillRect(x + w * 0.07, y + h * k, w * 0.86, h * 0.012);
  pen.textBaseline = 'middle';
  pen.textAlign = 'left';
  pen.fillStyle = words;
  pen.font = `900 ${h * 0.24}px ${face}`;
  pen.fillText(what, x + w * 0.07, y + h * first);
  pen.fillStyle = much;
  pen.font = `900 ${h * 0.4}px ${face}`;
  pen.fillText(sum, x + w * 0.07, y + h * second, w * 0.86);
  if (!more) return;
  pen.fillStyle = words;
  pen.font = `900 ${h * 0.125}px ${face}`;
  pen.fillText(more, x + w * 0.07, y + h * 0.875, w * 0.86);
}
const ROW_FILLED = 0.92; // how much of its row a letter takes at most, so that two rows never touch
/*
 * Paints the slots `isWanted` names; the place of any other stays empty. A picture is fetched for it, and writing on a
 * canvas fetches the letters.
 */
async function paintSheet({ slots, tall }, isWanted) {
  const pen = Object.assign(document.createElement('canvas'), { width: SHEET_WIDE, height: tall }).getContext('2d'),
    face = getComputedStyle(root()).fontFamily;
  await Promise.all(
    slots.map(async slot => {
      const {
        kind,
        src,
        cut,
        text,
        paint,
        canvas,
        at: [x, y, w, h],
      } = slot;
      if (canvas) {
        pen.drawImage(canvas, x, y, w, h);
        return;
      }
      if (!isWanted(slot)) return;
      if (src) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = src;
        try {
          await img.decode();
        } catch {
          return;
        }
        if (cut) {
          pen.drawImage(img, ...cut, x, y, w, h);
          return;
        }
        const k = Math.max(w / img.width, h / img.height);
        pen.drawImage(img, 0, 0, w / k, h / k, x, y, w, h);
        return;
      } // a picture that does not come leaves its place empty
      if (paint) {
        letterSign(pen, face, slot);
        return;
      }
      if (kind in BILLS) {
        letterBill(pen, face, slot);
        return;
      }
      const [back, front, size] = LETTERING[kind],
        scale = w / KINDS[kind][0],
        lines = text.split('\n');
      pen.fillStyle = back;
      pen.fillRect(x, y, w, h);
      pen.fillStyle = front;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      const most = Math.min(size * scale, (h / lines.length) * ROW_FILLED);
      for (const [i, line] of lines.entries()) {
        pen.font = `900 ${most}px ${face}`;
        const letters = most * Math.min(1, (w * 0.88) / pen.measureText(line).width); // figures are narrower than Chinese letters
        pen.font = `900 ${letters}px ${face}`;
        pen.fillText(line, x + w / 2, y + (h * (i + 0.5)) / lines.length + letters * 0.05);
      }
    }),
  );
  pen.globalCompositeOperation = 'destination-over';
  for (const {
    at: [x, y, w, h],
  } of slots)
    pen.drawImage(pen.canvas, x, y, w, h, x - GAP / 2, y - GAP / 2, w + GAP, h + GAP); // a picture goes on beyond its edge, or the empty sheet beside it is drawn as a dark line round it
  return pen.canvas;
}

/** The lots whose houses an act counts on, its own among them: it looks into them, or stands before or beside them. */
const housesOf = ({ id, act }) => {
  const { stands = id, beside = {}, beats = [] } = act ?? {};
  return [...new Set([id, stands, ...Object.keys(beside), ...beats.flatMap(({ inside = [] }) => inside)])];
};

/* ---------- One bad act never stops the street ---------- */
const LAST_MOMENT = 0.05; // seconds before the end of a beat, when all of it has happened
/* Plays every beat of an act once with nobody looking, and throws where the stage cannot. */
function playUnseen(lot, lots) {
  const sheet = sheetOf([lot]),
    houseOf = id => lots.find(one => one.id === id) ?? refuse(`no house "${id}" stands here`),
    stage = stageOf(lot.act, lot.cast, 0, { places: sheet.places(lot), aspects: sheet.aspects(lot), home: [0, 0], mention: lot.title });
  housesOf(lot).forEach(houseOf);
  for (const { end, inside, say, hour } of stage.beats) {
    const t = end - LAST_MOMENT;
    if (!HOURS[hour]) refuse(`no hour "${hour}"`);
    if (inside && !sceneOfLot(houseOf(inside)).inside) refuse(`the house of "${inside}" has no inside`);
    if (say) stage.headOf(say[0], t);
    stage.asksAt(t);
    stage.markAt(t);
    stage.parts(t, 0, eyeOf(stage.view(t, ...ANY_WINDOW)), true, []);
  }
}
const ANY_WINDOW = [1280, 720],
  refuse = why => {
    throw new Error(why);
  },
  sceneOfLot = ({ building, state }) => BUILDINGS[building][state];
/*
 * Takes the act from every lot whose act cannot be played: its house stands there without one, and the street goes on.
 */
function withoutBadActs(lots) {
  return lots.map(lot => {
    if (!lot.act) return lot;
    try {
      playUnseen(lot, lots);
      return lot;
    } catch (error) {
      console.error(`${lot.id}: this act cannot be played, its house stands without it.`, error);
      return { ...lot, act: null };
    }
  });
}

/* ---------- One street, built from its data ---------- */
const COATS = ['blue', 'lilac', 'sun', 'pink', 'white', 'leaf', 'brick'],
  PERSON = 1.45,
  HERO = PERSON * 1.3;
/*
 * A shop has a lot for each time of its story, but it is one shop: only the one of the act in view stands there, and from
 * act to act the picture cuts.
 */
const SHOP = 'shop';
const shopNear = ({ id, building, act }) => (building === SHOP ? id : (act?.stands ?? Object.keys(act?.beside ?? {})[0]));
function buildStreet({ id, backs, plan, lots }, mine) {
  const yourStates = plan.yours.length ? Object.fromEntries(lots.map(({ id }) => [id, mine.stateIn(id)])) : {},
    /* A shop is seen as it opens and as it is taken after an act too, whether or not an act here has it so. */
    next = new Map([...new Set([...Object.values(yourStates), ...(mine.shop ? [TAKEN, FRESH] : [])])].map(state => [state, mine.lot(state)])),
    sheet = sheetOf(lots, next.values().next().value?.picture),
    { from, to, stretches } = plan,
    ends = [from - HOUSES * HOUSE_EVERY, to + HOUSES * HOUSE_EVERY],
    things = [new Thing(ground(...ends)), new Thing(skyline(...ends), [HOME], false)],
    heroes = [],
    folk = [],
    rooms = [],
    walks = [],
    stages = {},
    shops = {},
    insides = {},
    yours = new Map(),
    frames = [],
    beyond = [];
  for (const [state, lot] of next) {
    const shape = new Street(sheet.mine);
    lot.draw(shape);
    const thing = new Thing(shape, []);
    things.push(thing);
    yours.set(state, { ...lot, thing });
  } // one shop, shown as it is at the time of the act in view
  lots.forEach((lot, i) => {
    const { s, left, right, screen, high } = plan.lots[i],
      scene = BUILDINGS[lot.building][lot.state],
      shape = new Street(sheet.places(lot)),
      at = [place(s, 0, 0, 0, 1)];
    scene.draw(shape, lot.look, !!lot.act);
    const house = new Thing(shape, at);
    if (scene.inside) {
      const g = new Street(sheet.places(lot));
      scene.inside(g);
      insides[lot.id] = { room: new Thing(g, []), at, s };
      things.push(insides[lot.id].room);
    }
    if (lot.building === SHOP) shops[lot.id] = { house, at };
    frames.push(new Thing(frame(screen)));
    things.push(
      house,
      new Thing(back(backs[i % backs.length], 2 * Math.min(screen.s - left, right - screen.s), screen, high), [place(screen.s, 0, 0, 0, 1)]),
      frames.at(-1),
    );
    if (plan.lots[i].signTop) things.push(new Thing(roofSign(new Street(sheet.places(lot)), lot.look, high), [place(screen.s, screen.y - 1, 0, 0, 1)]));
    if (scene.room) rooms.push([s, -(s + scene.room[1]), -(s + scene.room[0])]);
    if (lot.act) {
      stages[lot.id] = stageOf(lot.act, lot.cast, plan.lots[lots.findIndex(one => one.id === (lot.act.stands ?? lot.id))].s, {
        places: sheet.places(lot),
        aspects: sheet.aspects(lot),
        rooms: scene.room ? [[s + scene.room[0], s + scene.room[1]]] : [],
        home: [left, right],
        mention: mine.mention(lot.id),
      });
      return;
    }
    const hero = new Thing(figure(lot.lead, scene.her));
    things.push(hero);
    heroes.push({ hero, s: s + scene.her.s, y: scene.her.y, z: scene.room ? ROOM.floor : 0.1, turn: scene.her.turn });
    for (const [at, y, turn, coat, z = 0.1] of scene.folk ?? []) folk.push(place(s + at, y, z, turn, PERSON * (0.94 + noise(at * 9) * 0.1), ink(coat)));
    for (const [along, many, coats] of scene.through ?? []) walks.push({ along: along.map(([a, y]) => [s + a, y]), many, coats });
  });
  for (let i = 0; i < HOUSES; i++)
    for (const [s, k] of stretches.flatMap(({ from, to }) => [
      [from - (i + 0.55) * HOUSE_EVERY, i],
      [to + (i + 0.55) * HOUSE_EVERY, i + HOUSES],
    ]))
      things.push(
        new Thing(house(['cream', 'lilac', 'blue', 'hall', 'white'][(k * 2 + id.length) % 5], k), [place(s, 0, 0, 0, 1)]),
        new Thing(back(backs[(k + 1) % backs.length], 5, { y: -2 }, 6 + noise(k + 3) * 6), [place(s, 0, 0, 0, 1)]),
      );
  const lampsAt = [from - 0.1, ...plan.lots.map(lot => lot.right)].map(s => [s, KERB - 0.25]),
    trees = [];
  for (const s of [from - 2.4, from - 8, to + 2.2, to + 7.6]) trees.push([s, 2.4]);
  for (let s = from - 12, i = 0; s < to + 14; s += 5.3, i++) trees.push([s + noise(i) * 2.4, 12.6 + noise(i * 7) * 1.4]);
  for (let s = from - 10, i = 0; s < to + 12; s += 9) trees.push([s + noise(i++) * 2, 16.4]);
  const grown = trees.filter(tree => !isTaken(from, tree));
  const all = ends[1] - ends[0],
    many = Math.round(all / 15);
  for (const [y, back] of [
    [2.15, 0],
    [1.5, 1],
    [7.9, 0],
    [18.1, 1],
  ])
    walks.push({
      isBeyond: y > KERB,
      along: back
        ? [
            [ends[1], y],
            [ends[0], y],
          ]
        : [
            [ends[0], y],
            [ends[1], y],
          ],
      many,
      coats: COATS,
    });
  const cars = Array.from({ length: Math.round(all / 13) }, (_, i) => ({
      at: i * 13 + noise(i) * 5,
      coat: ink(['sun', 'blue', 'white', 'coral', 'leaf'][i % 5]),
    })),
    clouds = Array.from({ length: Math.round(all / 9) }, (_, i) => [ends[0] + i * 9 + noise(i) * 4, 12 + noise(i * 3) * 5]);
  const moving = { people: new Thing(passer()), cars: new Thing(car()), clouds: new Thing(cloud(), [], false), airship: new Thing(airship(), [], false) };
  things.push(
    ...Object.values(moving),
    new Thing(
      lamp(),
      lampsAt.map(([s, y]) => place(s, y, 0, 0, 1)),
    ),
    ...[false, true].map(isBeyond => {
      const copies = grown.flatMap(([s, y], i) => (y > KERB !== isBeyond ? [] : [place(s, y, 0.05, i, 0.9 + noise(i) * 0.3, ink(i % 3 ? 'leaf' : 'leaf2'))])),
        thing = new Thing(tree(), copies);
      if (isBeyond) beyond.push({ thing, copies });
      return thing;
    }),
  );
  return {
    things,
    moving,
    heroes,
    stages,
    shops,
    insides,
    yours,
    yourStates,
    frames,
    beyond,
    folk,
    walks,
    cars,
    clouds,
    sheet,
    ends,
    lamps: lampsAt.map(([s, y]) => [s, -s, y, 2.2]),
    boards: plan.lots.map(({ screen: { s, y, z, w } }) => [s, -s, y, z, w / 2]),
    rooms,
  };
}
const AWAY = 9999;
const nearest = (all, s, many, size) => {
  const near = all
    .toSorted((a, b) => Math.abs(a[0] - s) - Math.abs(b[0] - s))
    .slice(0, many)
    .map(one => one.slice(1));
  while (near.length < many) near.push(Array(size).fill(AWAY));
  return near.flat();
};
const shining = ({ lamps, boards, rooms, insides, yours }, s, reach, { inside, state, yoursAt, isDark, sunHigh }) => {
  const own = yours.get(state),
    lit = own?.room ? [[yoursAt, -(yoursAt + own.room[1]), -(yoursAt + own.room[0])]] : [],
    sun = sunHigh === undefined ? SUN : sunAt(sunHigh);
  return {
    light: lightAt(s, reach, sun),
    sun,
    lamps: nearest(inside ? INSIDE_LAMPS.map(([at, y, z]) => [insides[inside].s + at, -(insides[inside].s + at), y, z]) : lamps, s, NEAR_LAMPS, 3),
    boards: inside ? Array(NEAR_BOARDS * 4).fill(AWAY) : nearest(boards, s, NEAR_BOARDS, 4),
    rooms: nearest(isDark ? [] : [...rooms, ...lit], s, NEAR_ROOMS, 2),
  };
};

/* ---------- What moves ---------- */
const lengthOf = points => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
function pointOn(points, far) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (far <= l) return { s: a[0] + ((b[0] - a[0]) * far) / l, y: a[1] + ((b[1] - a[1]) * far) / l, turn: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    far -= l;
  }
  return null;
}
function move(
  { shops, insides, yours, frames, beyond, moving, heroes, folk, walks, cars, clouds, ends },
  name,
  t,
  walked,
  { isClose, isNear, isUpright, looksOut, hasAct, inside, state, yoursAt, shop },
) {
  // `walked`: the passers-by have a clock of their own, an act may hurry it; close to a face nobody walks through the
  // picture. `hasAct`: the pavement belongs to the people and things of an act. `yoursAt`: where the visitor's lot is
  // drawn; a wide window shows the next of them too, and the visitor has but one shop
  const walking = isClose
    ? []
    : walks.flatMap(({ along, many, coats, isBeyond }, k) => {
        if (isBeyond ? isNear : hasAct) return [];
        const all = lengthOf(along);
        return Array.from({ length: many }, (_, i) => {
          const p = pointOn(along, (walked * (0.55 + noise(i + k) * 0.25) + ((i + noise(k * 7 + i) * 0.5) * all) / many) % all);
          return place(
            p.s,
            p.y + (noise(i * 3 + k) - 0.5) * 0.3,
            0.1 + Math.abs(Math.sin(walked * 6 + i * 2)) * 0.07,
            p.turn,
            PERSON * (0.92 + noise(i * 5) * 0.14),
            ink(coats[i % coats.length]),
          );
        });
      });
  for (const [id, { house, at }] of Object.entries(shops)) house.put(id === shop && id !== inside ? at : []);
  for (const [id, { room, at }] of Object.entries(insides)) room.put(id === inside ? at : []);
  for (const [name, { thing }] of yours) thing.put(name === state ? [place(yoursAt, 0, 0, 0, 1)] : []);
  for (const one of frames) one.put(isNear ? [] : [HOME]); // the screens themselves are drawn by the page, and only from afar
  for (const { thing, copies } of beyond) thing.put(isNear && !looksOut ? [] : copies); // the park on the visitor's side stands before the street
  moving.people.put([...folk, ...walking]);
  heroes.forEach(({ hero, s, y, z, turn }, i) => hero.put([place(s, y, z, turn + Math.sin(t * 0.45 + i) * 0.2, HERO)]));
  const all = ends[1] - ends[0];
  moving.cars.put(isNear ? [] : cars.map(c => place(ends[0] + ((c.at + walked * 2.6) % all), 6.3, ROAD_TOP, Math.PI, 0.92, c.coat))); // one way, on the visitor's side, so that none hides her
  moving.airship.put(!isUpright ? [place(name.s + name.w / 2 + ROPE + AIRSHIP.long, name.y, name.z + AIRSHIP.up, 0, 1)] : []);
  moving.clouds.put(clouds.map(([s, z], i) => place(s + Math.sin(t * 0.05 + i) * 1.5, -14, z, 0, 1.3, ink('cloud'))));
}

export { FRESH, SCREEN_PIXELS, TAKEN, TO_LET, buildStreet, housesOf, move, paintSheet, shining, shopNear, withoutBadActs };
