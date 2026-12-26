import { TINTED, ink, noise } from './paint.mjs';
import { Shape } from './shape.mjs';

/*
 * The model, with no page behind it: names.mjs reads the names of the houses and their states out of this file, the
 * street is drawn from it.
 * A place on the street is `s`, to the right as the visitor sees it; y comes towards the visitor, z is up. One unit is
 * about 1.2 metres.
 * The painter's own x runs to the left, so every helper here turns `s` round. A lot is drawn round its own middle, s =
 * 0, and set down on the street afterwards.
 */
/*
 * Pictures and words in the scene lie together on one sheet. The part of a name before the dash is its kind; a kind has
 * one size, in pixels, and words of it one look: back, front, height of the letters.
 */
const KINDS = {
  sign: [1200, 400],
  poster: [400, 600],
  board: [640, 360],
  rent: [400, 260],
  office: [420, 100],
  gate: [420, 100],
  lane: [420, 100],
  door: [260, 100],
  tile: [200, 200],
  slip: [360, 120],
  stamp: [480, 200],
  blade: [300, 600],
  roof: [720, 160],
  mine: [1024, 1024],
  bill: [330, 200],
  owed: [330, 200],
  saved: [330, 200],
  goal: [400, 120],
  head: [900, 110],
  earns: [560, 172],
  loses: [560, 172],
  counted: [560, 92],
  loss: [560, 96],
  gain: [560, 96],
  card: [240, 96],
  permit: [720, 288],
  chain: [300, 96],
  date: [240, 110],
  tag: [300, 110],
  word: [240, 110],
  share: [320, 84],
  line: [760, 100],
  title: [400, 120],
  year: [260, 84],
};
const LETTERING = {
  sign: ['#1f5142', '#fff0d2', 190],
  rent: ['#d8402f', '#ffffff', 170],
  office: ['#33507f', '#ffffff', 74],
  gate: ['#b34a38', '#ffffff', 74],
  lane: ['#4a2f22', '#ffd98a', 74],
  door: ['#33507f', '#ffffff', 74],
  tile: ['#ffffff', '#2b3350', 88],
  slip: ['#fff8e6', '#2b3350', 64],
  stamp: ['#fff4f0', '#c8321f', 104],
  loss: ['#c8321f', '#ffffff', 60],
  gain: ['#1f7a54', '#ffffff', 60],
  earns: ['#1f7a54', '#ffffff', 78],
  loses: ['#c8321f', '#ffffff', 78],
  counted: ['#1f7a54', '#ffffff', 78],
  goal: ['#ffffff', '#1d2b4f', 96],
  head: ['#ffffff', '#1d2b4f', 74],
  card: ['#fff8e6', '#2b3350', 58],
  permit: ['#fff8e6', '#2b3350', 174],
  chain: ['#ffffff', '#2b3350', 56],
  date: ['#ffffff', '#c8321f', 76],
  tag: ['#ffd35c', '#2b3350', 62],
  word: ['#fffdf6', '#2b3350', 84],
  share: ['#fffdf6', '#2b3350', 58],
  line: ['#fffdf6', '#2b3350', 66],
  title: ['#fff8e6', '#2b3350', 76],
  year: ['#fff8e6', '#c8321f', 56],
};
class Street extends Shape {
  constructor(art = {}) {
    super();
    this.places = art;
  } // `art`: where on the sheet each picture lies, from 0 to 1
  has(name) {
    return name in this.places;
  }
  block(s, y, z, w, d, h, paint) {
    return this.box(-s - w / 2, y, z, w, d, h, ink(paint));
  } // s is its middle, y its back
  pane(s, z, w, h, y, paint, lit = 0) {
    return this.front(-s - w / 2, z, -s + w / 2, z + h, y, ink(paint), lit);
  }
  art(s, z, w, h, y, name, lit = 0) {
    const [l, t, r, b] = this.places[name],
      L = -s + w / 2,
      R = -s - w / 2,
      n = [
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
      ],
      p = ink('art');
    this.tri([L, y, z], [R, y, z], [R, y, z + h], n, p, lit, [
      [l, b],
      [r, b],
      [r, t],
    ]);
    this.tri([L, y, z], [R, y, z + h], [L, y, z + h], n, p, lit, [
      [l, b],
      [r, t],
      [l, t],
    ]);
    return this;
  }
  rows(s, y, z, w, d, h, across, deep, floors, chance) {
    return this.windows(-s - w / 2, y, z, w, d, h, across, deep, floors, chance);
  }
}
const FRONT = 0.9; // where the shop fronts stand; the pavement begins here
const KERB = 3.1,
  ROAD_END = 7.1,
  FAR_KERB = 8.6;
const ROAD_TOP = 0.04; // how high the road lies; the pavement beside it is at 0.1
const ROOF = 2.9,
  FOOT = 3.2; // every house on a lot is this high; the big screen begins above it
const ROOM = { back: -1.5, front: 0.6, floor: 0.3, top: 2.6 }; // a lit room, open to the street; its two sides are the lot's own (`room`)
const tower = (g, s, y, w, d, h, paint, n, m, floors, chance = 0.6) =>
  g
    .block(s, y, 0, w, d, h, paint)
    .rows(s, y, 0.3, w, d, h - 0.5, n, m, floors, chance)
    .block(s, y - 0.08, h, w + 0.16, d + 0.16, 0.2, 'white');

/* ---------- The shop, as its story goes: to let, taken, its sign up, the opening, customers ---------- */
const toLet = (g, s, z = 0.62, w = 1.5) =>
  g.block(s, FRONT + 0.04, z - 0.06, w + 0.12, 0.05, w * 0.65 + 0.12, 'white').art(s, z, w, w * 0.65, FRONT + 0.1, 'rent');
