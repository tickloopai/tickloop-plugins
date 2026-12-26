import { FRONT, ROOF, ROOM, cafeTable, desk, flowerStand, ladder, papers, room, shopDoor, spines, tins } from './buildings.mjs';
import { clausesOf } from './clauses.mjs';
import { ROW_ROOM, copy, cut, graphemes, lengthOf, roomOf } from './mine-words.mjs';
import { OWN_ACCENT, OWN_TRIM, OWN_WALL, ink, noise } from './paint.mjs';
import { root } from './root.mjs';
import { unit } from './shape.mjs';

/*
 * Its house. A lot is 8.5 wide; the room is open to the street, the door beside it wears the couplet
 */
const WIDE = 8.5,
  HALF = 3.6,
  BASE = 3.02,
  BAND = 2.24;
const SHEET = 1024; // pixels; the one picture that holds all its lettering
const ON_SHEET = {
  sign: [0, 0, 1024, 300],
  up: [0, 308, 128, 704],
  down: [136, 308, 128, 704],
  top: [272, 308, 420, 112],
  luck: [700, 308, 128, 128],
  board: [272, 430, 448, 252],
  menu: [730, 446, 200, 290],
  rent: [272, 700, 400, 260],
  slow: [690, 750, 320, 107],
};
const placesOn = ([l, t, r, b]) =>
  Object.fromEntries(
    Object.entries(ON_SHEET).map(([name, [x, y, w, h]]) => [
      name,
      [l + (x / SHEET) * (r - l), t + (y / SHEET) * (b - t), l + ((x + w) / SHEET) * (r - l), t + ((y + h) / SHEET) * (b - t)],
    ]),
  );
const bar = (g, [s0, z0], [s1, z1], y, thick, deep, paint) => {
  // a leaning stick, seen from the street
  const l = Math.hypot(s1 - s0, z1 - z0),
    ds = (((z1 - z0) / l) * thick) / 2,
    dz = ((-(s1 - s0) / l) * thick) / 2,
    at = (s, z, Y) => [-s, Y, z],
    p = ink(paint),
    Y = y + deep,
    ring = [
      [s0 + ds, z0 + dz],
      [s1 + ds, z1 + dz],
      [s1 - ds, z1 - dz],
      [s0 - ds, z0 - dz],
    ];
  g.quad(...ring.map(([s, z]) => at(s, z, Y)), [0, 1, 0], p);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4],
      out = unit([b[1] - a[1] || 1e-6, 0, b[0] - a[0]]);
    g.quad(at(...a, y), at(...b, y), at(...b, Y), at(...a, Y), out, p);
  });
  return g;
};
const flat = (g, points, y, deep, paint) => {
  // an outline cut out of a board, star-shaped round its middle
  const m = points.reduce(([a, b], [s, z]) => [a + s / points.length, b + z / points.length], [0, 0]),
    p = ink(paint),
    at = ([s, z], Y) => [-s, Y, z],
    n = [0, 1, 0];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length],
      out = unit([b[1] - a[1] || 1e-6, 0, b[0] - a[0]]);
    g.tri(at(m, y + deep), at(a, y + deep), at(b, y + deep), [n, n, n], p);
    g.quad(at(a, y), at(b, y), at(b, y + deep), at(a, y + deep), out, p);
  });
  return g;
};
const strip = (g, outer, inner, y, deep, paint, isRing = true) => {
  // between two outlines of as many points
  const p = ink(paint),
    at = ([s, z], Y) => [-s, Y, z],
    n = [0, 1, 0],
    Y = y + deep;
  outer.forEach((a, i) => {
    if (!isRing && i === outer.length - 1) return;
    const k = (i + 1) % outer.length,
      b = outer[k],
      c = inner[k],
      d = inner[i],
      side = (e, f, k) => g.quad(at(e, y), at(f, y), at(f, Y), at(e, Y), unit([k * (f[1] - e[1]) || 1e-6, 0, k * (f[0] - e[0])]), p);
    g.quad(at(a, Y), at(b, Y), at(c, Y), at(d, Y), n, p);
    side(a, b, 1);
    side(d, c, -1);
  });
  return g;
};
const circle = (s, z, r, from = 0, to = 6.2832, many = 24) =>
  Array.from({ length: many }, (_, i) => {
    const a = from + ((to - from) * i) / (from ? many - 1 : many);
    return [s + r * Math.cos(a), z + r * Math.sin(a)];
  });
const disc = (g, s, y, z, r, paint) => g.dial(-s, y, z, r, ink(paint), 24),
  ball = (g, s, y, z, r, paint, squash = 1, sides = 12) => g.ball(-s, y, z, r, ink(paint), squash, sides),
  turned = (g, s, y, rings, paint, sides = 16) => g.lathe(-s, y, rings, ink(paint), sides);

