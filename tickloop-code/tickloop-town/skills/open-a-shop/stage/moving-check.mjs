import { BUILDS, pointOf, roundAt } from './actors.mjs';
import { BUILDINGS, ROOM, layOut } from './buildings.mjs';
import { PAINT } from './paint.mjs';
import { cross, minus } from './painter.mjs';
import { PUFF } from './stage.mjs';
import { buildStreet, shopNear } from './street.mjs';

/*
 * What goes wrong while an act moves, found by measuring the shapes and not by looking, and without a browser.
 */
const ONE_DEPTH = 0.003,
  SEEN = 0.015,
  THICK = 0.12,
  STEP = 0.1,
  TOUCH = 0.1,
  SKIRT = 0.175,
  GRAIN = 0.05,
  REACH = 5; // units, square units, seconds
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const worldOf = (mesh, move) => {
  const all = [];
  for (let i = 0; i < mesh.length; i += 30) {
    const at = (k, out) => move([0, 1, 2].map(v => mesh[i + k + v] + out * mesh[i + 3 + v])),
      p = [0, 10, 20].map(k => at(k, 0));
    all.push({ p, out: minus(at(0, 0.01), p[0]), paint: mesh[i + 6] });
  }
  return all;
};
const areaOf = all =>
  Math.abs(
    all.reduce((sum, [x, y], i) => {
      const [X, Y] = all[(i + 1) % all.length];
      return sum + x * Y - X * y;
    }, 0),
  ) / 2;
function shared(a, b) {
  // the part two flat triangles have in common
  const way = Math.sign((b[1][0] - b[0][0]) * (b[2][1] - b[0][1]) - (b[1][1] - b[0][1]) * (b[2][0] - b[0][0]));
  let left = a;
  for (let i = 0; i < 3 && left.length; i++) {
    const p = b[i],
      q = b[(i + 1) % 3],
      side = ([x, y]) => way * ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])),
      next = [];
    left.forEach((u, k) => {
      const v = left[(k + 1) % left.length],
        su = side(u),
        sv = side(v);
      if (su >= 0) next.push(u);
      if ((su > 0 && sv < 0) || (su < 0 && sv > 0)) {
        const f = su / (su - sv);
        next.push([u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]);
      }
    });
    left = next;
  }
  return left;
}
/* Faces of two colours that lie at one depth: which of them is seen changes from picture to picture. */
function flickering(faces) {
  const planes = new Map(),
    wrong = new Map();
  for (const face of faces) {
    const n = cross(minus(face.p[1], face.p[0]), minus(face.p[2], face.p[0])),
      long = Math.hypot(...n);
    if (long < 1e-6) continue;
    let m = n.map(v => v / long);
    if ((m.find(v => Math.abs(v) > 0.01) ?? 0) < 0) m = m.map(v => -v);
    const d = dot(m, face.p[0]),
      across = m.reduce((most, v, i) => (Math.abs(v) > Math.abs(m[most]) ? i : most), 0),
      flat = face.p.map(p => p.filter((_, i) => i !== across));
    for (const at of [Math.floor(d / ONE_DEPTH), Math.floor(d / ONE_DEPTH) + 1]) {
      const key = `${m.map(v => v.toFixed(2)).join()} ${at}`;
      if (!planes.has(key)) planes.set(key, []);
      planes.get(key).push({ ...face, m, d, across, flat });
    }
  }
  for (const all of planes.values())
    for (let i = 0; i < all.length; i++)
      for (let k = i + 1; k < all.length; k++) {
        const a = all[i],
          b = all[k];
        if (a.p === b.p || a.paint === b.paint || Math.abs(a.d - b.d) >= ONE_DEPTH || dot(a.out, b.out) < 0 || a.out[1] < -0.009) continue; // two backs that touch are inside, and nobody ever looks from behind the houses
        const both = shared(a.flat, b.flat);
        if (both.length < 3 || areaOf(both) < SEEN) continue;
        const [u, v] = [0, 1].map(i => both.reduce((sum, p) => sum + p[i], 0) / both.length),
          at = [u, v].toSpliced(a.across, 0, a.p[0][a.across]).map(w => Math.round(w * 100) / 100),
          key = `${a.of}/${b.of} ${[a.paint, b.paint].sort()} ${a.m.map(v => v.toFixed(1))}`;
        if (!wrong.has(key))
          wrong.set(key, { of: [a.of, b.of], paints: [a.paint, b.paint], facing: a.m.map(v => +v.toFixed(1)), at: [-at[0], at[1], at[2]], area: 0 });
        wrong.get(key).area += areaOf(both);
      }
  return [...wrong.values()].map(one => ({ ...one, area: +one.area.toFixed(3) })).sort((a, b) => b.area - a.area);
}
/* A board that moves stays in its room and above the ground, and is there in every picture of its turn. */
function strays({ stage, room, floor }) {
  const wrong = []; // upright and turned: it flies past nothing, it stands at a wall
  for (const name of stage.propNames)
    for (let t = 0; t < stage.lasts; t += STEP) {
      const all = stage
        .propAt(name, t)
        .filter(({ thing }) => thing !== PUFF)
        .flatMap(({ thing, pose }) => worldOf(thing.mesh, p => pointOf(pose, p)).flatMap(({ p }) => p));
      if (!all.length) continue;
      const [s, y, z] = [0, 1, 2].map(i => [Math.min(...all.map(p => p[i])), Math.max(...all.map(p => p[i]))]),
        say = what => wrong.push(`${name} at ${t.toFixed(1)} s ${what}`);
      if (
        stage.propAt(name, t).some(({ pose }) => Math.abs(pose[1]) > 0.02 && Math.abs(pose[2]) < 1e-4 && Math.abs(pose[9]) < 1e-4) &&
        y[0] < stage.backOf(name, t) - THICK
      )
        say(`turns ${(stage.backOf(name, t) - y[0]).toFixed(2)} into what is behind it`);
      if (z[0] < -0.06) say(`is ${(-z[0]).toFixed(2)} under the ground`);
      if (!room || -s[1] < room[0] - 0.3 || -s[0] > room[1] + 0.3 || y[0] > ROOM.front || z[0] > ROOM.top) continue;
      if (y[0] < ROOM.back - 0.02) say(`is ${(ROOM.back - y[0]).toFixed(2)} in the wall behind`);
      if (y[1] > ROOM.front && y[0] < ROOM.front - 0.3) say(`stands ${(y[1] - ROOM.front).toFixed(2)} out of the room`);
      if (z[1] > ROOM.top + 0.02 && y[0] < ROOM.front) say(`is ${(z[1] - ROOM.top).toFixed(2)} in the ceiling`);
      if (z[0] < floor - 0.06) say(`is ${(floor - z[0]).toFixed(2)} in the floor`);
    }
  return wrong;
}
/*
 * Nobody stands in a table, in a wall or in somebody else. A body is as round as its coat; legs, arms and what lies
 * against the coat may touch, and who sits touches the seat. `solidAt(beat, t)`: the faces that stand there at that
 * time, each with what it is a face `of`. `middle`: where the act counts from, along the street.
 */