const emptyRoom = (g, s, w, h, frame) => {
  g.block(s, FRONT - 0.04, 0.1, w, 0.07, h, frame).pane(s, 0.22, w - 0.24, h - 0.24, FRONT + 0.035, 'empty');
  for (const k of [-0.17, 0.17]) g.block(s + k * w, FRONT - 0.01, 0.22, 0.06, 0.06, h - 0.24, frame);
  return g;
};
/* Three empty fronts, each of its own neighbourhood, and the gate between the first two. */
function threeFronts(g, { wall, trim }) {
  g.block(-3.5, -1, 0, 3, 1.9, 2.5, 'blue').block(-3.5, -1.05, 2.5, 3.1, 2.05, 0.12, 'white').block(-3.5, FRONT, 1.86, 2.9, 0.5, 0.08, 'white');
  emptyRoom(g, -3.5, 2.6, 1.66, 'white');
  toLet(g, -3.5);
  g.art(-3.5, 2, 1.9, 0.45, FRONT + 0.03, 'office'); // glass, steel and a flat canopy
  for (const s of [-1.85, -0.35])
    g.block(s, 0.4, 0, 0.42, 0.51, 2.15, 'brick').block(s, 0.34, 2.15, 0.54, 0.62, 0.14, 'white').ball(-s, 0.65, 2.45, 0.17, ink('white'), 1, 8);
  g.block(-1.1, 0.5, 1.62, 1.2, 0.3, 0.46, 'brick').art(-1.1, 1.66, 1.18, 0.3, 0.82, 'gate').block(-1.1, -0.95, 0, 1.1, 0.05, 1.6, 'dark');
  g.block(1.3, -1, 0, 3, 1.9, 2.38, wall).block(1.3, -1.05, 2.38, 3.1, 2.05, 0.12, trim);
  emptyRoom(g, 1.3, 2.6, 1.8, 'white'); // the one she takes, in the colours it keeps; its sign to let is a thing of act 1
  g.block(4.25, -1, 0, 2.5, 1.9, 1.95, 'white').gable(-5.5, -1, 1.95, 2.5, 1.9, 0.62, ink('roof'), 0.16);
  emptyRoom(g, 4.25, 2, 1.2, 'trunk');
  toLet(g, 4.25, 0.3, 1.25);
  g.block(4.25, FRONT, 1.3, 1.4, 0.08, 0.38, 'trunk').art(4.25, 1.33, 1.3, 0.31, FRONT + 0.09, 'lane'); // white walls, black tiles, stepped gables, red lanterns
  for (const s of [2.96, 5.54])
    g.block(s, -1.05, 0, 0.14, 2.05, 2.15, 'white')
      .block(s, -0.7, 2.15, 0.14, 1.35, 0.35, 'white')
      .block(s, -0.35, 2.5, 0.14, 0.65, 0.32, 'white')
      .block(s, -0.4, 2.82, 0.24, 0.75, 0.1, 'roof')
      .block(s, -0.75, 2.5, 0.24, 0.4, 0.08, 'roof')
      .block(s, 0.3, 2.5, 0.24, 0.4, 0.08, 'roof')
      .block(s, 0.64, 2.15, 0.24, 0.4, 0.08, 'roof');
  for (const s of [3.35, 5.15]) g.ball(-s, FRONT + 0.3, 1.52, 0.17, ink('red'), 1.15, 10).block(s, FRONT + 0.28, 1.7, 0.03, 0.03, 0.2, 'dark');
  for (let i = 0; i < 6; i++) g.block(4.5 + i * 0.45, KERB + 0.15, ROAD_TOP, 0.25, ROAD_END - KERB - 0.3, 0.016, 'line'); // the crossing the students take
}
const shopWall = (g, wall, trim) => {
  g.block(0, -1.2, 0, 8, 2.1, ROOF, wall).block(0, -1.26, ROOF, 8.14, 2.22, 0.12, trim).block(0, FRONT, 0, 8, 0.05, 0.25, 'trunk');
  for (const k of [-3, 0, 3]) g.block(k, -0.3, ROOF, 0.16, 0.16, 0.4, 'dark');
};
const shopDoor = (g, s, paint) =>
  g
    .block(s, FRONT, 0.1, 0.96, 0.08, 2.05, paint)
    .pane(s, 0.5, 0.66, 1.5, FRONT + 0.1, 'glass', 1)
    .block(s + 0.36, FRONT + 0.1, 1, 0.05, 0.06, 0.22, 'sun');
const ladder = (g, s) => {
  for (const k of [-0.2, 0.2]) g.block(s + k, FRONT + 0.3, 0.1, 0.06, 0.06, 2.5, 'trunk');
  for (let z = 0.4; z < 2.5; z += 0.36) g.block(s, FRONT + 0.3, z, 0.4, 0.05, 0.05, 'trunk');
};
const tins = (g, paints) => {
  for (const [s, paint] of paints)
    g.lathe(
      -s,
      FRONT + 0.75,
      [
        [0.15, 0.1],
        [0.17, 0.42],
        [0.13, 0.42],
        [0.13, 0.38],
        [0, 0.38],
      ],
      ink(paint),
      10,
    );
};
/* Hers now: paper on the windows, a blank where the sign will be, what the bills are for standing about. */
function takenShop(g, { wall, trim }) {
  shopWall(g, wall, trim);
  shopDoor(g, 0.5, trim);
  for (const s of [-2.9, -1.3])
    g.block(s, FRONT, 0.5, 1.5, 0.08, 1.4, 'white')
      .pane(s, 0.6, 1.3, 1.2, FRONT + 0.1, 'cream')
      .block(s, FRONT + 0.1, 1.16, 1.3, 0.01, 0.05, 'sun');
  g.block(2.6, FRONT, 0.5, 2.4, 0.08, 1.4, 'white')
    .pane(2.6, 0.6, 2.2, 1.2, FRONT + 0.1, 'cream')
    .block(1.95, FRONT + 0.1, 0.6, 0.05, 0.01, 1.2, 'sun')
    .block(3.2, FRONT + 0.1, 0.6, 0.05, 0.01, 1.2, 'sun');
  g.block(-2.1, FRONT, 2.1, 3.2, 0.08, 0.62, 'white').pane(-2.1, 2.17, 3.06, 0.48, FRONT + 0.1, 'empty');
  g.block(2.6, FRONT + 0.1, 0.92, 0.92, 0.04, 0.62, 'white').art(2.6, 0.96, 0.84, 0.546, FRONT + 0.16, 'rent');
  ladder(g, -3.52);
  g.block(3.45, FRONT + 0.5, 0.1, 0.8, 0.7, 0.66, 'trunk')
    .block(3.45, FRONT + 0.49, 0.34, 0.82, 0.72, 0.1, 'cream')
    .block(3.3, FRONT + 0.55, 0.76, 0.56, 0.5, 0.44, 'trunk')
    .block(3.3, FRONT + 0.54, 0.92, 0.58, 0.52, 0.08, 'cream'); // the machine and the grinder, still in their boxes
  tins(g, [
    [2.35, 'cafe'],
    [2.72, 'sun'],
  ]);
  g.block(-1.75, FRONT + 0.85, 0.82, 1.5, 0.7, 0.07, 'cream');
  for (const k of [-2.4, -1.1]) g.block(k, FRONT + 0.95, 0.1, 0.08, 0.5, 0.72, 'trunk'); // a door on trestles, for the bills
  for (let i = 0; i < 5; i++) g.block(-2.15 + noise(i) * 0.12, FRONT + 1.05 + noise(i + 9) * 0.1, 0.89 + i * 0.02, 0.4, 0.3, 0.015, i % 2 ? 'white' : 'empty');
  g.block(-1.45, FRONT + 1.12, 0.89, 0.26, 0.34, 0.05, 'dark').block(-1.45, FRONT + 1.16, 0.94, 0.2, 0.08, 0.01, 'glass');
}
const SIGN = { s: -1.95, z: 1.42, wide: 3.72, high: 1.24 }; // 3 : 1, as its maker was told; above the heads of those who stand before it
/* Everything on it is the work itself; a shop without a painted sign has its name there. */
function signedShop(g, { wall, trim }, isLit = 0, hasWorks = true) {
  // act 3 begins before there are works, and brings them itself
  shopWall(g, wall, trim);
  if (hasWorks)
    g.block(SIGN.s, FRONT, SIGN.z - 0.04, SIGN.wide + 0.1, 0.12, SIGN.high + 0.1, 'trunk').art(SIGN.s, SIGN.z, SIGN.wide, SIGN.high, FRONT + 0.13, 'sign');
  else g.block(SIGN.s, FRONT, SIGN.z - 0.04, SIGN.wide + 0.1, 0.04, SIGN.high + 0.1, 'leaf2').pane(SIGN.s, SIGN.z, SIGN.wide, SIGN.high, FRONT + 0.05, wall);
  g.block(-1.95, FRONT + 0.06, 0.1, 3.5, 0.42, 0.36, 'trunk');
  for (let i = 0; i < 11; i++) g.ball(3.5 - i * 0.31, FRONT + 0.27, 0.52, 0.17, ink(i % 3 ? 'leaf' : 'leaf2'), 0.9, 8);
  shopDoor(g, 0.55, trim);
  if (hasWorks)
    for (const [i, name] of ['poster-1', 'poster-2'].entries())
      if (g.has(name)) {
        const at = 1.72 + i * 0.88;
        g.block(at, FRONT, 0.72, 0.82, 0.05, 1.2, 'white')
          .art(at, 0.76, 0.747, 1.12, FRONT + 0.06, name)
          .block(at, FRONT, 2.14, 0.3, 0.3, 0.08, 'dark')
          .block(at, FRONT + 0.1, 2.1, 0.2, 0.16, 0.04, 'lamp');
      }
  if (hasWorks && g.has('poster-3'))
    g.block(3.2, FRONT + 0.95, 0.1, 0.07, 0.07, 1.1, 'trunk')
      .block(3.92, FRONT + 0.95, 0.1, 0.07, 0.07, 1.1, 'trunk')
      .block(3.56, FRONT + 0.96, 0.2, 0.8, 0.06, 1.02, 'trunk')
      .art(3.56, 0.22, 0.66, 0.98, FRONT + 1.03, 'poster-3'); // it names all six drinks: her menu
  if (isLit) for (let i = 0; i < 9; i++) g.ball(3.9 - i * 0.975, FRONT + 0.2, ROOF - 0.1, 0.08, ink('lamp'), 1, 6);
}
const flowerStand = (g, s, y) => {
  g.lathe(
    -s,
    y,
    [
      [0.2, 0.1],
      [0.05, 0.16],
      [0.05, 0.75],
      [0.24, 0.95],
    ],
    ink('trunk'),
    8,
  ).block(s, y + 0.2, 0.55, 0.3, 0.02, 0.34, 'red');
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = 0.1 + 0.2 * noise(i + s);
    g.ball(-s + Math.cos(a) * r, y + Math.sin(a) * r, 1.05 + noise(i * 3 + s) * 0.34, 0.13, ink(['pink', 'sun', 'red', 'white', 'leaf'][i % 5]), 1, 6);
  }
};
/* A thin line from one point of the front to the next, for what hangs on it. */
const CORD = 0.022;
const cord = (g, points) => {
  for (let i = 1; i < points.length; i++) {
    const [s, y, z] = points[i - 1],
      [S, Y, Z] = points[i],
      n = [0, 1, 0];
    g.quad([-s, y, z - CORD], [-S, Y, Z - CORD], [-S, Y, Z], [-s, y, z], n, ink('dark'));
  }
};
const flagAt = i => [-3.8 + i * 0.4, FRONT + 0.235, ROOF - 0.02 - Math.sin(((i / 19) * Math.PI * 3) % Math.PI) * 0.22],
  leadAt = i => [3.9 - i * 0.78, FRONT + 0.2, ROOF - 0.1 - 0.09 * (i % 2)];