const crescent = (g, s, z, r, paint) => {
  // two arcs that meet in the horns
  const horn = 1.05,
    turn = 0.35,
    many = 26,
    arc = (cs, cz, R, a) => circle(cs, cz, R, turn + a, turn + 6.2832 - a, many),
    far = r * 0.5,
    reach = Math.hypot(r * Math.cos(horn) - far, r * Math.sin(horn)),
    inner = Math.atan2(r * Math.sin(horn), r * Math.cos(horn) - far);
  return strip(g, arc(s, z, r, horn), arc(s + far * Math.cos(turn), z + far * Math.sin(turn), reach, inner), -0.1, 0.2, paint, false);
};
/* What stands on the roof: about 1.7 high, on its own ground. */
const EMBLEMS = {
  cup(g) {
    turned(
      g,
      0,
      0,
      [
        [0.75, 0],
        [0.8, 0.08],
        [0, 0.08],
      ],
      'white',
    );
    turned(
      g,
      0,
      0,
      [
        [0.36, 0.08],
        [0.62, 1.05],
        [0.54, 1.05],
        [0.5, 0.92],
        [0, 0.92],
      ],
      'white',
    );
    turned(
      g,
      0,
      0,
      [
        [0.52, 0.95],
        [0, 0.95],
      ],
      'trunk',
    );
    g.block(0.78, -0.07, 0.75, 0.3, 0.14, 0.13, 'white').block(0.7, -0.07, 0.35, 0.2, 0.14, 0.13, 'white').block(0.9, -0.07, 0.35, 0.12, 0.14, 0.5, 'white');
    for (const [s, z, r] of [
      [-0.15, 1.35, 0.13],
      [0.1, 1.58, 0.16],
      [-0.08, 1.86, 0.12],
    ])
      ball(g, s, 0, z, r, 'cloud');
  },
  bubble(g) {
    turned(
      g,
      0,
      0,
      [
        [0.4, 0],
        [0.56, 1.2],
        [0, 1.2],
      ],
      'cream',
    );
    turned(
      g,
      0,
      0,
      [
        [0.6, 1.2],
        [0.6, 1.28],
        [0.4, 1.42],
        [0, 1.44],
      ],
      OWN_ACCENT,
    );
    bar(g, [0.05, 1.4], [0.3, 2.05], -0.06, 0.13, 0.12, 'red');
    for (let i = 0; i < 12; i++) ball(g, -0.3 + (i % 4) * 0.2, 0.37 + (i < 4 ? 0 : 0.03), 0.16 + Math.floor(i / 4) * 0.19, 0.085, 'dark', 1, 8);
  },
  pot(g) {
    ball(g, 0, 0, 0.6, 0.62, OWN_ACCENT, 0.85, 16);
    turned(
      g,
      0,
      0,
      [
        [0.3, 1.08],
        [0.34, 1.14],
        [0, 1.24],
      ],
      OWN_TRIM,
    );
    ball(g, 0, 0, 1.3, 0.1, OWN_TRIM);
    bar(g, [0.5, 0.5], [1.05, 1], -0.08, 0.18, 0.16, OWN_ACCENT);
    g.block(-0.85, -0.07, 0.35, 0.13, 0.14, 0.6, 'dark').block(-0.7, -0.07, 0.85, 0.35, 0.14, 0.12, 'dark').block(-0.7, -0.07, 0.33, 0.3, 0.14, 0.12, 'dark');
  },
  bread(g) {
    for (let i = 0; i < 5; i++) ball(g, -0.72 + i * 0.36, 0, 0.5, 0.46 - Math.abs(i - 2) * 0.05, 'sun', 1.05);
    for (const s of [-0.5, -0.14, 0.22, 0.58]) bar(g, [s - 0.1, 0.62], [s + 0.08, 0.92], 0.4, 0.09, 0.06, 'cream');
  },
  cake(g) {
    turned(
      g,
      0,
      0,
      [
        [0.85, 0],
        [0.85, 0.06],
        [0, 0.06],
      ],
      'white',
    );
    turned(
      g,
      0,
      0,
      [
        [0.72, 0.06],
        [0.72, 0.55],
        [0, 0.55],
      ],
      'pink',
    );
    turned(
      g,
      0,
      0,
      [
        [0.75, 0.48],
        [0.75, 0.6],
        [0, 0.6],
      ],
      'white',
    );
    turned(
      g,
      0,
      0,
      [
        [0.46, 0.6],
        [0.46, 1.05],
        [0, 1.05],
      ],
      'cream',
    );
    turned(
      g,
      0,
      0,
      [
        [0.49, 0.98],
        [0.49, 1.1],
        [0, 1.1],
      ],
      'white',
    );
    ball(g, 0, 0, 1.25, 0.17, 'red');
    for (const s of [-0.5, 0, 0.5]) ball(g, s, 0.62, 0.62, 0.1, 'red');
  },
  bowl(g) {
    turned(
      g,
      0,
      0,
      [
        [0.32, 0],
        [0.34, 0.14],
        [0.85, 0.75],
        [0.78, 0.75],
        [0, 0.62],
      ],
      'red',
    );
    for (let i = 0; i < 9; i++) ball(g, -0.55 + (i % 5) * 0.27, 0.1 + (i > 4) * 0.25, 0.74 + noise(i) * 0.06, 0.2, 'cream', 0.7);
    ball(g, 0.3, 0.45, 0.84, 0.17, 'white', 0.6);
    ball(g, 0.3, 0.52, 0.9, 0.08, 'sun');
    for (const k of [0, 0.16]) bar(g, [-0.1 + k, 0.8], [0.75 + k, 1.75], -0.1, 0.075, 0.07, 'trunk');
  },
  skewers(g) {
    for (const [i, s] of [-0.5, 0, 0.5].entries()) {
      g.block(s, -0.03, 0, 0.06, 0.06, 1.85, 'cream');
      ['trunk', 'red', 'leaf', 'trunk', 'sun'].forEach((paint, k) => g.block(s, -0.15, 0.4 + k * 0.27, 0.34 - ((k + i) % 2) * 0.05, 0.3, 0.23, paint));
    }
  },
  hotpot(g) {
    turned(
      g,
      0,
      0,
      [
        [0.5, 0],
        [0.8, 0.25],
        [0.82, 0.62],
        [0.74, 0.62],
        [0, 0.54],
      ],
      'dark',
    );
    turned(
      g,
      0,
      0,
      [
        [0.74, 0.58],
        [0, 0.58],
      ],
      'red',
    );
    for (const s of [-0.98, 0.98]) g.block(s, -0.12, 0.4, 0.3, 0.24, 0.1, 'sun');
    [
      ['leaf', -0.4, 0.3],
      ['white', 0.1, 0.45],
      ['sun', 0.45, 0.2],
      ['cream', -0.05, 0.1],
      ['leaf', 0.3, -0.2],
    ].forEach(([paint, s, y]) => ball(g, s, y, 0.64, 0.16, paint, 0.8));
    for (const [s, z] of [
      [-0.25, 1.1],
      [0.2, 1.3],
      [-0.05, 1.6],
    ])
      ball(g, s, 0, z, 0.15, 'cloud');
  },
  glass(g) {
    turned(
      g,
      0,
      0,
      [
        [0.45, 0],
        [0.45, 0.06],
        [0.05, 0.1],
        [0.05, 0.8],
        [0.75, 1.55],
        [0, 1.45],
      ],
      'glass',
    );
    turned(
      g,
      0,
      0,
      [
        [0.7, 1.5],
        [0, 1.5],
      ],
      OWN_ACCENT,
    );
    bar(g, [-0.2, 1.3], [0.5, 1.95], 0.1, 0.05, 0.05, 'trunk');
    ball(g, 0.32, 0.12, 1.78, 0.14, 'leaf');
  },
  apple(g) {
    ball(g, 0, 0, 0.72, 0.72, 'red', 0.95, 18);
    bar(g, [0, 1.3], [0.1, 1.68], -0.05, 0.1, 0.1, 'trunk');
    flat(
      g,
      [
        [0.1, 1.5],
        [0.35, 1.72],
        [0.68, 1.7],
        [0.42, 1.47],
      ],
      0,
      0.08,
      'leaf',
    );
    ball(g, -0.28, 0.5, 1.02, 0.12, 'pink', 1.3);
  },
  basket(g) {
    g.taper(1.2, 0.9, 0.05, 0.7, 1.2, ink('trunk'));
    [
      ['red', -0.4],
      ['sun', 0],
      ['leaf', 0.4],
      ['blue', -0.2],
      ['pink', 0.22],
    ].forEach(([paint, s], i) => ball(g, s, i > 2 ? 0.2 : -0.05, 0.86, 0.24, paint));
    for (const s of [-0.62, 0.62]) g.block(s, -0.05, 0.7, 0.09, 0.1, 0.8, 'trunk');
    g.block(0, -0.05, 1.46, 1.33, 0.1, 0.09, 'trunk');
  },
  flower(g) {
    g.block(0, -0.06, 0, 0.12, 0.12, 1, 'leaf');
    for (const k of [-1, 1])
      flat(
        g,
        [
          [0, 0.2],
          [k * 0.35, 0.62],
          [k * 0.62, 0.6],
          [k * 0.4, 0.28],
        ],
        -0.03,
        0.07,
        'leaf2',
      );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832;
      ball(g, Math.cos(a) * 0.4, 0, 1.3 + Math.sin(a) * 0.4, 0.24, 'pink', 1, 10);
    }
    ball(g, 0, 0.14, 1.3, 0.29, 'sun');
  },
  plant(g) {
    g.taper(0.6, 0.6, 0, 0.55, 1.3, ink(OWN_ACCENT));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      ball(g, Math.cos(a) * 0.4, Math.sin(a) * 0.25, 0.85 + i * 0.09, 0.3 - i * 0.012, i % 2 ? 'leaf' : 'leaf2', 1, 10);
    }
  },
  book(g) {
    for (const k of [-1, 1]) {
      flat(
        g,
        [
          [0, 0.22],
          [k * 1, 0.4],
          [k * 1, 1.5],
          [0, 1.28],
        ],
        -0.12,
        0.14,
        OWN_ACCENT,
      );
      flat(
        g,
        [
          [0, 0.3],
          [k * 0.92, 0.47],
          [k * 0.92, 1.44],
          [0, 1.24],
        ],
        0.02,
        0.1,
        'white',
      );
      for (let i = 0; i < 4; i++) bar(g, [k * 0.18, 0.55 + i * 0.18], [k * 0.75, 0.66 + i * 0.18], 0.12, 0.045, 0.015, 'empty');
    }
    g.block(0, -0.14, 0.1, 0.4, 0.3, 0.12, 'trunk');
  },
  shirt(g) {
    flat(
      g,
      [
        [-0.42, 0],
        [0.42, 0],
        [0.45, 1],
        [0.8, 0.75],
        [1, 1.1],
        [0.45, 1.6],
        [0.2, 1.5],
        [0, 1.4],
        [-0.2, 1.5],
        [-0.45, 1.6],
        [-1, 1.1],
        [-0.8, 0.75],
        [-0.45, 1],
      ],
      -0.12,
      0.24,
      OWN_ACCENT,
    );
    disc(g, 0, 0.14, 1.52, 0.16, OWN_TRIM);
    g.block(0, 0.12, 0.2, 0.05, 0.02, 1.05, OWN_TRIM);
  },
  yarn(g) {
    ball(g, 0, 0, 0.66, 0.66, 'pink', 1, 18);
    for (const [a, b] of [
      [
        [-0.45, 0.5],
        [0.3, 1.15],
      ],
      [
        [-0.35, 0.3],
        [0.5, 1],
      ],
      [
        [-0.1, 0.15],
        [0.58, 0.75],
      ],
    ])
      bar(g, a, b, 0.5, 0.05, 0.16, 'white');
    for (const k of [-1, 1]) {
      bar(g, [k * -0.5, 0.5], [k * 0.7, 1.8], -0.35, 0.08, 0.08, 'trunk');
      ball(g, k * 0.7, -0.31, 1.82, 0.1, 'sun');
    }
  },
  vase(g) {
    turned(
      g,
      0,
      0,
      [
        [0.34, 0],
        [0.6, 0.45],
        [0.52, 0.85],
        [0.24, 1.2],
        [0.36, 1.5],
        [0.28, 1.5],
        [0, 1.3],
      ],
      OWN_ACCENT,
      20,
    );
    turned(
      g,
      0,
      0,
      [
        [0.605, 0.42],
        [0.6, 0.55],
        [0.58, 0.62],
      ],
      OWN_TRIM,
      20,
    );
    turned(
      g,
      0,
      0,
      [
        [0.61, 0.3],
        [0.615, 0.36],
      ],
      OWN_TRIM,
      20,
    );
  },
  scissors(g) {
    bar(g, [-0.38, 0.5], [0.42, 1.85], -0.05, 0.19, 0.1, 'empty');
    bar(g, [0.38, 0.5], [-0.42, 1.85], 0.06, 0.19, 0.1, 'white');
    for (const s of [-0.42, 0.42]) strip(g, circle(s, 0.34, 0.34), circle(s, 0.34, 0.19), -0.05, 0.2, OWN_ACCENT);
    disc(g, 0, 0.18, 1.13, 0.08, 'dark');
  },
  heart(g) {
    flat(
      g,
      Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * 6.2832;
        return [0.056 * 16 * Math.sin(a) ** 3, 0.95 + 0.056 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
      }),
      -0.18,
      0.36,
      'pink',
    );
    ball(g, -0.42, 0.16, 1.25, 0.1, 'white');
  },
  dumbbell(g) {
    g.block(0, -0.09, 0.6, 1.5, 0.18, 0.18, 'empty');
    for (const k of [-1, 1]) g.block(k * 0.62, -0.42, 0.27, 0.24, 0.84, 0.84, 'dark').block(k * 0.85, -0.3, 0.39, 0.2, 0.6, 0.6, OWN_ACCENT);
  },
  cross(g) {
    g.block(0, -0.15, 0.5, 1.5, 0.3, 0.5, 'leaf')
      .block(0, -0.15, 0, 0.5, 0.3, 1.5, 'leaf')
      .block(0, 0.15, 0.6, 1.3, 0.02, 0.3, 'white')
      .block(0, 0.15, 0.1, 0.3, 0.02, 1.3, 'white');
  },
  paw(g) {
    ball(g, 0, 0, 0.55, 0.52, 'trunk', 0.85, 14);
    ball(g, -0.24, 0, 0.4, 0.34, 'trunk', 0.85);
    ball(g, 0.24, 0, 0.4, 0.34, 'trunk', 0.85);
    for (const [s, z] of [
      [-0.68, 0.95],
      [-0.25, 1.32],
      [0.25, 1.32],
      [0.68, 0.95],
    ])
      ball(g, s, 0, z, 0.23, 'trunk', 1.25);
    ball(g, 0, 0.36, 0.52, 0.26, 'pink', 0.8);
  },
  camera(g) {
    g.block(0, -0.28, 0.1, 1.7, 0.56, 1.05, 'dark')
      .block(-0.35, -0.2, 1.15, 0.55, 0.4, 0.22, 'dark')
      .block(0, 0.28, 0.75, 1.7, 0.02, 0.12, OWN_ACCENT)
      .block(0.58, 0.28, 0.95, 0.24, 0.03, 0.14, 'lamp')
      .block(0.6, -0.1, 1.15, 0.22, 0.2, 0.1, 'red');
    for (const [r, y, paint] of [
      [0.46, 0.3, 'white'],
      [0.38, 0.32, 'roof'],
      [0.24, 0.34, 'blue'],
    ])
      disc(g, 0, y, 0.6, r, paint);
    disc(g, -0.1, 0.36, 0.7, 0.07, 'white');
  },
  play(g) {
    g.block(0, -0.18, 0.12, 1.9, 0.36, 1.3, 'red');
    flat(
      g,
      [
        [-0.25, 0.4],
        [0.42, 0.77],
        [-0.25, 1.14],
      ],
      0.18,
      0.08,
      'white',
    );
    for (const k of [-1, 1]) bar(g, [k * 0.1, 1.42], [k * 0.45, 1.9], -0.04, 0.06, 0.07, 'dark');
  },
  mic(g) {
    turned(
      g,
      0,
      0,
      [
        [0.4, 0],
        [0.4, 0.08],
        [0.06, 0.1],
        [0.06, 0.5],
      ],
      'dark',
    );
    g.block(0, -0.06, 0.48, 0.8, 0.12, 0.08, 'dark');
    for (const s of [-0.4, 0.4]) g.block(s, -0.06, 0.48, 0.08, 0.12, 0.55, 'dark');
    turned(
      g,
      0,
      0,
      [
        [0, 0.6],
        [0.29, 0.72],
        [0.29, 1.2],
      ],
      OWN_ACCENT,
    );
    ball(g, 0, 0, 1.3, 0.33, 'empty', 1.1);
    for (const z of [1.18, 1.32, 1.46])
      turned(
        g,
        0,
        0,
        [
          [0.338, z],
          [0.338, z + 0.04],
        ],
        'roof',
      );
  },
  note(g) {
    for (const s of [-0.5, 0.5]) {
      ball(g, s - 0.14, 0, 0.28, 0.27, 'dark', 0.78);
      g.block(s + 0.08, -0.06, 0.28, 0.1, 0.12, 1.25, 'dark');
    }
    flat(
      g,
      [
        [-0.47, 1.32],
        [0.63, 1.5],
        [0.63, 1.8],
        [-0.47, 1.62],
      ],
      -0.06,
      0.12,
      'dark',
    );
  },
  laptop(g) {
    g.block(0, -0.35, 0, 2, 1, 0.1, 'empty').block(0, -0.4, 0.1, 1.7, 0.1, 1.15, 'dark').pane(0, 0.2, 1.52, 0.96, -0.28, 'glass', 1);
    bar(g, [-0.45, 0.68], [-0.2, 0.9], -0.26, 0.07, 0.02, 'white');
    bar(g, [-0.45, 0.68], [-0.2, 0.46], -0.26, 0.07, 0.02, 'white');
    bar(g, [0.45, 0.68], [0.2, 0.9], -0.26, 0.07, 0.02, 'white');
    bar(g, [0.45, 0.68], [0.2, 0.46], -0.26, 0.07, 0.02, 'white');
    bar(g, [-0.07, 0.42], [0.07, 0.94], -0.26, 0.06, 0.02, 'sun');
  },
  palette(g) {
    flat(
      g,
      circle(0, 0.8, 0.8).map(([s, z]) => [s * 1.15, z]),
      -0.08,
      0.16,
      'trunk',
    );
    [
      ['red', -0.5, 0.95],
      ['sun', -0.15, 1.25],
      ['leaf', 0.3, 1.22],
      ['blue', 0.58, 0.85],
      ['white', -0.45, 0.5],
    ].forEach(([paint, s, z]) => ball(g, s, 0.1, z, 0.16, paint, 1));
    disc(g, 0.2, 0.09, 0.5, 0.15, 'cream');
    bar(g, [0.35, 0.3], [1.15, 1.75], 0.14, 0.1, 0.09, 'cream');
    ball(g, 1.17, 0.18, 1.8, 0.13, OWN_ACCENT, 1.5);
  },
  bear(g) {
    for (const s of [-0.4, 0.4]) {
      ball(g, s, 0, 1.5, 0.21, 'trunk');
      ball(g, s, 0.1, 1.5, 0.12, 'pink');
      ball(g, s * 1.1, 0.15, 0.2, 0.22, 'trunk');
    }
    ball(g, 0, 0, 0.5, 0.48, 'trunk', 0.95);
    ball(g, 0, 0.2, 0.5, 0.33, 'cream', 0.95);
    ball(g, 0, 0, 1.2, 0.46, 'trunk', 0.92, 16);
    ball(g, 0, 0.36, 1.08, 0.19, 'cream', 0.8);
    ball(g, 0, 0.52, 1.14, 0.07, 'dark');
    for (const s of [-0.17, 0.17]) ball(g, s, 0.4, 1.3, 0.055, 'dark');
  },
  cap(g) {
    turned(
      g,
      0,
      0,
      [
        [0.5, 0.1],
        [0.52, 0.85],
        [0, 0.85],
      ],
      'dark',
    );
    flat(
      g,
      [
        [-1.1, 0.98],
        [0, 0.72],
        [1.1, 0.98],
        [0, 1.24],
      ],
      -0.05,
      0.1,
      'roof',
    );
    turned(
      g,
      0,
      0,
      [
        [1.05, 0.86],
        [1.05, 0.95],
        [0, 0.95],
      ],
      'roof',
      4,
    );
    bar(g, [0, 1], [0.8, 0.92], 0.5, 0.05, 0.05, 'sun');
    g.block(0.8, 0.48, 0.35, 0.07, 0.07, 0.6, 'sun');
    ball(g, 0.8, 0.52, 0.32, 0.11, 'sun', 1.4);
  },
  hammer(g) {
    bar(g, [-0.55, 0.05], [0.28, 1.35], -0.08, 0.19, 0.16, 'trunk');
    bar(g, [-0.22, 1.72], [0.78, 1.08], -0.2, 0.44, 0.4, 'empty');
    bar(g, [-0.4, 1.84], [-0.2, 1.71], -0.23, 0.52, 0.46, 'roof');
  },
  wheel(g) {
    for (const [r, y, paint] of [
      [0.82, 0, 'dark'],
      [0.6, 0.02, 'empty'],
      [0.18, 0.06, OWN_ACCENT],
    ])
      flat(g, circle(0, 0.82, r), -0.1, 0.16 + y, paint);
    for (let i = 0; i < 4; i++) {
      const a = i * 0.7854;
      bar(g, [-Math.cos(a) * 0.6, 0.82 - Math.sin(a) * 0.6], [Math.cos(a) * 0.6, 0.82 + Math.sin(a) * 0.6], 0.08, 0.06, 0.02, 'roof');
    }
  },
  bed(g) {
    g.block(0, -0.4, 0.18, 1.9, 0.9, 0.26, 'trunk')
      .block(0, -0.38, 0.44, 1.84, 0.86, 0.2, 'white')
      .block(0.25, -0.39, 0.5, 1.36, 0.9, 0.2, OWN_ACCENT)
      .block(-0.95, -0.42, 0, 0.1, 0.94, 1.1, 'trunk')
      .block(0.95, -0.42, 0, 0.1, 0.94, 0.7, 'trunk');
    ball(g, -0.66, 0, 0.74, 0.24, 'white', 0.55);
    crescent(g, 0.45, 1.5, 0.34, 'sun');
  },
  globe(g) {
    ball(g, 0, 0, 1, 0.7, 'blue', 1, 20);
    for (const [s, y, z, r] of [
      [-0.3, 0.42, 1.2, 0.3],
      [0.28, 0.5, 0.9, 0.26],
      [-0.1, 0.45, 0.62, 0.22],
      [0.42, 0.2, 1.36, 0.22],
    ])
      ball(g, s, y, z, r, 'leaf', 0.9);
    turned(
      g,
      0,
      0,
      [
        [0.45, 0],
        [0.45, 0.08],
        [0.08, 0.14],
        [0.08, 0.3],
      ],
      'trunk',
    );
    for (const k of [-1, 1]) g.block(k * 0.8, -0.04, 0.7, 0.06, 0.08, 0.6, 'sun');
  },
  dice(g) {
    g.block(-0.28, -0.42, 0, 0.84, 0.84, 0.84, 'white').block(0.5, -0.3, 0, 0.66, 0.66, 0.66, OWN_ACCENT).block(0.1, -0.32, 0.84, 0.6, 0.6, 0.6, 'red');
    for (const [s, z] of [
      [-0.5, 0.62],
      [-0.06, 0.62],
      [-0.28, 0.42],
      [-0.5, 0.22],
      [-0.06, 0.22],
    ])
      disc(g, s, 0.43, z, 0.08, 'dark');
    for (const [s, z] of [
      [0.34, 0.48],
      [0.66, 0.18],
    ])
      disc(g, s, 0.37, z, 0.075, 'white');
    disc(g, 0.1, 0.29, 1.14, 0.1, 'white');
  },
  gift(g) {
    g.block(0, -0.5, 0, 1.2, 1, 0.85, OWN_ACCENT).block(0, -0.55, 0.85, 1.32, 1.1, 0.24, OWN_ACCENT).block(0, -0.56, 0, 0.24, 1.12, 1.1, 'white');
    for (const k of [-1, 1])
      flat(
        g,
        [
          [0, 1.12],
          [k * 0.5, 1.6],
          [k * 0.62, 1.3],
          [k * 0.5, 1.12],
        ],
        -0.08,
        0.16,
        'white',
      );
  },
  washer(g) {
    g.block(0, -0.42, 0, 1.25, 0.84, 1.6, 'white').block(0, 0.42, 1.26, 1.25, 0.02, 0.06, 'empty');
    for (const [r, y, paint] of [
      [0.46, 0.44, 'empty'],
      [0.38, 0.46, 'blue'],
      [0.2, 0.48, 'cloud'],
    ])
      disc(g, 0, y, 0.66, r, paint);
    disc(g, -0.4, 0.44, 1.44, 0.09, OWN_ACCENT);
    disc(g, -0.14, 0.44, 1.44, 0.06, 'sun');
  },
  briefcase(g) {
    g.block(0, -0.25, 0.05, 1.7, 0.5, 1.15, 'trunk')
      .block(0, 0.25, 0.62, 1.7, 0.02, 0.1, 'dark')
      .block(0, 0.25, 0.52, 0.26, 0.05, 0.28, 'sun')
      .block(0, -0.06, 1.42, 0.7, 0.12, 0.1, 'dark');
    for (const s of [-0.31, 0.31]) g.block(s, -0.06, 1.2, 0.09, 0.12, 0.26, 'dark');
  },
  parcel(g) {
    g.block(-0.1, -0.5, 0, 1.4, 1, 0.95, 'sun')
      .block(-0.1, -0.51, 0, 0.26, 1.02, 0.97, 'cream')
      .block(0.05, -0.36, 0.97, 0.85, 0.7, 0.6, 'trunk')
      .block(0.05, -0.37, 0.97, 0.18, 0.72, 0.62, 'cream')
      .pane(-0.55, 0.15, 0.32, 0.24, 0.52, 'white');
  },
  fish(g) {
    flat(
      g,
      [
        [-0.95, 0.8],
        [-0.55, 1.2],
        [0, 1.36],
        [0.5, 1.14],
        [0.75, 0.8],
        [0.5, 0.46],
        [0, 0.24],
        [-0.55, 0.4],
      ],
      -0.16,
      0.32,
      OWN_ACCENT,
    );
    flat(
      g,
      [
        [0.6, 0.8],
        [1.15, 1.35],
        [1, 0.8],
        [1.15, 0.25],
      ],
      -0.08,
      0.16,
      OWN_TRIM,
    );
    flat(
      g,
      [
        [-0.1, 1.3],
        [0.1, 1.7],
        [0.45, 1.15],
      ],
      -0.06,
      0.12,
      OWN_TRIM,
    );
    disc(g, -0.55, 0.17, 0.92, 0.12, 'white');
    disc(g, -0.57, 0.18, 0.92, 0.06, 'dark');
    for (const s of [-0.1, 0.2]) bar(g, [s, 0.6], [s, 1.02], 0.16, 0.05, 0.02, OWN_TRIM);
  },
  ghost(g) {
    turned(
      g,
      0,
      0,
      [
        [0.6, 0.05],
        [0.56, 0.8],
        [0.45, 1.25],
        [0.22, 1.55],
        [0, 1.62],
      ],
      'white',
      18,
    );
    for (let i = 0; i < 6; i++) ball(g, Math.cos(i * 1.047) * 0.42, Math.sin(i * 1.047) * 0.42, 0.12, 0.19, 'white');
    for (const s of [-0.17, 0.17]) ball(g, s, 0.43, 1.08, 0.085, 'dark', 1.4);
    ball(g, 0, 0.5, 0.8, 0.1, 'dark', 1.2);
    for (const k of [-1, 1]) ball(g, k * 0.62, 0.12, 0.85, 0.16, 'white');
  },
  rocket(g) {
    turned(
      g,
      0,
      0,
      [
        [0.26, 0.25],
        [0.42, 0.6],
        [0.42, 1.25],
        [0.3, 1.6],
      ],
      'white',
      18,
    );
    turned(
      g,
      0,
      0,
      [
        [0.3, 1.6],
        [0.14, 1.9],
        [0, 2.02],
      ],
      'red',
      18,
    );
    for (const k of [-1, 1])
      flat(
        g,
        [
          [k * 0.36, 0.4],
          [k * 0.85, 0.1],
          [k * 0.8, 0.55],
          [k * 0.4, 0.95],
        ],
        -0.06,
        0.12,
        'red',
      );
    disc(g, 0, 0.44, 1.2, 0.2, 'roof');
    disc(g, 0, 0.45, 1.2, 0.14, 'blue');
    turned(
      g,
      0,
      0,
      [
        [0, -0.1],
        [0.2, 0.25],
      ],
      'sun',
    );
  },
  moon(g) {
    crescent(g, 0, 0.85, 0.84, 'sun');
    for (const [s, z, r] of [
      [0.42, 1.15, 0.17],
      [0.8, 0.8, 0.11],
    ])
      flat(
        g,
        Array.from({ length: 10 }, (_, i) => {
          const a = i * 0.6283 + 1.5708,
            q = i % 2 ? r * 0.45 : r;
          return [s + q * Math.cos(a), z + q * Math.sin(a)];
        }),
        0.1,
        0.06,
        'white',
      );
  },
  star(g) {
    flat(
      g,
      Array.from({ length: 10 }, (_, i) => {
        const a = i * 0.6283 + 1.5708,
          r = i % 2 ? 0.44 : 0.95;
        return [r * Math.cos(a), 0.82 + r * Math.sin(a)];
      }),
      -0.16,
      0.32,
      'sun',
    );
    for (const s of [-0.16, 0.16]) ball(g, s, 0.16, 0.92, 0.06, 'dark', 1.4);
    bar(g, [-0.12, 0.66], [0.12, 0.66], 0.16, 0.05, 0.02, 'dark');
  },
};
/* What hangs or stands along the back wall of the room, from `l` to `r`. */
const BACK = ROOM.back + 0.02,
  FLOOR = ROOM.floor,
  GOODS = ['pink', 'sun', 'leaf', 'blue', 'white', 'coral', 'red', OWN_ACCENT];