function crowded({ stage, solidAt, middle }) {
  const wrong = new Map();
  const pointsOf = ({ p: [a, b, c] }) => {
    const many = Math.min(60, Math.ceil(Math.max(Math.hypot(...minus(b, a)), Math.hypot(...minus(c, a)), Math.hypot(...minus(c, b))) / GRAIN)),
      all = [];
    for (let i = 0; i <= many; i++) for (let k = 0; k <= many - i; k++) all.push(a.map((v, w) => v + ((b[w] - v) * i) / many + ((c[w] - v) * k) / many));
    return all;
  };
  const say = (beat, name, what, deep) => {
    const key = `${beat.name}: ${name} ${what}`;
    if (!(wrong.get(key) >= deep)) wrong.set(key, deep);
  };
  for (const beat of stage.beats) {
    for (const share of [0.05, 0.5, 0.95]) {
      const t = beat.start + beat.seconds * share,
        solid = solidAt(beat, t),
        view = stage.view(t, 960, 567),
        here = stage.bodiesAt(t).filter(({ at: [s] }) => Math.abs(s - view.ear) < REACH);
      for (const {
        name,
        at: [s, y, z],
        tall,
        build,
      } of here) {
        const wide = Math.max(...BUILDS[build].map(([r]) => r)) * tall;
        let deep = 0,
          what,
          where;
        for (const face of solid) {
          const [x, Y, Z] = [0, 1, 2].map(i => [Math.min(...face.p.map(p => p[i])), Math.max(...face.p.map(p => p[i]))]);
          if (x[0] > -s + wide || x[1] < -s - wide || Y[0] > y + wide || Y[1] < y - wide || Z[0] > z + tall * 0.6 || Z[1] < z + tall * 0.15) continue;
          for (const [a, b, c] of pointsOf(face)) {
            const h = (c - z) / tall,
              into = h > SKIRT && roundAt(build, h) * tall - Math.hypot(a + s, b - y);
            if (into > deep) {
              deep = into;
              what = face.of;
              where = [-a - middle, b, c];
            }
          }
        }
        if (deep > TOUCH) say(beat, name, `stands in ${what} at ${where.map(v => v.toFixed(2)).join(', ')}`, deep);
        for (const other of here)
          if (other.name > name) {
            const near = Math.hypot(other.at[0] - s, other.at[1] - y),
              both = roundAt(build, 0.32) * tall + roundAt(other.build, 0.32) * other.tall - near;
            if (both > TOUCH) say(beat, name, `stands in ${other.name}`, both);
          }
      }
    }
  }
  return [...wrong].map(([what, deep]) => `${what}, ${deep.toFixed(2)} deep`);
}

const NEAR = 9, // units to each side of the middle of a lot, where faces are compared
  LATE_IN_A_BEAT = 0.9, // the part of a beat after which what it brings has come
  LOW = 2; // units: what hangs higher stands in nobody's way