const flags = g => {
  cord(
    g,
    Array.from({ length: 20 }, (_, i) => flagAt(i)),
  );
  for (let i = 0; i < 20; i++) {
    const [s, , z] = flagAt(i);
    g.tri(
      [-s + 0.15, FRONT + 0.24, z],
      [-s - 0.15, FRONT + 0.24, z],
      [-s, FRONT + 0.24, z - 0.3],
      [
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
      ],
      ink(['sun', 'pink', 'blue', 'coral', 'leaf'][i % 5]),
    );
  }
};
const cafeTable = (
  g,
  s,
  y,
  stools = [
    [-0.62, 0],
    [0.62, 0],
  ],
  isLaid = true,
) => {
  g.lathe(
    -s,
    y,
    [
      [0.05, 0.1],
      [0.05, 0.72],
      [0.36, 0.74],
      [0.36, 0.8],
      [0, 0.8],
    ],
    ink('cream'),
    12,
  );
  if (isLaid)
    g.lathe(
      -s + 0.1,
      y + 0.05,
      [
        [0.06, 0.8],
        [0.08, 0.93],
        [0, 0.92],
      ],
      ink('white'),
      8,
    );
  for (const [k, back] of stools)
    g.lathe(
      -s - k,
      y - back,
      [
        [0.16, 0.1],
        [0.16, 0.42],
        [0.2, 0.46],
        [0, 0.46],
      ],
      ink('trunk'),
      8,
    );
};

/*
 * Inside the shop, seen as a doll's house is: the act takes the front away. Four tables, as its sales say; at the
 * innermost sits who has not ordered yet, with their back to the street. The lamps hang on a beam.
 */
const BAR = { s: -1.95, y: -2.35, wide: 3.5, high: 1, metronome: -0.72 },
  TABLES = [
    [1.15, -0.45],
    [3, -0.3, undefined, false],
    [1.35, -2.2],
    [
      3.1,
      -2.2,
      [
        [0, -0.67],
        [0.62, 0],
      ],
      false,
    ],
  ],
  INSIDE_LAMPS = [
    [-2.9, -1.5, 2.2],
    [-1, -1.5, 2.2],
    [1.25, -1.5, 2.2],
    [3.05, -1.5, 2.2],
  ];
/*
 * What was made in the acts before hangs on the wall: where, how wide and how high. The act whose
 * house this is brings the pictures in its `art`, as `wall-<name>`.
 */
const WALL = {
  site: [1.02, 2.3, 0.95, 0.475],
  money: [1.02, 1.74, 0.95, 0.475],
  launch: [2.2, 2.46, 0.95, 0.475],
  lessons: [3.3, 2.3, 0.95, 0.534],
  film: [3.62, 1.28, 0.5, 0.89],
  brief: [1.02, 1.18, 0.95, 0.475],
};
function shopInside(g) {
  g.block(0, -3.4, 0, 8, 4.35, 0.112, 'trunk')
    .block(0, -3.5, 0, 8.1, 0.12, 3.05, 'cream')
    .block(0, -3.38, 0.1, 7.8, 0.03, 0.85, 'leaf2')
    .block(0, -3.38, 0.95, 7.8, 0.06, 0.05, 'white');
  for (const s of [-3.98, 3.98]) g.block(s, -3.4, 0, 0.12, 4.35, 3.05, 'cream').block(s - Math.sign(s) * 0.07, -3.38, 0.1, 0.03, 4.3, 0.85, 'leaf2');
  for (const z of [1.45, 1.95]) {
    g.block(-2.3, -3.38, z, 2.8, 0.3, 0.06, 'trunk');
    for (let i = 0; i < 9; i++) {
      const s = -3.5 + i * 0.3;
      if (noise(i + z * 7) > 0.25)
        g.lathe(
          -s,
          -3.22,
          [
            [0.07, z + 0.06],
            [0.095, z + 0.24],
            [0.08, z + 0.24],
            [0, z + 0.1],
          ],
          ink(['white', 'white', 'leaf', 'sun'][Math.floor(noise(i * 3 + z) * 4)]),
          10,
        );
    }
  }
  if (g.has('poster-3')) g.block(0.02, -3.37, 1.16, 0.86, 0.04, 1.24, 'trunk').art(0.02, 1.2, 0.78, 1.16, -3.32, 'poster-3');
  if (g.has('poster-1')) g.block(2.2, -3.37, 1.2, 0.8, 0.04, 1.14, 'white').art(2.2, 1.24, 0.72, 1.08, -3.32, 'poster-1');
  for (const [act, [s, z, wide, high]] of Object.entries(WALL))
    if (g.has(`wall-${act}`)) g.block(s, -3.37, z - 0.04, wide + 0.08, 0.04, high + 0.08, 'white').art(s, z, wide, high, -3.32, `wall-${act}`);
  if (g.has('wall-launch'))
    g.block(BAR.s + 0.95, BAR.y + 0.1, BAR.high + 0.07, 0.34, 0.05, 0.24, 'dark').pane(BAR.s + 0.95, BAR.high + 0.1, 0.28, 0.18, BAR.y + 0.16, 'lamp'); // her telephone, still lit
  g.block(BAR.s, BAR.y, 0.1, BAR.wide, 0.62, BAR.high - 0.1, 'leaf').block(BAR.s, BAR.y - 0.04, BAR.high, BAR.wide + 0.12, 0.74, 0.07, 'cafe');
  for (let i = 0; i < 6; i++) g.block(BAR.s - BAR.wide / 2 + 0.3 + i * 0.58, BAR.y + 0.62, 0.2, 0.46, 0.02, 0.68, 'leaf2');
  g.block(-3.1, BAR.y + 0.08, BAR.high + 0.07, 0.78, 0.46, 0.5, 'grey')
    .block(-3.1, BAR.y + 0.1, BAR.high + 0.57, 0.84, 0.44, 0.06, 'white')
    .block(-3.1, BAR.y + 0.54, BAR.high + 0.3, 0.5, 0.1, 0.08, 'dark')
    .pane(-3.32, BAR.high + 0.44, 0.08, 0.06, BAR.y + 0.55, 'red')
    .pane(-2.9, BAR.high + 0.44, 0.08, 0.06, BAR.y + 0.55, 'lamp');
  for (const s of [-2.45, -2.25])
    g.lathe(
      -s,
      BAR.y + 0.3,
      [
        [0.06, BAR.high + 0.07],
        [0.09, BAR.high + 0.22],
        [0, BAR.high + 0.2],
      ],
      ink('white'),
      10,
    );
  for (const table of TABLES) cafeTable(g, ...table);
  g.block(0, -1.54, 2.93, 7.9, 0.08, 0.1, 'trunk');
  for (const [s, y, z] of INSIDE_LAMPS)
    g.block(s, y - 0.01, z + 0.15, 0.02, 0.02, 2.94 - z - 0.15, 'dark')
      .lathe(
        -s,
        y,
        [
          [0.24, z - 0.02],
          [0.1, z + 0.18],
          [0, z + 0.2],
        ],
        ink('leaf'),
        14,
      )
      .ball(-s, y, z, 0.1, ink('lamp'), 1, 10);
}
/* What an act brings to the street of its own accord, each round its own middle. */
const LEADS = 11;
const DRESSING = {
  flags,
  crate: g => g.block(0, -0.3, 0, 0.78, 0.56, 0.3, 'cafe').block(0, -0.3, 0.3, 0.82, 0.6, 0.04, 'trunk'),
  flowers: g => {
    for (const s of [-3.85, 1.2]) flowerStand(g, s, FRONT + 0.62);
  },
  lights: g => {
    cord(
      g,
      Array.from({ length: LEADS }, (_, i) => {
        const [s, y, z] = leadAt(i);
        return [s, y, z + 0.07];
      }).reverse(),
    );
    for (let i = 0; i < LEADS; i++) {
      const [s, y, z] = leadAt(i);
      g.ball(s, y, z, 0.08, ink('lamp'), 1, 8);
    }
  },
  bird: g => {
    g.ball(0, 0, 0.15, 0.1, ink('blue'), 0.9, 12)
      .ball(-0.07, 0.02, 0.27, 0.068, ink('blue'), 1, 12)
      .block(0.17, 0.015, 0.27, 0.06, 0.02, 0.02, 'sun')
      .block(-0.14, -0.03, 0.16, 0.14, 0.06, 0.03, 'roof');
    for (const k of [-0.03, 0.03]) g.block(k, 0.02, 0, 0.012, 0.012, 0.08, 'dark');
    g.block(0.1, 0.08, 0.28, 0.015, 0.01, 0.015, 'dark');
  },
};