const shelves = (g, l, r, put) => {
  const m = (l + r) / 2,
    w = r - l;
  for (const z of [0.95, 1.5, 2.05]) {
    g.block(m, BACK, z - 0.06, w, 0.42, 0.06, 'trunk');
    for (let s = l + 0.22, i = 0; s < r - 0.12; s += 0.36, i++) put(s, BACK + 0.22, z, i + z * 7);
  }
};
const WALLS = {
  jars: (g, l, r) =>
    shelves(g, l, r, (s, y, z, i) =>
      turned(
        g,
        s,
        y,
        [
          [0.1, z],
          [0.12, z + 0.22],
          [0.07, z + 0.27],
          [0, z + 0.28],
        ],
        GOODS[Math.floor(noise(i) * 8)],
        8,
      ),
    ),
  bottles: (g, l, r) =>
    shelves(g, l, r, (s, y, z, i) =>
      turned(
        g,
        s,
        y,
        [
          [0.07, z],
          [0.07, z + 0.24],
          [0.03, z + 0.32],
          [0.03, z + 0.4],
          [0, z + 0.4],
        ],
        ['leaf', 'brick', 'sun', 'glass', OWN_ACCENT][Math.floor(noise(i) * 5)],
        8,
      ),
    ),
  loaves: (g, l, r) =>
    shelves(g, l, r, (s, y, z, i) =>
      noise(i) > 0.35
        ? ball(g, s, y, z + 0.1, 0.15, ['sun', 'trunk', 'cream'][Math.floor(noise(i * 3) * 3)], 0.7, 8)
        : g.block(s, y - 0.1, z, 0.24, 0.2, 0.16, 'sun'),
    ),
  fruit: (g, l, r) =>
    shelves(g, l, r, (s, y, z, i) => {
      for (const k of [-0.08, 0.08])
        ball(g, s + k, y + 0.06, z + 0.09, 0.095, ['red', 'sun', 'leaf', 'pink'][Math.floor(noise(Math.floor(i / 2) + z) * 4)], 1, 8);
    }),
  boxes: (g, l, r) =>
    shelves(g, l, r, (s, y, z, i) => g.block(s, y - 0.13, z, 0.2 + noise(i) * 0.1, 0.26, 0.16 + noise(i * 5) * 0.22, GOODS[Math.floor(noise(i * 2) * 8)])),
  toys: (g, l, r) =>
    shelves(g, l, r, (s, y, z, i) => {
      const paint = GOODS[Math.floor(noise(i * 2) * 8)];
      if (noise(i) < 0.35) {
        ball(g, s, y, z + 0.1, 0.1, paint, 1, 8);
        ball(g, s, y, z + 0.26, 0.085, paint, 1, 8);
      } else if (noise(i) < 0.7) g.block(s, y - 0.1, z, 0.2, 0.2, 0.2, paint).block(s, y - 0.06, z + 0.2, 0.13, 0.13, 0.13, 'sun');
      else ball(g, s, y, z + 0.13, 0.13, paint, 1, 8);
    }),
  plants: (g, l, r) =>
    shelves(g, l, r, (s, y, z, i) => {
      turned(
        g,
        s,
        y,
        [
          [0.07, z],
          [0.1, z + 0.14],
          [0, z + 0.14],
        ],
        'brick',
        8,
      );
      ball(g, s, y, z + 0.25, 0.14, i % 1 > 0.4 ? 'leaf' : 'leaf2', 1, 8);
      if (noise(i) > 0.45) ball(g, s + 0.04, y + 0.1, z + 0.32, 0.07, GOODS[Math.floor(noise(i * 4) * 3)], 1, 6);
    }),
  books: (g, l, r) => {
    g.block((l + r) / 2, BACK, FLOOR, r - l, 0.04, 2.2, 'trunk');
    for (const z of [0.4, 0.95, 1.5, 2.05]) {
      g.block((l + r) / 2, BACK, z - 0.06, r - l, 0.36, 0.06, 'trunk');
      spines(g, l + 0.05, r - 0.05, BACK + 0.08, z, 0.44);
    }
  },
  rail: (g, l, r) => {
    g.block((l + r) / 2, BACK + 0.3, 2.2, r - l, 0.05, 0.05, 'dark');
    for (let s = l + 0.2, i = 0; s < r - 0.1; s += 0.3, i++)
      flat(
        g,
        [
          [s - 0.1, 1.2 + noise(i) * 0.3],
          [s + 0.1, 1.2 + noise(i) * 0.3],
          [s + 0.13, 2.05],
          [s, 2.2],
          [s - 0.13, 2.05],
        ],
        BACK + 0.2,
        0.2,
        GOODS[Math.floor(noise(i * 3) * 8)],
      );
  },
  mirrors: (g, l, r) => {
    for (let i = 0; i < 3; i++) {
      const s = l + ((r - l) * (i + 0.5)) / 3;
      g.block(s, BACK, 0.9, 0.95, 0.05, 1.3, OWN_TRIM)
        .pane(s, 0.97, 0.8, 1.16, BACK + 0.07, 'glass')
        .block(s, BACK, 0.82, 1, 0.3, 0.06, 'trunk');
    }
  },
  frames: (g, l, r) => {
    for (let i = 0; i < 4; i++) {
      const s = l + ((r - l) * (i + 0.5)) / 4,
        z = 1.1 + (i % 2) * 0.3,
        h = 0.7 + noise(i) * 0.3;
      g.block(s, BACK, z, 0.82, 0.05, h, 'dark').pane(s, z + 0.06, 0.7, h - 0.12, BACK + 0.07, ['pink', 'blue', 'sun', 'leaf'][i]);
      ball(g, s + 0.12, BACK + 0.04, z + h * 0.45, 0.14, 'white', 1, 8);
    }
  },
  screens: (g, l, r) => {
    for (let i = 0; i < 3; i++) {
      const s = l + ((r - l) * (i + 0.5)) / 3;
      g.block(s, BACK, 1.15, 1.15, 0.07, 0.78, 'dark').pane(s, 1.21, 1.03, 0.66, BACK + 0.09, 'glass', 1);
      for (let k = 0; k < 3; k++) g.block(s - 0.2 + k * 0.06, BACK + 0.09, 1.66 - k * 0.15, 0.5 - k * 0.1, 0.01, 0.06, ['white', 'sun', 'pink'][k]);
    }
  },
  board: (g, l, r) => {
    const w = Math.min(3, r - l - 0.3),
      s = (l + r) / 2;
    g.block(s, BACK, 0.72, w + 0.14, 0.05, (w * 9) / 16 + 0.14, 'trunk').art(s, 0.79, w, (w * 9) / 16, BACK + 0.07, 'board');
  },
  tools: (g, l, r) => {
    g.block((l + r) / 2, BACK, 0.85, r - l, 0.04, 1.55, 'cream');
    for (let s = l + 0.3, i = 0; s < r - 0.2; s += 0.42, i++) {
      const z = 1.15 + (i % 2) * 0.5;
      bar(g, [s, z], [s + 0.06, z + 0.5], BACK + 0.05, 0.07, 0.06, 'trunk');
      g.block(s + 0.06, BACK + 0.05, z + 0.45, 0.26, 0.1, 0.13, i % 3 ? 'empty' : OWN_ACCENT);
    }
  },
  tanks: (g, l, r) => {
    for (let i = 0; i < 2; i++) {
      const w = (r - l) / 2 - 0.12,
        s = l + ((r - l) * (i + 0.5)) / 2;
      g.block(s, BACK, 0.75, w, 0.4, 0.1, 'dark').block(s, BACK, 0.85, w, 0.38, 1.05, 'blue').block(s, BACK, 1.9, w, 0.4, 0.1, 'dark');
      for (let k = 0; k < 4; k++)
        ball(g, s - w / 2 + 0.3 + k * 0.42, BACK + 0.4, 1.05 + noise(k + i * 5) * 0.65, 0.09, ['sun', 'red', 'white', 'coral'][k], 0.7, 8);
    }
  },
};
const machine = (g, s, y, z = FLOOR) => {
  g.block(s, y, z, 0.72, 0.6, 0.95, 'white');
  disc(g, s, y + 0.62, z + 0.45, 0.26, 'empty');
  disc(g, s, y + 0.63, z + 0.45, 0.2, 'blue');
};
const mini = (g, s, y, z, paint, isDog) => {
  ball(g, s, y, z + 0.22, 0.2, paint, 0.85, 10);
  ball(g, s + 0.2, y + 0.06, z + 0.42, 0.15, paint, 1, 10);
  for (const k of [-0.08, 0.08]) {
    ball(g, s + 0.2 + k, y + 0.04, z + 0.56, isDog ? 0.06 : 0.05, isDog ? 'dark' : paint, 1.3, 6);
    ball(g, s + 0.2 + k * 0.7, y + 0.2, z + 0.44, 0.022, 'dark', 1, 6);
  }
  bar(g, [s - 0.17, z + 0.25], [s - 0.36, z + 0.5], y, 0.06, 0.06, paint);
};
/* What stands in the room, each about 1.6 wide, and on the pavement before it. */
const FLOORS = {
  counter(g, s) {
    g.block(s, -0.45, FLOOR, 1.6, 0.55, 0.72, OWN_ACCENT).block(s, -0.5, FLOOR + 0.72, 1.72, 0.66, 0.07, OWN_TRIM);
    for (let i = 0; i < 3; i++)
      turned(
        g,
        s - 0.5 + i * 0.2,
        -0.15,
        [
          [0.05, 1.09],
          [0.07, 1.2],
          [0, 1.2],
        ],
        'white',
        8,
      );
    g.block(s + 0.45, -0.35, 1.09, 0.32, 0.26, 0.24, 'dark');
  },
  table(g, s) {
    g.lathe(
      -s,
      -0.35,
      [
        [0.05, FLOOR],
        [0.05, 0.92],
        [0.46, 0.95],
        [0.46, 1],
        [0, 1],
      ],
      ink('cream'),
      14,
    );
    for (const k of [-0.68, 0.68])
      turned(
        g,
        s + k,
        -0.3,
        [
          [0.17, FLOOR],
          [0.17, 0.68],
          [0, 0.68],
        ],
        OWN_ACCENT,
        10,
      );
    turned(
      g,
      s + 0.12,
      -0.25,
      [
        [0.05, 1],
        [0.07, 1.12],
        [0, 1.11],
      ],
      'white',
      8,
    );
    turned(
      g,
      s - 0.16,
      -0.4,
      [
        [0.04, 1],
        [0.05, 1.12],
        [0, 1.12],
      ],
      'glass',
      8,
    );
    ball(g, s - 0.16, -0.4, 1.2, 0.09, 'pink', 1, 8);
  },
  desk(g, s) {
    desk(g, s, -0.5, 1.5);
    papers(g, s - 0.35, -0.35, 4);
    spines(g, s + 0.1, s + 0.6, -0.4, FLOOR + 0.59, 0.3);
  },
  screen(g, s) {
    desk(g, s, -0.5, 1.5);
    g.block(s, -0.4, FLOOR + 0.74, 0.9, 0.05, 0.56, 'dark')
      .pane(s, FLOOR + 0.79, 0.8, 0.46, -0.34, 'glass', 1)
      .block(s, -0.38, FLOOR + 0.59, 0.12, 0.08, 0.16, 'dark')
      .block(s, -0.12, FLOOR + 0.59, 0.5, 0.16, 0.03, 'white');
  },
  vases(g, s) {
    for (const [k, h] of [
      [-0.45, 0.5],
      [0, 0.75],
      [0.45, 0.4],
    ]) {
      turned(
        g,
        s + k,
        -0.3,
        [
          [0.17, FLOOR],
          [0.22, FLOOR + h * 0.6],
          [0.14, FLOOR + h],
          [0, FLOOR + h],
        ],
        k ? OWN_ACCENT : 'white',
        10,
      );
      for (let i = 0; i < 5; i++)
        ball(
          g,
          s + k + (noise(i + h) - 0.5) * 0.3,
          -0.3 + (noise(i * 3) - 0.5) * 0.2,
          FLOOR + h + 0.12 + noise(i * 7 + h) * 0.26,
          0.1,
          ['pink', 'sun', 'leaf', 'white', 'red'][i],
          1,
          8,
        );
    }
  },
  mirror(g, s) {
    g.block(s, -0.75, FLOOR, 0.9, 0.06, 1.9, 'trunk').pane(s, FLOOR + 0.07, 0.76, 1.75, -0.67, 'glass');
    ball(g, s + 0.75, -0.6, 1.55, 0.13, 'cream');
    turned(
      g,
      s + 0.75,
      -0.6,
      [
        [0.2, FLOOR],
        [0.05, FLOOR + 0.06],
        [0.05, 0.9],
        [0.2, 1],
        [0.17, 1.4],
        [0, 1.45],
      ],
      OWN_ACCENT,
      10,
    );
  },
  bench(g, s) {
    desk(g, s, -0.55, 1.6);
    g.block(s - 0.45, -0.4, FLOOR + 0.59, 0.36, 0.3, 0.2, OWN_ACCENT)
      .block(s + 0.1, -0.35, FLOOR + 0.59, 0.5, 0.2, 0.06, 'trunk')
      .block(s + 0.58, -0.38, FLOOR + 0.59, 0.16, 0.2, 0.32, 'empty');
  },
  chair(g, s) {
    turned(
      g,
      s,
      -0.35,
      [
        [0.26, FLOOR],
        [0.26, 0.36],
        [0.06, 0.4],
        [0.06, 0.66],
      ],
      'empty',
      10,
    );
    g.block(s, -0.65, 0.66, 0.62, 0.6, 0.16, OWN_ACCENT)
      .block(s, -0.72, 0.8, 0.6, 0.14, 0.66, OWN_ACCENT)
      .block(s - 0.34, -0.6, 0.82, 0.08, 0.5, 0.16, 'dark')
      .block(s + 0.34, -0.6, 0.82, 0.08, 0.5, 0.16, 'dark');
  },
  mat(g, s) {
    g.block(s, -0.85, FLOOR + 0.01, 0.85, 1.35, 0.03, OWN_ACCENT);
    for (const k of [-0.18, 0.18]) ball(g, s + 0.72, -0.1 + k, FLOOR + 0.13, 0.13, 'dark');
    g.block(s + 0.72, -0.2, FLOOR + 0.1, 0.06, 0.3, 0.06, 'empty');
    ball(g, s - 0.1, -0.7, FLOOR + 0.32, 0.29, 'blue');
  },
  cat(g, s) {
    g.block(s, -0.55, FLOOR, 0.8, 0.6, 0.08, 'trunk').block(s, -0.3, FLOOR, 0.14, 0.14, 1.1, 'cream').block(s, -0.55, 1.4, 0.8, 0.6, 0.07, 'trunk');
    mini(g, s - 0.02, -0.25, 1.47, 'white', false);
    mini(g, s + 0.62, 0.1, FLOOR, 'sun', false);
  },
  camera(g, s) {
    for (const [a, b] of [
      [-0.22, 0.16],
      [0.22, 0.16],
      [0, -0.2],
    ])
      g.block(s + a, -0.2 + b, FLOOR, 0.05, 0.05, 0.95, 'dark');
    g.block(s, -0.35, 1.22, 0.5, 0.34, 0.34, 'dark')
      .block(s, -0.02, 1.3, 0.2, 0.14, 0.2, 'roof')
      .block(s + 0.72, -0.4, FLOOR, 0.05, 0.05, 1.35, 'dark')
      .block(s + 0.72, -0.4, 1.6, 0.5, 0.16, 0.5, 'dark')
      .pane(s + 0.72, 1.65, 0.4, 0.4, -0.22, 'lamp');
  },
  sofa(g, s) {
    g.block(s, -0.75, FLOOR + 0.1, 1.6, 0.65, 0.34, OWN_ACCENT)
      .block(s, -0.85, FLOOR + 0.1, 1.6, 0.22, 0.82, OWN_ACCENT)
      .block(s - 0.78, -0.8, FLOOR + 0.1, 0.18, 0.7, 0.52, OWN_ACCENT)
      .block(s + 0.78, -0.8, FLOOR + 0.1, 0.18, 0.7, 0.52, OWN_ACCENT)
      .block(s - 0.35, -0.6, FLOOR + 0.44, 0.36, 0.16, 0.32, 'sun');
  },
  mic(g, s) {
    turned(
      g,
      s,
      -0.2,
      [
        [0.24, FLOOR],
        [0.24, 0.35],
        [0.035, 0.38],
        [0.035, 1.45],
      ],
      'dark',
      10,
    );
    ball(g, s, -0.2, 1.55, 0.13, 'empty');
    g.block(s + 0.68, -0.6, FLOOR, 0.7, 0.45, 0.9, 'dark');
    disc(g, s + 0.68, -0.13, 0.62, 0.22, 'roof');
    disc(g, s + 0.68, -0.12, 1.02, 0.11, 'roof');
  },
  easel(g, s) {
    bar(g, [s - 0.45, FLOOR], [s, 1.95], -0.6, 0.07, 0.06, 'trunk');
    bar(g, [s + 0.45, FLOOR], [s, 1.95], -0.6, 0.07, 0.06, 'trunk');
    g.block(s, -0.55, 0.85, 1, 0.05, 0.85, 'white')
      .pane(s - 0.2, 1.2, 0.4, 0.36, -0.49, OWN_ACCENT)
      .pane(s + 0.2, 0.95, 0.36, 0.5, -0.49, 'sun')
      .block(s, -0.58, 0.78, 1.05, 0.14, 0.06, 'trunk');
  },
  toys(g, s) {
    for (const [k, z, paint] of [
      [-0.4, 0, 'red'],
      [-0.02, 0, 'blue'],
      [-0.22, 0.34, 'sun'],
      [0.4, 0, 'leaf'],
    ])
      g.block(s + k, -0.4, FLOOR + z, 0.34, 0.34, 0.34, paint);
    ball(g, s + 0.72, -0.15, FLOOR + 0.2, 0.2, 'coral');
  },
  bed(g, s) {
    g.block(s, -1, FLOOR, 1.5, 0.95, 0.3, 'trunk')
      .block(s, -0.98, FLOOR + 0.3, 1.46, 0.92, 0.16, 'white')
      .block(s + 0.22, -0.99, FLOOR + 0.36, 1.05, 0.96, 0.16, OWN_ACCENT);
    ball(g, s - 0.52, -0.5, FLOOR + 0.52, 0.2, 'white', 0.5);
  },
  washers(g, s) {
    machine(g, s - 0.4, -0.75);
    machine(g, s + 0.4, -0.75);
    g.block(s, -0.75, FLOOR + 0.95, 1.6, 0.6, 0.05, 'trunk')
      .block(s - 0.3, -0.6, FLOOR + 1, 0.4, 0.3, 0.14, 'white')
      .block(s + 0.25, -0.6, FLOOR + 1, 0.4, 0.3, 0.22, 'pink');
  },
  wheels(g, s) {
    for (const [k, r] of [
      [-0.4, 0.42],
      [0.45, 0.42],
    ]) {
      flat(g, circle(s + k, FLOOR + r, r), -0.4, 0.1, 'dark');
      disc(g, s + k, -0.28, FLOOR + r, r * 0.75, 'empty');
      disc(g, s + k, -0.27, FLOOR + r, 0.07, 'dark');
    }
    bar(g, [s - 0.4, 0.72], [s, 1.2], -0.35, 0.06, 0.06, OWN_ACCENT);
    bar(g, [s, 1.2], [s + 0.45, 0.72], -0.35, 0.06, 0.06, OWN_ACCENT);
    bar(g, [s - 0.15, 1.2], [s + 0.3, 1.2], -0.35, 0.06, 0.06, OWN_ACCENT);
    g.block(s - 0.15, -0.4, 1.24, 0.26, 0.16, 0.06, 'dark');
  },
  tank(g, s) {
    turned(
      g,
      s,
      -0.35,
      [
        [0.42, FLOOR],
        [0.42, 0.5],
        [0.38, 0.5],
        [0.38, 1.6],
        [0.42, 1.6],
        [0.42, 1.72],
        [0, 1.8],
      ],
      'glass',
      14,
    );
    ball(g, s, -0.05, 1, 0.22, 'leaf');
    for (const k of [-0.07, 0.07]) ball(g, s + k, 0.14, 1.05, 0.05, 'dark');
  },
  boxes(g, s) {
    g.block(s - 0.3, -0.6, FLOOR, 0.75, 0.6, 0.55, 'sun')
      .block(s - 0.3, -0.61, FLOOR, 0.14, 0.62, 0.56, 'cream')
      .block(s + 0.45, -0.5, FLOOR, 0.5, 0.5, 0.42, 'trunk')
      .block(s - 0.2, -0.55, FLOOR + 0.55, 0.5, 0.5, 0.4, 'trunk');
  },
};
const PAVEMENT = 0.1,
  FRONTS = {
    flowers: (g, s) => flowerStand(g, s, FRONT + 0.55),
    stools: (g, s) => cafeTable(g, s, FRONT + 0.75),
    pots(g, s) {
      for (const [k, r] of [
        [-0.3, 0.3],
        [0.32, 0.24],
      ]) {
        turned(
          g,
          s + k,
          FRONT + 0.5,
          [
            [r * 0.7, PAVEMENT],
            [r, 0.5],
            [0, 0.5],
          ],
          OWN_ACCENT,
          10,
        );
        ball(g, s + k, FRONT + 0.5, 0.85, r * 1.35, 'leaf', 1.15);
      }
    },
    bench(g, s) {
      g.block(s, FRONT + 0.35, 0.46, 1.3, 0.42, 0.07, 'trunk').block(s, FRONT + 0.3, 0.62, 1.3, 0.06, 0.34, 'trunk');
      for (const k of [-0.55, 0.55]) g.block(s + k, FRONT + 0.35, PAVEMENT, 0.08, 0.4, 0.36, 'dark');
    },
    menu(g, s) {
      g.block(s, FRONT + 0.5, PAVEMENT, 0.86, 0.07, 1.24, 'trunk').art(s, 0.2, 0.74, 1.073, FRONT + 0.58, 'menu');
    },
    crates(g, s) {
      for (const [k, paint] of [
        [-0.36, 'red'],
        [0.36, 'sun'],
      ]) {
        g.block(s + k, FRONT + 0.35, PAVEMENT, 0.66, 0.55, 0.4, 'trunk');
        for (let i = 0; i < 6; i++) ball(g, s + k - 0.2 + (i % 3) * 0.2, FRONT + 0.5 + Math.floor(i / 3) * 0.22, 0.54, 0.12, i % 4 ? paint : 'leaf', 1, 8);
      }
    },
    lanterns(g, s) {
      for (const k of [-0.4, 0.4]) {
        g.block(s + k, FRONT + 0.5, PAVEMENT, 0.06, 0.06, 2, 'dark');
        ball(g, s + k, FRONT + 0.6, 1.75, 0.22, 'red', 1.1);
        g.block(s + k, FRONT + 0.55, 1.46, 0.1, 0.1, 0.08, 'sun');
      }
    },
    pole(g, s) {
      turned(
        g,
        s,
        FRONT + 0.45,
        [
          [0.2, PAVEMENT],
          [0.2, 0.3],
        ],
        'dark',
        12,
      );
      for (let i = 0; i < 6; i++)
        turned(
          g,
          s,
          FRONT + 0.45,
          [
            [0.15, 0.3 + i * 0.22],
            [0.15, 0.52 + i * 0.22],
          ],
          ['red', 'white', 'blue'][i % 3],
          12,
        );
      ball(g, s, FRONT + 0.45, 1.75, 0.2, 'white');
    },
    dog(g, s) {
      mini(g, s, FRONT + 0.7, PAVEMENT, 'trunk', true);
      turned(
        g,
        s - 0.6,
        FRONT + 0.7,
        [
          [0.16, PAVEMENT],
          [0.12, 0.24],
          [0, 0.2],
        ],
        'blue',
        10,
      );
    },
    toys(g, s) {
      for (const [k, z, paint] of [
        [-0.3, 0, 'red'],
        [0.1, 0, 'blue'],
        [-0.1, 0.36, 'sun'],
      ])
        g.block(s + k, FRONT + 0.4, PAVEMENT + z, 0.36, 0.36, 0.36, paint);
      ball(g, s + 0.55, FRONT + 0.6, 0.34, 0.24, 'pink');
    },
    wheels(g, s) {
      for (const k of [-0.3, 0.3]) {
        flat(g, circle(s + k, 0.5, 0.4), FRONT + 0.4 + k * 0.2, 0.14, 'dark');
        disc(g, s + k, FRONT + 0.56 + k * 0.2, 0.5, 0.22, 'empty');
      }
    },
    cases(g, s) {
      g.block(s - 0.28, FRONT + 0.5, 0.16, 0.55, 0.3, 0.75, OWN_ACCENT)
        .block(s - 0.28, FRONT + 0.62, 0.91, 0.24, 0.06, 0.16, 'dark')
        .block(s + 0.35, FRONT + 0.5, 0.16, 0.42, 0.26, 0.5, 'sun')
        .block(s + 0.35, FRONT + 0.6, 0.66, 0.2, 0.06, 0.12, 'dark');
    },
    boxes(g, s) {
      g.block(s - 0.25, FRONT + 0.35, PAVEMENT, 0.66, 0.5, 0.5, 'sun')
        .block(s - 0.25, FRONT + 0.34, PAVEMENT, 0.12, 0.52, 0.51, 'cream')
        .block(s + 0.38, FRONT + 0.4, PAVEMENT, 0.46, 0.42, 0.36, 'trunk');
    },
  };