/* The visitor has no shop here: their lot keeps its place and stays empty. */
const NO_SHOP = { mention: () => null };
/* All faces of a thing, at each of its places. */
function facesOf(thing, isWanted = () => true) {
  const all = [];
  for (let i = 0; i < thing.places.length; i += 7) {
    const [x, y, z, turn, size] = thing.places.subarray(i, i + 7),
      c = Math.cos(turn) * size,
      n = Math.sin(turn) * size;
    if (isWanted(x)) all.push(...worldOf(thing.mesh, p => [p[0] * c - p[1] * n + x, p[0] * n + p[1] * c + y, p[2] * size + z]));
  }
  return all;
}
const facesOfPart = ({ thing, pose }) => worldOf(thing.mesh, p => pointOf(pose, p));

/** What is wrong in the acts of a street (town.mjs) while they play, each as a sentence; none: `[]`. `only`: the id of one lot. */
export function movingFaults(street, only) {
  const plan = layOut(street.lots, street.yours.vacant, street.runs),
    built = buildStreet({ ...street, plan: { ...plan, yours: [] } }, NO_SHOP),
    passing = new Set(Object.values(built.moving)),
    standing = built.things.filter(thing => !passing.has(thing));
  return street.lots.flatMap((lot, i) => {
    if (only && lot.id !== only) return [];
    const stage = built.stages[lot.id],
      { s } = plan.lots[i],
      middle = plan.lots[street.lots.findIndex(({ id }) => id === (lot.act.stands ?? lot.id))].s,
      { room } = BUILDINGS[lot.building][lot.state];
    return [
      ...misplaced(lot, street.lots, plan),
      ...flickers({ stage, s, standing, inside: built.insides[lot.id] }),
      ...strays({ stage, room: room && [s + room[0], s + room[1]], floor: ROOM.floor }),
      ...crowded({ stage, middle, solidAt: solidOf({ built, stage, standing, before: street.lots.slice(0, i).filter(({ id }) => !(id in built.shops) || id === shopNear(lot)) }) }),
    ].map(what => `${lot.id}: ${what}`);
  });
}
/* An act may play before another house: it counts on where that house stands. */
function misplaced({ id, act }, lots, plan) {
  const placeOf = one => plan.lots[lots.findIndex(lot => lot.id === one)].s,
    EXACT = 0.01; // units
  return Object.entries(act.beside ?? {}).flatMap(([other, far]) => {
    const real = placeOf(other) - placeOf(id);
    return Math.abs(real - far) < EXACT ? [] : [`"${other}" stands ${real.toFixed(2)} away, not ${far}`];
  });
}
function flickers({ stage, s, standing, inside }) {
  const found = new Map(),
    isNear = x => Math.abs(x + s) < NEAR,
    still = [...standing, ...(inside ? [inside.room] : [])].flatMap((thing, k) => facesOf(thing, isNear).map(face => ({ ...face, of: `thing ${k}` })));
  for (const beat of stage.beats) {
    const t = beat.start + beat.seconds * LATE_IN_A_BEAT,
      props = stage.propNames.flatMap(name => stage.propAt(name, t).flatMap(part => facesOfPart(part).map(face => ({ ...face, of: name }))));
    for (const { of, paints, facing, at, area } of flickering([...still, ...props])) {
      const key = `${of} ${paints} ${facing}`;
      if (!found.has(key))
        found.set(
          key,
          `${beat.name}: ${of.join(' and ')} lie at one depth, ${paints.map(p => PAINT[p] ?? p).join(' on ')}, facing ${facing}, at ${at}, ${area}`,
        );
    }
  }
  return [...found.values()];
}
/*
 * What somebody can stand in: the street, the room the beat looks into, and what this act and those before have left
 * there.
 */
function solidOf({ built, stage, standing, before }) {
  const rooms = new Set(Object.values(built.insides).map(({ room }) => room)),
    named = (faces, of) => faces.map(face => ({ ...face, of })),
    facesOfParts = parts => parts.filter(({ thing }) => thing !== PUFF).flatMap(facesOfPart),
    left = before.flatMap(({ id }) => named(facesOfParts(built.stages[id].scenery(built.stages[id].lasts, true)), `what "${id}" left there`)),
    known = new Map();
  const street = inside => {
    if (known.has(inside)) return known.get(inside);
    const { room, at } = built.insides[inside] ?? {},
      house = built.shops[inside]?.house;
    room?.put(at);
    const faces = standing
      .filter(thing => thing !== house && (thing === room || !rooms.has(thing)))
      .flatMap(thing => named(facesOf(thing), thing === room ? 'the room' : 'the street or a house'))
      .filter(({ p }) => Math.min(...p.map(v => v[2])) < LOW);
    room?.put([]);
    known.set(inside, faces);
    return faces;
  };
  return ({ inside }, t) => [...street(inside), ...left, ...stage.propNames.flatMap(name => named(facesOfParts(stage.propAt(name, t)), `the thing "${name}"`))];
}