/* ---------- The rooms: open to the street, lit, a board on the wall with a page of the work ---------- */
function room(g, [left, right], [from, to], { wall, trim }) {
  const { back, front, floor, top } = ROOM,
    middle = (left + right) / 2,
    wide = right - left,
    deep = front - back,
    all = to - from,
    at = (from + to) / 2;
  g.block(at, -3.4, 0, all, back + 3.4, top, wall)
    .block(at, back, 0, all, deep, floor, wall)
    .block((from + left) / 2, back, floor, left - from, deep, top - floor, wall)
    .block((right + to) / 2, back, floor, to - right, deep, top - floor, wall);
  g.block(at, -3.4, top, all, front + 3.4, ROOF - top, wall)
    .block(at, -3.45, ROOF, all + 0.1, front + 3.55, 0.12, trim)
    .block(at, front, top - 0.02, all, 0.1, 0.16, trim)
    .block(middle, back, floor, wide, deep, 0.02, 'trunk')
    .block(middle, front - 0.06, floor - 0.08, wide + 0.24, 0.2, 0.106, 'white');
  for (const s of [left - 0.044, right + 0.044]) g.block(s, front - 0.02, floor, 0.1, 0.08, top - floor + 0.01, 'white');
  for (const k of [0.25, 0.75]) g.block(left + wide * k, -0.5, top - 0.1, 0.9, 0.16, 0.05, 'lamp');
  for (const k of [-3, 0, 3]) g.block(at + k * 0.9, -0.3, ROOF, 0.16, 0.16, 0.4, 'dark');
}
/** The finished work on the wall; in half a shop it may not be there yet, and the board stays dark. */
function board(g, s, wide) {
  const tall = (wide * 9) / 16;
  g.block(s, ROOM.back + 0.02, 0.62, wide + 0.14, 0.06, tall + 0.14, 'dark');
  if (g.has('board')) g.art(s, 0.69, wide, tall, ROOM.back + 0.1, 'board');
}
const desk = (g, s, y, wide) => {
  g.block(s, y, ROOM.floor + 0.52, wide, 0.62, 0.07, 'trunk');
  for (const k of [-1, 1]) g.block(s + k * (wide / 2 - 0.1), y + 0.05, ROOM.floor, 0.08, 0.5, 0.52, 'trunk');
};
const papers = (g, s, y, many, z = ROOM.floor + 0.59) => {
  for (let i = 0; i < many; i++)
    g.block(s + (noise(i) - 0.5) * 0.07, y + (noise(i + 20) - 0.5) * 0.05, z + i * 0.026, 0.44, 0.34, 0.02, i % 4 === 3 ? 'empty' : 'white');
};
function classroom(g, look, hasAct) {
  // an act brings what is on the board, and the hands of the clock
  room(g, [-3.9, 2.8], [-4.5, 3.4], look);
  if (!hasAct) board(g, -2.1, 3);
  desk(g, 1.35, -0.35, 1.7);
  papers(g, 0.85, -0.2, 11);
  g.pane(0.85, ROOM.floor + 0.8, 0.2, 0.035, 0.15, 'red');
  g.block(4, -0.4, 0, 1.1, 1.1, 5.9, look.trim)
    .lathe(
      -4,
      0.15,
      [
        [0.9, 5.9],
        [0, 7.1],
      ],
      ink('roof'),
      4,
    )
    .dial(-4, 0.72, 5.2, 0.37, ink('white'))
    .dial(-4, 0.73, 5.2, 0.045, ink('dark'));
  if (!hasAct) g.block(4, 0.73, 5.2, 0.045, 0.02, 0.28, 'dark').block(4.09, 0.73, 5.18, 0.22, 0.02, 0.045, 'dark'); // the clock tower with the door
  g.pane(4, 0.1, 0.7, 1.5, 0.72, 'trunk').block(4, 0.7, 1.8, 1.02, 0.06, 0.42, 'white');
  if (g.has('door')) g.art(4, 1.845, 0.86, 0.33, 0.77, 'door');
}
function studio(g, look) {
  room(g, [-3.4, 3.4], [-4, 4], look);
  board(g, -1.95, 2.6);
  g.block(1.9, ROOM.back + 0.04, ROOM.floor, 2.3, 0.04, 2.05, 'pink')
    .block(1.9, ROOM.back + 0.06, ROOM.floor + 0.01, 2.3, 1.2, 0.02, 'pink')
    .block(1.9, ROOM.back + 0.02, 2.3, 2.5, 0.12, 0.12, 'dark'); // a roll of paper to film against
  g.lathe(
    -1.9,
    -0.75,
    [
      [0.3, 0.32],
      [0.3, 0.82],
      [0, 0.82],
    ],
    ink('white'),
    12,
  ).lathe(
    -1.9,
    -0.75,
    [
      [0.1, 0.82],
      [0.13, 1.1],
      [0, 1.08],
    ],
    ink('sun'),
    10,
  ); // what is being filmed
  for (const [a, b] of [
    [-0.18, 0.16],
    [0.18, 0.16],
    [0, -0.2],
  ])
    g.box(-0.35 + a - 0.025, 0.02 + b, ROOM.floor, 0.05, 0.05, 1.02, ink('dark'));
  g.block(0.35, -0.12, 1.32, 0.3, 0.36, 0.26, 'dark')
    .lathe(
      -0.35,
      -0.02,
      [
        [0.1, 1.38],
        [0.1, 1.5],
      ],
      ink('roof'),
      8,
    )
    .block(0.62, 0.06, 1.38, 0.22, 0.14, 0.14, 'dark')
    .block(0.35, 0.24, 1.6, 0.34, 0.03, 0.1, 'roof'); // the camera on its legs
  g.block(3.05, -0.55, ROOM.floor, 0.06, 0.06, 1.6, 'dark').block(2.98, -0.72, 1.75, 0.56, 0.3, 0.56, 'dark').pane(2.98, 1.8, 0.46, 0.46, -0.41, 'lamp');
}
function office(g, look, hasAct) {
  room(g, [-3.4, 3.4], [-4, 4], look);
  if (!hasAct) board(g, -1.7, 3);
  desk(g, 1.5, -0.4, 2.9);
  for (const s of [0.75, 1.55])
    g.block(s, -0.3, ROOM.floor + 0.72, 0.72, 0.05, 0.46, 'dark')
      .pane(s, ROOM.floor + 0.76, 0.64, 0.38, -0.24, 'glass', 1)
      .block(s, -0.28, ROOM.floor + 0.59, 0.1, 0.06, 0.14, 'dark');
  papers(g, 2.5, -0.2, 9);
  g.lathe(
    -2.05,
    0,
    [
      [0.06, 0.89],
      [0.08, 1.05],
      [0, 1.03],
    ],
    ink('coral'),
    10,
  );
  g.dial(-1.6, ROOM.back + 0.07, 2.12, 0.35, ink('dark')).dial(-1.6, ROOM.back + 0.08, 2.12, 0.3, ink('white'));
  for (let i = 0; i < 12; i++)
    g.dial(-1.6 + Math.sin((i * Math.PI) / 6) * 0.25, ROOM.back + 0.085, 2.12 + Math.cos((i * Math.PI) / 6) * 0.25, i % 3 ? 0.014 : 0.024, ink('dark'));
  if (!hasAct) g.block(1.6, ROOM.back + 0.09, 2.12, 0.04, 0.02, 0.22, 'dark').block(1.51, ROOM.back + 0.09, 2.1, 0.2, 0.02, 0.04, 'red'); // eight o'clock is close; an act brings the hands
  for (let i = 0; i < 3; i++)
    g.block(2.95, -1.35, ROOM.floor + i * 0.6, 0.8, 0.4, 0.05, 'trunk').block(
      2.75 + i * 0.1,
      -1.3,
      ROOM.floor + 0.05 + i * 0.6,
      0.3,
      0.3,
      0.34,
      ['blue', 'sun', 'coral'][i],
    );
}
/* The laboratory shows what its act is about, a different thing each time. */
const tilesOf = g => ['tile-1', 'tile-2', 'tile-3', 'tile-4', 'tile-5'].filter(name => g.has(name));
function pieces(g, look, hasAct) {
  // a sentence is being put together, one piece after another
  room(g, [-3.4, 3.4], [-4, 4], look);
  const tiles = hasAct ? [] : tilesOf(g);
  if (!hasAct) {
    board(g, -1.75, 2.9);
    g.block(0.05, 0.1, ROOM.floor + 0.3, 6.2, 0.42, 0.07, 'dark');
    for (const s of [-2.8, 0, 2.9]) g.block(s, 0.16, ROOM.floor, 0.1, 0.3, 0.3, 'dark');
  } // the belt it comes along
  tiles.forEach((name, i) => {
    const s = -2.55 + i * 0.74,
      isNext = i === tiles.length - 1,
      z = ROOM.floor + 0.37 + (isNext ? 0.42 : 0);
    g.block(s, 0.14, z, 0.66, 0.3, 0.66, isNext ? 'red' : 'cream').art(s, z + 0.05, 0.56, 0.56, 0.45, name);
    if (isNext) g.block(s, 0.24, z + 0.66, 0.07, 0.07, ROOM.top - z - 0.66, 'dark').block(s, 0.16, z + 0.64, 0.4, 0.24, 0.08, 'dark');
  }); // the next one hangs over its place
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 3; i++) {
      g.block(1.35 + i * 0.62, ROOM.back + 0.02, 0.95 + k * 0.36, 0.56, 0.3, 0.32, 'trunk').block(
        1.35 + i * 0.62,
        ROOM.back + 0.3,
        0.98 + k * 0.36,
        0.5,
        0.03,
        0.26,
        'cream',
      );
      if (noise(k * 3 + i) > 0.4) g.block(1.35 + i * 0.62, ROOM.back + 0.2, 1 + k * 0.36, 0.4, 0.16, 0.1 + 0.1 * noise(i + k), 'white');
    } // where the readers' letters lie
}
const spines = (g, from, to, y, z, high) => {
  for (let s = from, i = 0; s < to - 0.1; i++) {
    const w = 0.11 + noise(i + from * 7 + z * 13) * 0.09,
      h = high * (0.72 + noise(i * 3 + z) * 0.26);
    g.block(s + w / 2, y, z, w - 0.015, 0.24, h, ['blue', 'coral', 'leaf', 'sun', 'lilac', 'cream', 'brick', 'cafe'][Math.floor(noise(i * 5 + z) * 8)]);
    s += w;
  }
};
function books(g, look, hasAct) {
  // a library: the three books that were asked for are slips of paper where a book should stand
  room(g, [-3.4, 3.4], [-4, 4], look);
  const back = ROOM.back + 0.02,
    shelves = [0.34, 1.02, 1.7];
  g.block(0, back, ROOM.floor, 6.6, 0.05, 2.2, 'trunk');
  for (const z of [...shelves, 2.42]) g.block(0, back, z - 0.06, 6.6, 0.42, 0.06, 'trunk');
  for (const s of [-3.3, 1.06, 3.3]) g.block(s, back, ROOM.floor, 0.08, 0.42, 2.2, 'trunk');
  for (const z of shelves) spines(g, 1.14, 3.24, back + 0.12, z, 0.6);
  for (const z of shelves.slice(0, 2)) spines(g, -3.22, 1, back + 0.12, z, 0.6);
  if (hasAct) return; // an act brings its own shelves and its own stamp
  ['slip-1', 'slip-2', 'slip-3'].forEach((name, i) => {
    const s = -2.5 + i * 1.4;
    g.block(s, back + 0.3, 1.76, 1.32, 0.06, 0.5, 'red').art(s, 1.8, 1.24, 1.24 / 3, back + 0.38, name);
  });
  desk(g, -1.3, -0.35, 3.2);
  g.block(-1.3, -0.1, ROOM.floor + 0.59, 1.86, 0.3, 0.84, 'red')
    .art(-1.3, ROOM.floor + 0.65, 1.73, 0.72, 0.22, 'stamp')
    .lathe(
      1.3,
      0.05,
      [
        [0.09, 1.7],
        [0.09, 1.86],
        [0.2, 1.98],
        [0.16, 2.12],
        [0, 2.16],
      ],
      ink('trunk'),
      12,
    ); // the stamp that says so
  papers(g, -2.65, -0.2, 6);
  g.block(2.75, 1.7, 0.32, 1.3, 0.5, 0.06, 'trunk').block(2.75, 1.7, 0.95, 1.3, 0.06, 0.06, 'trunk');
  for (const k of [-0.6, 0.6]) {
    g.block(2.75 + k, 1.72, 0.16, 0.06, 0.46, 0.85, 'trunk');
    for (const y of [1.78, 2.1]) g.block(2.75 + k, y, 0.1, 0.05, 0.13, 0.13, 'dark');
  }
  spines(g, 2.2, 3.3, 1.86, 0.38, 0.5); // books on their way back to the shelf
}
function pupil(g, look, hasAct) {
  // it has read by itself first, page after page; the master comes later
  room(g, [-3.4, 3.4], [-4, 4], look);
  ladder(g, 3.72);
  tins(g, [
    [2.95, 'white'],
    [3.3, 'coral'],
  ]);
  desk(g, 0.35, -0.15, 1.9);
  if (hasAct) return;
  board(g, -1.95, 2.5); // the letter came from a decorator; an act brings the books
  g.block(0.8, ROOM.back + 0.3, 2.31, 3.1, 0.03, 0.03, 'dark');
  tilesOf(g).forEach((name, i) => {
    const s = -0.36 + i * 0.76;
    g.block(s, ROOM.back + 0.28, 1.6, 0.7, 0.04, 0.68, 'white')
      .art(s, 1.62, 0.64, 0.64, ROOM.back + 0.34, name)
      .block(s, ROOM.back + 0.33, 2.27, 0.07, 0.05, 0.12, 'red');
  }); // the pages it has read
  papers(g, -0.3, 0, 13);
  g.block(0.35, 0, ROOM.floor + 0.59, 0.78, 0.44, 0.05, 'red')
    .block(0.16, 0.03, ROOM.floor + 0.64, 0.35, 0.38, 0.03, 'white')
    .block(0.54, 0.03, ROOM.floor + 0.64, 0.35, 0.38, 0.03, 'white');
  for (let i = 0; i < 5; i++)
    g.block(1.04 + noise(i) * 0.06, -0.02, ROOM.floor + 0.59 + i * 0.09, 0.42, 0.34, 0.085, ['blue', 'coral', 'leaf', 'sun', 'lilac'][i]);
}