const doorOf = ({ door }) => door * 2.42,
  openOf = ({ door }) => (door > 0 ? [-3.2, 1.25] : [-1.25, 3.2]); // where the door is, and from where to where the room is open
const topOf = ({ storey }) => BASE + BAND + storey * 1.6;
/*
 * Its parts from the ground up, each a drawing of its own, so that they can come down one after another. `from`, `to`:
 * seconds after the press.
 */
function housePartsOf({ look, trade, second }, state) {
  const [l, r] = openOf(look),
    at = doorOf(look),
    top = topOf(look),
    isTaken = state === 'taken',
    middle = (l + r) / 2,
    trims = { wall: OWN_WALL, trim: OWN_TRIM };
  const parts = [
    {
      name: 'room',
      from: 0.15,
      to: 0.85,
      draw(g) {
        room(g, [l, r], [-HALF, HALF], trims);
        g.block(at, ROOM.front, 0, 2.38, FRONT - ROOM.front, ROOF, OWN_WALL);
        shopDoor(g, at, isTaken ? 'white' : OWN_ACCENT);
        if (isTaken) {
          g.block(at + look.door * -2.6, -0.7, FLOOR, 0.7, 0.6, 0.6, 'trunk')
            .block(at + look.door * -2.6, -0.71, 0.55, 0.72, 0.62, 0.08, 'cream')
            .block(at + look.door * -3.4, -0.4, FLOOR, 0.5, 0.5, 0.4, 'trunk');
          ladder(g, l + 0.5);
          tins(g, [
            [l + 1.2, 'sun'],
            [l + 1.55, OWN_ACCENT],
          ]);
          return;
        }
        WALLS[trade.wall](g, l + 0.1, r - 0.1);
        trade.floor.forEach((name, i) => FLOORS[name](g, l + ((r - l) * (i + 0.5)) / trade.floor.length));
      },
    },
  ];
  if (!isTaken)
    parts.push({
      name: 'front',
      from: 0.7,
      to: 1.1,
      draw(g) {
        trade.front.forEach((name, i) => FRONTS[name](g, i ? middle + (r - l) * 0.3 * -look.door : -look.door * 3.75));
        const z0 = ROOF - 0.12,
          z1 = ROOF - 0.5,
          out = FRONT + 0.75,
          stripes = 9,
          w = (r - l + 0.5) / stripes;
        for (let i = 0; i < stripes; i++) {
          const s = l - 0.25 + (i + 0.5) * w,
            paint = look.awning === 1 ? OWN_ACCENT : i % 2 ? OWN_TRIM : OWN_ACCENT;
          g.quad(
            [-s - w / 2, ROOM.front + 0.05, z0],
            [-s + w / 2, ROOM.front + 0.05, z0],
            [-s + w / 2, out, z1],
            [-s - w / 2, out, z1],
            unit([0, 0.38, 1]),
            ink(paint),
          );
          if (look.awning === 2) disc(g, s, out, z1, w / 2, paint);
          else g.block(s, out - 0.03, z1 - 0.2, w, 0.04, 0.2, paint);
        }
      },
    });
  parts.push({
    name: 'band',
    from: 0.95,
    to: 1.35,
    fall: 5,
    draw(g) {
      g.block(0, -1.9, BASE, HALF * 2 - 0.1, 2.55, BAND, OWN_WALL).block(0, -1.95, BASE + BAND - 0.1, HALF * 2 + 0.06, 2.68, 0.1, OWN_TRIM);
    },
  });
  if (look.storey)
    parts.push({
      name: 'storey',
      from: 1.2,
      to: 1.6,
      fall: 5,
      draw(g) {
        const z = BASE + BAND;
        g.block(0, -1.9, z, HALF * 2 - 0.4, 2.4, 1.6, OWN_WALL);
        for (let i = 0; i < look.panes; i++) {
          const s = ((i - (look.panes - 1) / 2) * 6.2) / look.panes;
          g.block(s, 0.5, z + 0.38, 0.95, 0.07, 1, OWN_TRIM)
            .pane(s, z + 0.45, 0.8, 0.86, 0.58, 'glass', noise(i + look.panes) > 0.25 ? 1 : 0.001)
            .block(s, 0.57, z + 0.3, 1, 0.2, 0.12, OWN_ACCENT);
          if (look.edge) for (const k of [-0.3, 0, 0.3]) ball(g, s + k, 0.68, z + 0.48, 0.12, (i + look.edge) % 2 ? 'pink' : 'leaf', 1, 6);
        }
      },
    });
  parts.push({
    name: 'roof',
    from: 1.45,
    to: 1.85,
    fall: 5,
    draw(g) {
      const w = HALF * 2 - (look.storey ? 0.4 : 0.1);
      g.block(0, -1.98, top, w + 0.2, 2.66, 0.14, OWN_TRIM);
      if (look.roof === 1) g.gable(-w / 2, -1.9, top + 0.14, w, 2.4, 0.85, ink(OWN_ACCENT), 0.18);
      else if (look.roof === 2)
        for (const [k, h] of [
          [1, 0.32],
          [0.62, 0.32],
          [0.34, 0.3],
        ].entries())
          g.block(0, 0.3, top + 0.14 + k * 0.31, w * h[0], 0.28, h[1], OWN_WALL).block(
            0,
            0.27,
            top + 0.14 + k * 0.31 + h[1] - 0.06,
            w * h[0] + 0.1,
            0.34,
            0.07,
            OWN_TRIM,
          );
      else if (look.roof === 3) {
        g.block(-2.7, -1.2, top + 0.14, 0.6, 0.6, 0.95, 'brick').block(-2.7, -1.25, top + 1.09, 0.72, 0.7, 0.1, 'white');
        g.block(0, 0.42, top + 0.14, w, 0.12, 0.3, OWN_ACCENT);
      } else for (let i = 0; i < 9; i++) g.block(((i - 4) * w) / 9, 0.4, top + 0.14, w / 13, 0.16, 0.36, i % 2 ? OWN_TRIM : OWN_ACCENT);
    },
  });
  parts.push({
    name: 'sign',
    from: 1.7,
    to: 2.1,
    fall: 3.5,
    draw(g) {
      const w = 5.5,
        h = (w * 300) / 1024;
      g.block(0, 0.65, BASE + 0.14, w + 0.16, 0.1, h + 0.12, look.edge === 1 ? OWN_ACCENT : 'dark').art(0, BASE + 0.2, w, h, 0.77, 'sign');
      for (const s of [-1.8, 0, 1.8]) g.block(s, 0.75, BASE + h + 0.22, 0.34, 0.3, 0.06, 'dark').block(s, 0.85, BASE + h + 0.18, 0.24, 0.18, 0.04, 'lamp');
    },
  });
  if (!isTaken) {
    const stand = look.roof === 1 ? top + 0.75 : look.roof === 2 ? top + 1.02 : top + 0.14,
      y = look.roof === 1 ? -0.7 : 0;
    parts.push({ name: 'emblem', from: 2.1, to: 2.5, at: [second ? -1.05 : 0, y, stand], grows: true, size: 1.15, draw: EMBLEMS[trade.emblem] });
    if (second) parts.push({ name: 'second', from: 2.25, to: 2.6, at: [1.35, y, stand], grows: true, size: 0.9, draw: EMBLEMS[second.emblem] });
    parts.push({
      name: 'couplet',
      from: 2.2,
      to: 2.6,
      fall: 1.5,
      draw(g) {
        // all three are read from the left, as the sign above them is: a pun read backwards is none
        const w = 0.4,
          h = (w * 704) / 128;
        g.art(at - 0.76, 0.16, w, h, FRONT + 0.1, 'up')
          .art(at + 0.76, 0.16, w, h, FRONT + 0.1, 'down')
          .art(at, 2.36, 1.72, (1.72 * 112) / 420, FRONT + 0.13, 'top')
          .art(at - 0.02, 1.12, 0.52, 0.52, FRONT + 0.12, 'luck');
      },
    });
    parts.push({
      name: 'flags',
      from: 2.3,
      to: 2.7,
      fall: 1,
      draw(g) {
        if (state === 'busy') for (let i = 0; i < 9; i++) ball(g, 3.5 - i * 0.875, FRONT + 0.1, BASE - 0.02, 0.08, 'lamp', 1, 6);
        else
          for (let i = 0; i < 17; i++) {
            const s = -3.5 + i * 0.44,
              z = BASE + BAND - 0.02 - Math.sin(((i / 16) * Math.PI * 3) % Math.PI) * 0.16;
            g.tri(
              [-s + 0.14, 0.86, z],
              [-s - 0.14, 0.86, z],
              [-s, 0.86, z - 0.3],
              [
                [0, 1, 0],
                [0, 1, 0],
                [0, 1, 0],
              ],
              ink(['sun', 'pink', 'blue', 'coral', 'leaf'][i % 5]),
            );
          }
      },
    });
  }
  return parts;
}
const LOT_TOP = PAVEMENT + 0.04; // the soil of the lot lies on the pavement
const drawLot = g => {
  g.block(0, -1.8, PAVEMENT, 7.6, 4.6, LOT_TOP - PAVEMENT, 'trunk');
  for (let i = 0; i < 22; i++) ball(g, -3.5 + noise(i) * 7, -1.5 + noise(i + 40) * 3.6, 0.16, 0.1 + noise(i * 3) * 0.1, i % 3 ? 'leaf' : 'leaf2', 0.8, 6);
  for (let i = 0; i < 10; i++) g.block(-3.7 + i * 0.82, -1.95, 0.1, 0.1, 0.06, 0.95, 'white');
  g.block(0, -1.97, 0.5, 7.6, 0.04, 0.09, 'white').block(0, -1.97, 0.82, 7.6, 0.04, 0.09, 'white');
};
const drawRent = g => {
  for (const s of [-0.8, 0.8]) g.block(s, 0.3, 0.1, 0.1, 0.1, 1.7, 'trunk');
  g.block(0, 0.4, 0.72, 2.6, 0.08, 1.72, 'trunk').art(0, 0.78, 2.46, 1.6, 0.5, 'rent');
};