/*
 * A shop that works in a room has its name and its trade on a sign beside its screen, and once more on the roof above
 * it, where a phone has the space (sheetOf in street.mjs letters them).
 */
const signTower = (g, { wall, trim }) =>
  g
    .block(5.65, -1.2, 0, 2.75, 2.1, 8.3, wall)
    .block(5.65, -1.26, 8.3, 2.9, 2.22, 0.16, trim)
    .block(5.65, FRONT, 0, 2.75, 0.05, 0.25, 'trunk')
    .block(5.65, FRONT, 0.25, 1.2, 0.06, 1.95, trim)
    .pane(5.65, 0.7, 0.86, 1.3, FRONT + 0.08, 'glass', 1)
    .block(5.65, FRONT, 3.02, 2.46, 0.1, 4.92, trim)
    .art(5.65, 3.1, 2.38, 4.76, FRONT + 0.14, 'blade');
const ROOF_SIGN = { w: 7.2, tall: (7.2 * 160) / 720, over: 0.3 };
const roofSign = (g, { trim }, high) => {
  for (const k of [-2.6, 0, 2.6]) g.block(k, -0.3, high, 0.14, 0.14, ROOF_SIGN.over + 0.2, 'dark');
  return g
    .block(0, -0.2, high + ROOF_SIGN.over - 0.06, ROOF_SIGN.w + 0.14, 0.14, ROOF_SIGN.tall + 0.12, trim)
    .art(0, high + ROOF_SIGN.over, ROOF_SIGN.w, ROOF_SIGN.tall, -0.02, 'roof');
};

/*
 * The houses a shop may ask for (`look.building`) and their states in an act (`state`).
 * `wide`: how much of the street the lot takes; `middle`: where on it the drawing's own middle lies, if not half way.
 * `hasSign`: with the sign beside it. `screen`: middle, foot, width, how far back. `her`: where the person stands and
 * what she holds; `says`: where her words hang, if not at her feet. `room`: from where to where it is open and lit.
 * `folk`: who else is there: [s, y, turn, coat]. `through`: people walking [points, how many, coats]. `inside`: what
 * stands there while an act takes the front away.
 */
const SCREEN = { s: 0, z: FOOT, w: 8, y: -0.1 },
  STAFF = [
    [-0.35, 2, 0.5, 'cafe'],
    [1.75, 1.95, -0.4, 'cafe'],
  ];
const SIGNS = ['blade', 'roof']; // the standing one (`signTower`) and the lying one (`roofSign`): a name and a trade, one row each
const WITH_SIGN = { wide: 11.4, middle: 4.25, hasSign: true };
const BUILDINGS = {
  shop: {
    'to-let': {
      wide: 11.2,
      screen: { s: 0, z: 3.1, w: 10, y: -1 },
      her: { s: -1.72, y: 2.85, turn: 0.5, holds: 'papers' },
      needs: ['office', 'gate', 'lane'],
      words: { rent: '招租' },
      through: [
        [
          [
            [-1, 0.2],
            [-0.7, 1.7],
            [3.2, 1.7],
            [5.6, 2.6],
            [5.6, 7.6],
            [4.9, 21],
          ],
          5,
          ['sun', 'sun', 'blue', 'sun', 'lilac'],
        ],
      ],
      draw: threeFronts,
    },
    taken: {
      wide: 8.5,
      screen: SCREEN,
      her: { s: -0.62, y: 2.5, turn: 0.7, holds: 'papers' },
      words: { rent: '已租' },
      folk: [[-3.1, 1.75, 3.4, 'sun']],
      draw: takenShop,
    },
    signed: {
      wide: 8.5,
      screen: SCREEN,
      her: { s: 1.05, y: 2.6, turn: 0.15, holds: 'cup', apron: true },
      folk: [[-0.25, 2.2, 2.6, 'blue']],
      draw: (g, look) => signedShop(g, look, 0, false),
    },
    opening: {
      wide: 8.5,
      screen: SCREEN,
      her: { s: 1.05, y: 2.7, turn: 0.15, holds: 'cup', apron: true },
      folk: [...STAFF, [-1.4, 2.4, 2.7, 'lilac'], [-2.3, 2.3, 2.9, 'sun']],
      inside: shopInside,
      draw(g, look, hasAct) {
        signedShop(g, look, hasAct ? 0 : 1);
        if (!hasAct) {
          flags(g);
          DRESSING.flowers(g);
        }
      },
    },
    busy: {
      wide: 8.5,
      screen: SCREEN,
      her: { s: 1.05, y: 2.7, turn: -0.3, holds: 'cup', apron: true },
      folk: [
        ...[0.35, -0.35, -1.05, -1.75, -2.45].map((s, i) => [s, 1.75 + (i % 2) * 0.1, 1.7, ['sun', 'blue', 'lilac', 'pink', 'white'][i]]),
        [-3.05, 2.5, 1.5, 'brick'],
        [2.0, 2.5, -1.5, 'leaf'],
        [3.3, 2.5, 1.5, 'lilac'],
      ],
      inside: shopInside,
      draw: (g, look) => signedShop(g, look, 1),
    },
  },
  classroom: {
    open: {
      wide: 9.7,
      screen: { ...SCREEN, s: -0.6 },
      her: { s: 1.7, y: -0.75, turn: 0, holds: 'pointer' },
      says: { s: 1.7, y: 2.3 },
      room: [-3.9, 2.8],
      through: [
        [
          [
            [4, 0.6],
            [4.2, 2.2],
            [-9, 2.2],
          ],
          2,
          ['sun', 'lilac'],
        ],
      ],
      draw: classroom,
    },
  },
  studio: {
    open: {
      ...WITH_SIGN,
      screen: SCREEN,
      her: { s: -0.35, y: -0.3, turn: -0.9, holds: 'nothing' },
      says: { s: -0.35, y: 2.3 },
      room: [-3.4, 3.4],
      draw(g, look) {
        studio(g, look);
        signTower(g, look);
      },
    },
  },
  office: {
    open: {
      ...WITH_SIGN,
      screen: SCREEN,
      her: { s: 2.15, y: -0.85, turn: 0.1, holds: 'cup' },
      says: { s: 2.15, y: 2.3 },
      room: [-3.4, 3.4],
      folk: [[-3, -0.5, 0.6, 'lilac', ROOM.floor]],
      draw(g, look, hasAct) {
        office(g, look, hasAct);
        signTower(g, look);
      },
    },
  },
  laboratory: {
    pieces: {
      ...WITH_SIGN,
      screen: SCREEN,
      her: { s: 1.75, y: -0.55, turn: -0.25, holds: 'letter' },
      says: { s: 1.75, y: 2.3 },
      room: [-3.4, 3.4],
      folk: [
        [3.1, 2.3, 3.3, 'pink'],
        [-3.5, 2.2, 2.8, 'sun'],
      ],
      draw(g, look, hasAct) {
        pieces(g, look, hasAct);
        signTower(g, look);
      },
    },
    books: {
      wide: 8.5,
      screen: SCREEN,
      needs: ['slip-1', 'slip-2', 'slip-3', 'stamp'],
      her: { s: 1.15, y: -0.45, turn: 0.1, holds: 'pointer' },
      says: { s: 1.15, y: 2.3 },
      room: [-3.4, 3.4],
      folk: [
        [-3.3, 2.1, 2.7, 'blue'],
        [-2.55, 2.3, 3.4, 'lilac'],
      ],
      draw: books,
    },
    pupil: {
      wide: 8.5,
      screen: SCREEN,
      needs: ['tile-1', 'tile-2', 'tile-3', 'tile-4'],
      her: { s: 2.75, y: -0.3, turn: -0.5, holds: 'papers' },
      says: { s: 2.75, y: 2.3 },
      room: [-3.4, 3.4],
      folk: [
        [0.35, -0.55, 0, 'sun', ROOM.floor],
        [-3.2, 2.2, 2.7, 'brick'],
      ],
      draw: pupil,
    },
  },
};