/* ---------- Its lettering ---------- */
const FACE = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif'; // the visitor's letters: the faces of the page hold only those the page has itself, and a link for more would send the name away
const pageFace = () => getComputedStyle(root()).fontFamily;
const isPale = color => {
  const [r, g, b] = color.match(/[\da-f]{2}/gi).map(c => parseInt(c, 16));
  return r * 0.3 + g * 0.59 + b * 0.11 > 150;
};
const JOINS_TWO = /^[和与及跟加兼&+]$/,
  PARTS_HERE = /[的 、，；·]$/,
  STOP = /^[，。？！、；：…）」』》]/,
  OPENS = /[（「『《]$/;
const INSIDE_A_WORD = 6,
  AT_A_GOOD_PLACE = 1.6; // in letters off the middle
/* One row, or two about as long, parted between words: after 的 or before 和 where that is near. */
function rowsOf(name) {
  const long = lengthOf(name);
  if (long <= ROW_ROOM) return [name];
  const wordFrom = new Map();
  let at = 0;
  for (const word of clausesOf(name).flat()) {
    wordFrom.set(at, word);
    at += word.length;
  }
  let best = 0,
    least = Infinity,
    sum = 0;
  at = 0;
  for (const letter of graphemes(name)) {
    const next = wordFrom.get(at),
      before = name.slice(0, at),
      isBetween = next !== undefined && !STOP.test(next) && !OPENS.test(before),
      isGood = isBetween && (JOINS_TWO.test(next) || PARTS_HERE.test(before)),
      cost = Math.abs(sum - long / 2) + (isBetween ? 0 : INSIDE_A_WORD) - (isGood ? AT_A_GOOD_PLACE : 0);
    if (at && cost < least) {
      least = cost;
      best = at;
    }
    sum += roomOf(letter);
    at += letter.length;
  }
  return [name.slice(0, best).trim(), name.slice(best).trim()];
}
const penOf = (width, height) => {
  const pen = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true });
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  return pen;
};
function write(pen, rows, x, y, w, h, face, most = Infinity) {
  // as large as the place allows
  pen.font = `900 100px ${face}`;
  const widest = Math.max(...rows.map(row => pen.measureText(row).width), 1),
    size = Math.min((w / widest) * 100, h / rows.length / 1.12, most);
  pen.font = `900 ${size}px ${face}`;
  rows.forEach((row, i) => pen.fillText(row, x + w / 2, y + h / 2 + (i - (rows.length - 1) / 2) * size * 1.12 + size * 0.04));
  return size;
}
/* `board`: the two rows on the empty ground. */
function sheetOfShop(shop, board = copy.board) {
  const pen = penOf(SHEET, SHEET),
    face = pageFace(),
    on = (name, back, front) => {
      const [x, y, w, h] = ON_SHEET[name];
      pen.fillStyle = back;
      pen.fillRect(x, y, w, h);
      pen.fillStyle = front;
      return [x, y, w, h];
    };
  write(pen, board.split('\n'), ...on('rent', '#fff6e0', '#26304d'), face, 74);
  write(pen, [copy.slow], ...on('slow', '#1f5142', '#fff0d2'), face, 84);
  if (!shop) return pen.canvas;
  const {
      look,
      name,
      trade,
      couplet: [up, down, top],
    } = shop,
    back = { wall: isPale(look.wall) ? '#ffffff' : look.trim, cream: '#fff6e0', dark: '#26304d', accent: look.accent }[look.sign],
    front = isPale(back) ? (look.sign === 'cream' ? '#26304d' : isPale(look.wall) ? '#26304d' : look.wall) : '#ffffff';
  const [x, y, w, h] = on('sign', back, front);
  if (look.edge === 2) {
    pen.lineWidth = 8;
    pen.strokeStyle = front;
    pen.strokeRect(x + 16, y + 16, w - 32, h - 32);
  }
  write(pen, rowsOf(name), x + 52, y + 34, w - 104, h - 68, FACE, 200);
  const RED = '#c8281e',
    GOLD = '#ffe08a';
  for (const [place, line] of [
    ['up', up],
    ['down', down],
  ]) {
    const [x, y, w, h] = on(place, RED, GOLD),
      each = h / 7.3;
    pen.font = `900 ${each * 0.86}px ${face}`;
    [...line].forEach((letter, i) => pen.fillText(letter, x + w / 2, y + h / 2 + (i - 3) * each));
  }
  write(pen, [top], ...on('top', RED, GOLD), face, 92);
  {
    const [x, y, w, h] = ON_SHEET.luck,
      m = w / 2;
    pen.save();
    pen.translate(x + m, y + h / 2);
    pen.beginPath();
    pen.moveTo(0, -m);
    pen.lineTo(m, 0);
    pen.lineTo(0, m);
    pen.lineTo(-m, 0);
    pen.closePath();
    pen.fillStyle = RED;
    pen.fill();
    pen.fillStyle = GOLD;
    pen.font = `900 62px ${face}`;
    pen.fillText('福', 0, 3);
    pen.restore();
  }
  {
    const [x, y, w, h] = on('board', '#24503f', '#f4fff4'),
      first = graphemes(trade.noun).slice(0, 4).join('');
    write(pen, [first], x + 24, y + 18, w * 0.55, h * 0.4, face, 84);
    pen.fillStyle = '#ffd98a';
    for (let i = 0; i < 3; i++) pen.fillRect(x + 34, y + 136 + i * 32, 210 - i * 46, 9);
    pen.lineWidth = 8;
    pen.strokeStyle = '#ff9a86';
    pen.beginPath();
    pen.arc(x + 350, y + 140, 58, 0, 5.2);
    pen.stroke();
  }
  {
    const [x, y, w] = on('menu', '#2b2f3f', '#ffd98a');
    write(pen, [cut(trade.noun, 4)], x + 14, y + 16, w - 28, 70, face, 50);
    pen.fillStyle = '#e8e4d8';
    for (let i = 0; i < 5; i++) {
      pen.fillRect(x + 22, y + 112 + i * 33, 86 + ((i * 37) % 40), 9);
      pen.fillRect(x + w - 48, y + 112 + i * 33, 26, 9);
    }
  }
  return pen.canvas;
}
const wear = ({ wall, trim, accent }) => {
  for (const [name, color] of [
    ['wall', wall],
    ['trim', trim],
    ['accent', accent],
  ])
    root().style.setProperty(`--t-mine-${name}`, color);
}; // the painter takes every colour from the style sheet

export { FACE, FLOOR, LOT_TOP, SHEET, WIDE, doorOf, drawLot, drawRent, housePartsOf, openOf, pageFace, penOf, placesOn, rowsOf, sheetOfShop, topOf, wear, write };