/* ---------- People face the visitor until turned; one is 1 high ---------- */
const body = (paint, hair) => {
  const g = new Street();
  for (const k of [-0.075, 0.075]) g.block(k, -0.05, 0, 0.1, 0.11, 0.34, 'dark');
  return g
    .lathe(
      0,
      0,
      [
        [0.19, 0.26],
        [0.17, 0.5],
        [0.12, 0.68],
        [0, 0.7],
      ],
      paint,
      12,
    )
    .ball(0, 0, 0.83, 0.155, ink('skin'), 1, 12)
    .ball(0, -0.035, 0.875, 0.168, ink(hair), 0.86, 12)
    .block(-0.055, 0.145, 0.82, 0.028, 0.012, 0.036, 'dark')
    .block(0.055, 0.145, 0.82, 0.028, 0.012, 0.036, 'dark');
};
const WITH_LONG_HAIR = ['long', 'ponytail'];
/*
 * The lead of a shop before a house where no act plays: how they look comes from the register or the shop, what they
 * hold and the apron from the scene.
 */
function figure({ coat, hair, style, glasses }, { holds, apron }) {
  const g = body(ink(coat), hair),
    arm = (x, y, z, w, d, h) => g.box(x, y, z, w, d, h, ink(coat));
  if (WITH_LONG_HAIR.includes(style)) g.ball(0, -0.07, 0.76, 0.165, ink(hair), 1.25, 12);
  if (apron)
    g.lathe(
      0,
      0.012,
      [
        [0.2, 0.24],
        [0.185, 0.5],
        [0.15, 0.6],
      ],
      ink('cafe'),
      12,
    )
      .block(-0.07, 0.11, 0.58, 0.03, 0.05, 0.12, 'cafe')
      .block(0.07, 0.11, 0.58, 0.03, 0.05, 0.12, 'cafe');
  if (glasses) for (const k of [-0.057, 0.057]) g.block(k, 0.138, 0.782, 0.1, 0.011, 0.112, 'dark').block(k, 0.142, 0.794, 0.078, 0.011, 0.088, 'white');
  if (holds === 'pointer') {
    arm(0.12, 0.02, 0.56, 0.34, 0.08, 0.08);
    g.ball(0.48, 0.06, 0.6, 0.05, ink('skin'), 1, 8);
    arm(-0.2, 0.02, 0.48, 0.08, 0.22, 0.08);
  } // one arm shows the board
  else if (holds === 'nothing') {
    arm(-0.2, -0.04, 0.36, 0.07, 0.09, 0.28);
    arm(0.13, -0.04, 0.36, 0.07, 0.09, 0.28);
  } else {
    arm(-0.21, 0.02, 0.5, 0.08, 0.26, 0.08);
    arm(0.13, 0.02, 0.5, 0.08, 0.26, 0.08);
  }
  if (holds === 'papers') {
    g.block(0.06, 0.27, 0.47, 0.3, 0.02, 0.36, 'white').block(-0.1, 0.29, 0.44, 0.28, 0.02, 0.34, 'sun');
    for (const z of [0.5, 0.58, 0.66]) g.pane(-0.1, z, 0.18, 0.02, 0.315, 'dark');
  }
  if (holds === 'letter') {
    g.block(0, 0.29, 0.46, 0.34, 0.02, 0.25, 'white').block(0.1, 0.305, 0.62, 0.06, 0.01, 0.06, 'red');
    for (const z of [0.52, 0.57]) g.pane(-0.04, z, 0.18, 0.015, 0.315, 'dark');
  }
  if (holds === 'cup')
    g.lathe(
      0,
      0.3,
      [
        [0.075, 0.48],
        [0.1, 0.64],
      ],
      ink('white'),
      12,
    ).lathe(
      0,
      0.3,
      [
        [0.09, 0.625],
        [0, 0.625],
      ],
      ink('trunk'),
      12,
    );
  return g;
}

/* ---------- The street around the lots ---------- */
const car = () =>
  new Street()
    .box(-1.15, -0.56, 0.24, 2.3, 1.12, 0.48, TINTED)
    .box(-0.65, -0.46, 0.72, 1.25, 0.92, 0.44, TINTED)
    .pane(0.33, 0.78, 0.5, 0.3, 0.47, 'glass', 1)
    .pane(-0.28, 0.78, 0.5, 0.3, 0.47, 'glass', 1)
    .box(-0.85, -0.6, 0.06, 0.42, 1.2, 0.38, ink('dark'))
    .box(0.45, -0.6, 0.06, 0.42, 1.2, 0.38, ink('dark'))
    .box(1.14, -0.42, 0.42, 0.03, 0.2, 0.14, ink('lamp'))
    .box(1.14, 0.22, 0.42, 0.03, 0.2, 0.14, ink('lamp'));
const tree = () =>
  new Street()
    .lathe(
      0,
      0,
      [
        [0.12, 0],
        [0.08, 1],
      ],
      ink('trunk'),
      6,
    )
    .ball(0, 0, 1.55, 0.75, TINTED, 1.05, 12)
    .ball(0.3, 0.2, 1.2, 0.48, TINTED, 1, 10);
const cloud = () => new Street().ball(0, 0, 0, 0.9, TINTED, 0.7).ball(0.95, 0.05, -0.1, 0.62, TINTED, 0.7).ball(-0.9, 0, -0.12, 0.66, TINTED, 0.7);
const lamp = () =>
  new Street()
    .lathe(
      0,
      0,
      [
        [0.09, 0.1],
        [0.05, 2.2],
      ],
      ink('dark'),
      6,
    )
    .ball(0, 0, 2.32, 0.2, ink('lamp'), 1, 8);
const frame = ({ s, z, w, y }) => new Street().block(s, y - 0.2, z - 0.1, w + 0.2, 0.18, w * TALL + 0.2, 'dark');
/* The house that carries the big screen. */
const back = (paint, wide, { y }, high) => {
  const g = new Street(),
    from = Math.min(y - 0.1, -3.5);
  tower(g, 0, from - 3.1, wide - 0.7, 3.1, high, paint, Math.round(wide * 1.1), 3, Math.round(high * 0.85), 0.5);
  return g;
};
/* Low houses without a word on them, where the lots end. */
function house(paint, i) {
  const g = new Street(),
    high = 2.2 + noise(i) * 1.3;
  g.block(0, -1.6, 0, 3.6, 2.4, high, paint)
    .gable(-1.8, -1.6, high, 3.6, 2.4, 0.9, ink(i % 2 ? 'roof' : 'coral'), 0.2)
    .pane(-1, 0.1, 0.72, 1.45, 0.82, 'trunk');
  for (const s of [0.1, 1.1]) g.block(s, 0.78, 0.75, 0.78, 0.08, 0.86, 'white').pane(s, 0.82, 0.62, 0.7, 0.88, 'glass', noise(i + s) > 0.3 ? 1 : 0.001);
  return g;
}
/* What the park has and nothing may grow through: a pond in every other stretch, a bench in each. */
const PARK = { first: 5, every: 9, y: 13.4, pond: 2.5, bench: 3.1 };
const isTaken = (from, [s, y]) => {
  const past = s - from - PARK.first,
    i = Math.round(past / PARK.every / 2) * 2,
    bench = Math.round((past - PARK.bench) / PARK.every);
  return (
    Math.hypot(past - i * PARK.every, y - PARK.y) < PARK.pond + 0.3 || (Math.abs(past - PARK.bench - bench * PARK.every) < 1.1 && Math.abs(y - PARK.y) < 0.8)
  );
};
const SKYLINE = -20; // where the far houses begin; no lawn is seen behind their feet
function ground(from, to) {
  const g = new Street(),
    middle = (from + to) / 2,
    long = to - from + 90,
    start = middle - long / 2;
  g.block(middle, SKYLINE + 3, -0.5, long + 80, 57 - SKYLINE, 0.5, 'lawn')
    .block(middle, -3, 0, long, KERB + 3, 0.1, 'walk')
    .block(middle, KERB, 0, long, ROAD_END - KERB, ROAD_TOP, 'road')
    .block(middle, ROAD_END, 0, long, FAR_KERB - ROAD_END, 0.1, 'walk')
    .block(middle, 17.4, 0, long, 1.4, 0.031, 'walk');
  for (let s = start; s < start + long; s += 1.9) g.block(s, 5.05, ROAD_TOP, 1, 0.11, 0.01, 'line');
  /* The park on the visitor's side: what a tall phone shows below the street. */
  for (let s = from + PARK.first, i = 0; s < to; s += PARK.every, i++) {
    if (i % 2 === 0)
      g.lathe(
        -s,
        PARK.y,
        [
          [PARK.pond, 0.02],
          [2.4, 0.12],
          [2.1, 0.12],
        ],
        ink('walk'),
        30,
      ).lathe(
        -s,
        PARK.y,
        [
          [2.1, 0.07],
          [0, 0.07],
        ],
        ink('blue'),
        30,
      );
    else g.block(s, FAR_KERB, 0, 1.5, 9, 0.03, 'walk'); // a path from the road
    const at = s + PARK.bench;
    g.block(at, PARK.y, 0.34, 1.7, 0.5, 0.08, 'trunk')
      .block(at, 13.84, 0.5, 1.7, 0.07, 0.4, 'trunk')
      .block(at - 0.7, 13.5, 0, 0.09, 0.3, 0.36, 'dark')
      .block(at + 0.7, 13.5, 0, 0.09, 0.3, 0.36, 'dark');
  }
  for (let i = 0; i < (to - from) * 1.6; i++)
    g.ball(-(from + noise(i) * (to - from)), 9.3 + noise(i * 3) * 0.9, 0.12, 0.13, ink(['pink', 'sun', 'white', 'coral'][i % 4]), 1, 6);
  return g;
}
function skyline(from, to) {
  // far off, in one pale colour
  const g = new Street();
  for (let s = from - 16, i = 0; s < to + 16; s += 3.6 + noise(i) * 1.4, i++) {
    const h = 9 + noise(i * 5) * 6,
      y = SKYLINE - (i % 3) * 3;
    g.block(s, y, 0, 3.4, 3, h, 'far').rows(s, y, 0.4, 3.4, 3, h - 0.6, 4, 2, Math.round(h / 1.1), 0.35);
  }
  return g;
}

/* ---------- Where everything stands on a street ---------- */
const TALL = 460 / 640; // a big screen as the style sheet has it: the picture, and the edge under it with the keys
const NAME = { wide: { w: 5, tall: 196 / 640 }, low: { w: 9.2, tall: 158 / 640 }, phone: { w: 7.6, tall: 196 / 640 } }; // the town's name: a banner beside the first screen, larger in a low window, and on a phone a sign on the roof above it
const backHigh = (i, { z, w }) => z + w * TALL + 0.5 + noise(i + 2) * 1.1;
const MINE_WIDE = 8.5; // the lot of the visitor's own shop (mine.mjs)
const HOUSE_EVERY = 4.6,
  HOUSES = 4, // low houses past each end
  APART = 2 * HOUSES * HOUSE_EVERY; // between two streets of a shop that runs: those houses past both ends
function layOut(lots, mineAfter = [], isApart = false) {
  // `lots`: { id, building, state } from left to right; `mineAfter`: to the right of which the visitor's lot lies;
  // `isApart`: each stands on a street of its own, too far from the next to be seen from there
  let at = 0;
  const yours = [],
    stretches = [{ from: 0, to: 0 }],
    laid = lots.map(({ id, building, state }, i) => {
      if (isApart && i) {
        at += APART;
        stretches.push({ from: at, to: at });
      }
      const { wide, screen, middle = wide / 2, hasSign } = BUILDINGS[building][state],
        s = at + middle,
        high = backHigh(i, screen);
      at += wide;
      const right = at;
      if (mineAfter.includes(id)) {
        yours.push(at + MINE_WIDE / 2);
        at += MINE_WIDE;
      }
      stretches.at(-1).to = at;
      return {
        s,
        left: right - wide,
        right,
        screen: { ...screen, s: s + screen.s },
        top: screen.z + screen.w * TALL + 0.15,
        high,
        ...(hasSign && i > 0 ? { signTop: high + ROOF_SIGN.over + ROOF_SIGN.tall + 0.15 } : {}),
      };
    }); // over the first screen hangs the town's name
  const [first] = laid,
    over = Math.max(...laid.slice(1, 2).map(lot => lot.top), 8.5) + 0.25,
    name = {
      wide: { s: first.right + 0.3 + NAME.wide.w / 2, y: -1, z: over, w: NAME.wide.w },
      low: { s: first.right + 0.3 + NAME.low.w / 2, y: -1, z: over, w: NAME.low.w },
      phone: { s: first.screen.s, y: first.screen.y - 1.2, z: first.high + 0.35, w: NAME.phone.w },
    };
  for (const kind of Object.keys(NAME)) name[kind].top = name[kind].z + name[kind].w * NAME[kind].tall + 0.15;
  return { from: 0, to: at, stretches, lots: laid, yours, name };
}

export {
  BAR,
  BUILDINGS,
  DRESSING,
  FRONT,
  HOUSES,
  HOUSE_EVERY,
  INSIDE_LAMPS,
  KERB,
  KINDS,
  LETTERING,
  NAME,
  ROAD_TOP,
  ROOF,
  ROOM,
  SIGNS,
  Street,
  TALL,
  back,
  cafeTable,
  car,
  cloud,
  desk,
  figure,
  flowerStand,
  frame,
  ground,
  house,
  isTaken,
  ladder,
  lamp,
  layOut,
  papers,
  roofSign,
  room,
  shopDoor,
  signedShop,
  skyline,
  spines,
  tins,
  tree,
};
