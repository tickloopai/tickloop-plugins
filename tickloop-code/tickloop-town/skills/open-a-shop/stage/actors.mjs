import { Street } from './buildings.mjs';
import { TINTED, ink } from './paint.mjs';
import { HOME, Thing, cross, minus } from './painter.mjs';
import { unit } from './shape.mjs';

/*
 * The people of the acts, with nothing of a page behind them. One is 1 high and faces the visitor (+y); right and left
 * are their own. A person is a handful of shapes, each with a place of its own, so that they can look, lift a hand and
 * walk.
 */
const mat = (...m) => new Float32Array(m);
const times = (...all) =>
  all.reduce((a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  });
const shift = (x, y, z) => mat(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1),
  stretch = (x, y = x, z = x) => mat(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
const aboutX = a => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return mat(1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1);
}; // more than 0: the front goes up
const aboutY = a => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return mat(c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1);
};
const aboutZ = a => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return mat(c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
}; // more than 0: turns to the visitor's right
const pointOf = (m, [x, y, z]) => [0, 1, 2].map(r => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k);
const smooth = k => {
  const x = Math.max(0, Math.min(1, k));
  return x * x * (3 - 2 * x);
};
const RAD = Math.PI / 180;

/* What the body measures, in parts of its height */
const NECK = 0.6,
  HEAD = { r: 0.19, up: 0.165 },
  SHOULDER = { x: 0.115, z: 0.525 },
  HIP = { x: 0.058, z: 0.235 },
  ARM = 0.14;
const FACE_UP = NECK + HEAD.up; // where the middle of the face is
const SMOOTH = 28,
  SITTING = 1.4,
  SEAT = 0.15; // radians the legs go forward; where the skirt ends, in parts of the height

class Clay extends Street {
  // shapes for bodies
  tube(points, r, paint, sides = 8) {
    for (let i = 1; i < points.length; i++) this.rod(points[i - 1], points[i], r, paint, sides);
    for (const p of points) this.ball(...p, r, ink(paint), 1, sides);
    return this;
  }
  rod(a, b, r, paint, sides = 8) {
    const d = unit(minus(b, a)),
      x = unit(cross(Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], d)),
      y = cross(d, x),
      at = (from, k) => {
        const n = x.map((v, i) => v * Math.cos(k) + y[i] * Math.sin(k));
        return [from.map((v, i) => v + n[i] * r), n];
      };
    for (let i = 0; i < sides; i++) {
      const k = (i / sides) * 6.2832,
        K = ((i + 1) / sides) * 6.2832,
        [A, na] = at(a, k),
        [B, nb] = at(a, K),
        [C] = at(b, K),
        [D] = at(b, k);
      this.tri(A, B, C, [na, nb, nb], ink(paint));
      this.tri(A, C, D, [na, nb, na], ink(paint));
    }
    return this;
  }
  /*
   * A spot on the head, bent as the head is: seen from the side nothing of it stands out. Laid with its middle on the
   * head.
   */
  spot(x, z, rx, rz, out, paint, sides = 18) {
    const R = HEAD.r,
      on = (k, a) => {
        const p = [x + Math.cos(a) * rx * k, 0, z + Math.sin(a) * rz * k];
        p[1] = Math.sqrt(R * R - p[0] ** 2 - p[2] ** 2) - R;
        const n = unit([p[0], p[1] + R, p[2]]);
        return [p.map((v, i) => v + n[i] * out), n];
      };
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * 6.2832,
        b = ((i + 1) / sides) * 6.2832,
        [M, m] = on(0, 0),
        [A, na] = on(0.55, a),
        [B, nb] = on(0.55, b),
        [C, nc] = on(1, b),
        [D, nd] = on(1, a);
      this.tri(M, A, B, [m, na, nb], ink(paint));
      this.tri(A, D, C, [na, nd, nc], ink(paint));
      this.tri(A, C, B, [na, nc, nb], ink(paint));
    }
    return this;
  }
  drop(x, y, z, [rx, ry, rz], paint, sides = 14) {
    // a ball of three sizes
    const from = this.data.length;
    this.ball(0, 0, 0, 1, ink(paint), 1, sides);
    for (let i = from; i < this.data.length; i += 10) {
      const d = this.data,
        n = unit([d[i + 3] / rx, d[i + 4] / ry, d[i + 5] / rz]);
      d[i] = d[i] * rx + x;
      d[i + 1] = d[i + 1] * ry + y;
      d[i + 2] = d[i + 2] * rz + z;
      d[i + 3] = n[0];
      d[i + 4] = n[1];
      d[i + 5] = n[2];
    }
    return this;
  }
}
const onFace = (yaw, up, out = 0) => {
  const r = HEAD.r + out;
  return [-Math.sin(yaw) * Math.cos(up) * r, Math.cos(yaw) * Math.cos(up) * r, Math.sin(up) * r];
};
const thingOf = (shape, hasShade = true) => new Thing(shape, [HOME], hasShade);

/* ---------- The face: the same few pieces for everybody ---------- */
const SUNK = -0.0045,
  SPOT = 0.0024; // how deep a line lies in the head, how far a spot lies above it
const mouthLine = (wide, bend) => {
  const points = Array.from({ length: 9 }, (_, i) => {
    const k = i / 4 - 1;
    return onFace(k * wide, -0.36 + bend * k * k, SUNK);
  });
  return thingOf(new Clay().tube(points, 0.0075, 'dark', 8), false);
};
const FACE = (() => {
  const eye = new Clay()
    .spot(0, 0, 0.0245, 0.036, SPOT, 'dark', 22)
    .spot(-0.008, 0.014, 0.0085, 0.0105, SPOT + 0.0012, 'white', 14)
    .spot(0.008, -0.014, 0.0045, 0.0055, SPOT + 0.0012, 'white', 10);
  const bitten = thingOf(
    new Clay().tube(
      Array.from({ length: 13 }, (_, i) => onFace((i / 6 - 1) * 0.085, -0.37 - 0.012 * Math.sin((i / 12) * 6.283) + 0.008 * (i / 6 - 1), SUNK * 0.5)),
      0.0055,
      'dark',
      8,
    ),
    false,
  );
  const grin = new Clay();
  for (let i = 0; i < 14; i++) {
    const at = (k, z) => onFace((k / 7 - 1) * 0.2, z + 0.035 * (k / 7 - 1) ** 2, 0.003),
      depth = k => -0.33 - 0.15 * Math.sqrt(Math.max(0, 1 - (k / 7 - 1) ** 2)),
      n = [0, 1, 0];
    grin.quad(at(i, -0.33), at(i + 1, -0.33), at(i + 1, depth(i + 1)), at(i, depth(i)), n, ink('brick'));
  }
  grin.tube(
    Array.from({ length: 9 }, (_, i) => onFace((i / 4 - 1) * 0.2, -0.33 + 0.035 * (i / 4 - 1) ** 2, 0)),
    0.0045,
    'dark',
    8,
  );
  return {
    eye: thingOf(eye, false),
    brow: thingOf(
      new Clay().tube(
        [
          [-0.03, -0.002, -0.003],
          [0, 0.001, 0.004],
          [0.03, -0.002, -0.003],
        ],
        0.0078,
        'dark',
      ),
      false,
    ),
    blush: thingOf(new Clay().spot(0, 0, 0.032, 0.02, 0.0014, 'blush'), false),
    mouths: {
      smile: mouthLine(0.17, 0.1),
      soft: mouthLine(0.11, 0.045),
      frown: mouthLine(0.12, -0.075),
      flat: mouthLine(0.1, 0),
      held: mouthLine(0.045, -0.012),
      bitten,
      grin: thingOf(grin, false),
      small: thingOf(new Clay().spot(0, 0, 0.02, 0.026, SPOT, 'brick'), false),
      open: thingOf(new Clay().spot(0, 0, 0.03, 0.032, SPOT, 'brick'), false),
    },
  };
})();
/*
 * How a face says it. `brow`: how high, and its inner end up (worried) or down; `lid`: how far the eyes are open;
 * `head`: down or up, `droop`: the shoulders.
 */
const MOODS = {
  calm: { brow: [0, 0.06], lid: 1, mouth: 'smile', blush: 0.75, head: 0, droop: 0 },
  glad: { brow: [0.02, 0.1], lid: 0.92, mouth: 'grin', blush: 1.25, head: 0.05, droop: -0.012 },
  worried: { brow: [0.012, 0.5], lid: 0.95, mouth: 'frown', blush: 0.6, head: -0.05, droop: 0.012 },
  surprised: { brow: [0.028, 0.16], lid: 1.22, mouth: 'open', blush: 0.7, head: 0.06, droop: -0.02 },
  tired: { brow: [-0.008, 0.34], lid: 0.5, mouth: 'flat', blush: 0.5, head: -0.14, droop: 0.025 },
  soft: { brow: [0.006, 0.14], lid: 0.96, mouth: 'soft', blush: 0.95, head: 0, droop: 0 }, // between sad and glad
  biting: { brow: [0.006, 0.36], lid: 0.9, mouth: 'bitten', blush: 0.7, head: -0.04, droop: 0.006 }, // on her lip
  holding: { brow: [0.03, 0.3], lid: 1.1, mouth: 'held', blush: 1.15, head: 0.02, droop: -0.022 }, // her breath
  firm: { brow: [-0.004, -0.2], lid: 0.95, mouth: 'flat', blush: 0.7, head: 0, droop: -0.008 },
};

/* ---------- What the hands do: where the right and the left hand are, and how a thing lies in them ---------- */
const both = (x, y, z) => ({ r: [x, y, z], l: [-x, y, z] });
const ARMS = {
  down: both(0.17, 0.03, 0.275),
  clasp: both(0.028, 0.165, 0.42),
  hips: both(0.135, 0.05, 0.34),
  behind: both(0.04, -0.15, 0.35),
  cover: both(0.185, 0.1, 0.67),
  catch: both(0.27, 0.13, 0.66),
  cheer: both(0.23, 0.06, 0.78),
  read: { r: [0.03, 0.235, 0.5], l: [-0.045, 0.21, 0.455], tip: -0.9 },
  pages: { r: [0.142, 0.222, 0.47], l: [-0.142, 0.222, 0.47], tip: -0.9 },
  call: { r: [0.205, 0.05, 0.72], l: [-0.165, 0.06, 0.33], tip: 0, side: 1.25 },
  show: { r: [0.2, 0.235, 0.6], l: [-0.165, 0.04, 0.31] },
  lift: { r: [0.13, 0.2, 0.7], l: [-0.17, 0.03, 0.275], tip: -0.2 },
  raise: { r: [0.24, 0.05, 0.77], l: [-0.165, 0.04, 0.31] },
  point: { r: [0.09, 0.25, 0.55], l: [-0.135, 0.05, 0.34] },
  chin: { r: [0.045, 0.185, 0.58], l: [-0.03, 0.165, 0.43] },
  write: { r: [0.055, 0.205, 0.52], l: [-0.06, 0.235, 0.42], tip: 2.09 },
  film: { r: [0.06, 0.2, 0.73], l: [-0.06, 0.2, 0.7] },
  wipe: { r: [0.1, 0.25, 0.44], l: [-0.13, 0.16, 0.42] },
  hold: { r: [0.1, 0.19, 0.45], l: [-0.1, 0.19, 0.45], tip: -0.5 },
  hug: both(0.2, 0.23, 0.47),
};
const HELD = {
  suitcase: thingOf(
    new Clay()
      .box(-0.045, -0.12, -0.25, 0.09, 0.22, 0.17, ink('red'))
      .rod([0, -0.06, -0.09], [0, -0.06, -0.02], 0.008, 'dark', 6)
      .rod([0, 0.04, -0.09], [0, 0.04, -0.02], 0.008, 'dark', 6)
      .rod([0, -0.06, -0.02], [0, 0.04, -0.02], 0.01, 'dark', 6),
  ),
  phone: thingOf(
    new Clay()
      .box(-0.036, -0.007, -0.045, 0.072, 0.014, 0.14, ink('dark'))
      .box(-0.03, -0.0085, -0.037, 0.06, 0.002, 0.124, ink('glow'))
      .drop(0.02, 0.008, 0.078, [0.008, 0.003, 0.008], 'grey', 8),
  ),
  papers: thingOf(new Clay().box(-0.13, -0.004, -0.06, 0.26, 0.008, 0.19, ink('white')).box(-0.11, -0.012, -0.05, 0.25, 0.006, 0.19, ink('cream'))),
  book: thingOf(new Clay().box(-0.1, -0.015, -0.08, 0.2, 0.04, 0.17, ink('red')).box(-0.094, -0.009, -0.074, 0.196, 0.028, 0.162, ink('white'))),
  notebook: thingOf(
    new Clay()
      .box(-0.1, -0.012, -0.06, 0.2, 0.014, 0.16, ink('red'))
      .box(-0.092, 0.002, -0.052, 0.184, 0.006, 0.144, ink('white'))
      .rod([0.06, 0.03, 0.02], [0.1, 0.1, 0.13], 0.006, 'dark', 6),
  ),
  camera: thingOf(
    new Clay()
      .box(-0.075, -0.03, -0.05, 0.15, 0.06, 0.1, ink('dark'))
      .box(-0.03, -0.025, 0.05, 0.06, 0.045, 0.025, ink('dark'))
      .drop(0, 0.04, 0, [0.04, 0.03, 0.04], 'grey', 14)
      .drop(0, 0.062, 0, [0.026, 0.014, 0.026], 'glass', 12)
      .drop(0.052, 0.032, 0.03, [0.009, 0.005, 0.009], 'red', 8),
  ),
  cloth: thingOf(new Clay().drop(0, 0.02, -0.02, [0.075, 0.055, 0.018], 'sun', 12)),
  cup: thingOf(
    new Clay()
      .lathe(
        0,
        0,
        [
          [0.036, -0.03],
          [0.05, 0.055],
        ],
        ink('white'),
        14,
      )
      .lathe(
        0,
        0,
        [
          [0.046, 0.045],
          [0, 0.045],
        ],
        ink('trunk'),
        14,
      ),
  ),
};

const HATS = {
  straw: thingOf(
    new Clay()
      .lathe(
        0,
        -0.035,
        [
          [0.36, 0.06],
          [0.365, 0.078],
          [0.27, 0.1],
          [0.262, 0.25],
          [0.18, 0.315],
          [0, 0.325],
        ],
        ink('sun'),
        28,
      )
      .lathe(
        0,
        -0.035,
        [
          [0.276, 0.1],
          [0.274, 0.155],
          [0.26, 0.155],
        ],
        ink('red'),
        28,
      ),
  ),
};

/* ---------- One person, as the register or a shop describes them ---------- */
const BUILDS = {
  plain: [
    [0.118, 0.2],
    [0.138, 0.32],
    [0.132, 0.44],
    [0.118, 0.53],
    [0.06, 0.59],
    [0, 0.6],
  ],
  flared: [
    [0.215, 0.15],
    [0.2, 0.17],
    [0.158, 0.3],
    [0.122, 0.43],
    [0.112, 0.53],
    [0.06, 0.59],
    [0, 0.6],
  ],
  round: [
    [0.15, 0.17],
    [0.2, 0.25],
    [0.208, 0.34],
    [0.17, 0.48],
    [0.125, 0.55],
    [0.06, 0.6],
    [0, 0.61],
  ],
};
/* How far its middle a coat goes at a height, both in parts of the person. */
const roundAt = (build, h) => {
  const all = BUILDS[build],
    i = all.findIndex(([, z]) => z > h);
  if (i < 1) return 0;
  const [[r, z], [R, Z]] = [all[i - 1], all[i]];
  return r + ((R - r) * (h - z)) / (Z - z);
};
const HAIR = { y: -0.02, z: 0.034, r: 0.1985 }; // a second ball behind the face: where the two meet is the hairline
const STYLES = ['short', 'bun', 'long', 'curls', 'plaits', 'cap', 'ponytail']; // of hair, as headOf makes it
function headOf({ hair, style, glasses, moustache, coat }) {
  const g = new Clay().ball(0, 0, 0, HEAD.r, ink('skin'), 1, SMOOTH).drop(...onFace(0, -0.1, 0.003), [0.014, 0.013, 0.012], 'skin', 10);
  for (const k of [-1, 1]) g.drop(k * HEAD.r, -0.005, -0.01, [0.02, 0.028, 0.036], 'skin', 12);
  g.ball(0, HAIR.y, HAIR.z, HAIR.r, ink(hair), 1, SMOOTH);
  if (style === 'ponytail') {
    for (const [yaw, up, w, tall] of [
      [-0.5, 0.62, 0.062, 0.05],
      [-0.12, 0.66, 0.075, 0.05],
      [0.34, 0.62, 0.066, 0.05],
      [0.86, 0.36, 0.04, 0.085],
      [-0.92, 0.34, 0.04, 0.09],
    ])
      g.drop(...onFace(yaw, up, -0.004), [w, 0.026, tall], hair, 14);
    g.drop(0, -0.085, 0.222, [0.058, 0.055, 0.036], 'red', 16);
  }
  if (style === 'short')
    for (const [yaw, up, w] of [
      [-0.42, 0.7, 0.06],
      [-0.05, 0.74, 0.06],
      [0.32, 0.7, 0.062],
    ])
      g.drop(...onFace(yaw, up, 0.002), [w, 0.03, 0.042], hair, 12);
  if (style === 'bun') {
    g.drop(0, -0.05, 0.25, [0.075, 0.075, 0.066], hair, 18);
    for (const [yaw, w] of [
      [-0.34, 0.085],
      [0.3, 0.085],
    ])
      g.drop(...onFace(yaw, 0.62, -0.002), [w, 0.024, 0.046], hair, 14);
  }
  if (style === 'long') {
    g.drop(0, -0.1, -0.07, [0.175, 0.1, 0.2], hair, 18);
    for (const [yaw, w] of [
      [-0.5, 0.075],
      [-0.08, 0.08],
      [0.36, 0.08],
    ])
      g.drop(...onFace(yaw, 0.64, -0.002), [w, 0.026, 0.055], hair, 14);
  }
  if (style === 'curls') {
    for (let i = 0; i < 34; i++) {
      const a = i * 2.39996,
        up = 1.35 - (i / 33) * 1.75,
        r = 0.185,
        x = Math.cos(a) * Math.cos(up) * r,
        y = Math.sin(a) * Math.cos(up) * r - 0.035;
      if (y > 0.1 && up < 0.5) continue;
      g.ball(x, y, Math.sin(up) * r + 0.045, 0.064, ink(hair), 1, 12);
    }
  }
  if (style === 'plaits') {
    for (const k of [-1, 1]) {
      for (const [x, y, z, r] of [
        [0.19, -0.03, 0.0, 0.05],
        [0.222, -0.012, -0.055, 0.046],
        [0.238, 0.004, -0.11, 0.042],
        [0.244, 0.016, -0.162, 0.036],
      ])
        g.ball(k * x, y, z, r, ink(hair), 1, 14);
      g.drop(k * 0.246, 0.02, -0.2, [0.044, 0.034, 0.02], 'red', 12).drop(k * 0.246, 0.022, -0.238, [0.026, 0.024, 0.032], hair, 12);
    }
    for (const [yaw, w] of [
      [-0.34, 0.085],
      [0.3, 0.085],
    ])
      g.drop(...onFace(yaw, 0.62, -0.002), [w, 0.024, 0.046], hair, 14);
  }
  if (style === 'cap') {
    g.lathe(
      0,
      -0.012,
      [
        [0.208, 0.06],
        [0.222, 0.11],
        [0.19, 0.2],
        [0.1, 0.25],
        [0, 0.262],
      ],
      ink(coat),
      SMOOTH,
    ).drop(0, 0.15, 0.078, [0.13, 0.1, 0.014], coat, 18);
  }
  if (moustache) for (const k of [-1, 1]) g.drop(...onFace(k * 0.13, -0.25, 0.008), [0.036, 0.016, 0.017], hair, 12);
  if (glasses) {
    for (const k of [-1, 1]) {
      const [x, y, z] = onFace(k * 0.33, -0.02, 0.016);
      g.tube(
        Array.from({ length: 17 }, (_, i) => [
          x + Math.cos((i / 8) * Math.PI) * 0.046,
          y - Math.abs(Math.cos((i / 8) * Math.PI) > 0 ? 1 : 0) * 0,
          z + Math.sin((i / 8) * Math.PI) * 0.046,
        ]),
        0.006,
        'dark',
        6,
      );
      g.rod([x + k * -0.046 * -1, y, z], [k * -HEAD.r * 1.01, 0.0, z], 0.005, 'dark', 6);
    }
    g.rod(onFace(-0.09, -0.01, 0.02), onFace(0.09, -0.01, 0.02), 0.005, 'dark', 6);
  }
  return g;
}
function bodyOf({ coat, build, scarf, tie }) {
  const g = new Clay().lathe(0, 0, BUILDS[build], ink(coat), 24);
  const [[low, z]] = BUILDS[build];
  g.lathe(
    0,
    0,
    [
      [0, z],
      [low, z],
    ],
    ink('dark'),
    24,
  );
  if (scarf) {
    g.lathe(
      0,
      0.005,
      [
        [0.08, 0.535],
        [0.125, 0.555],
        [0.132, 0.585],
        [0.115, 0.615],
        [0.07, 0.625],
      ],
      ink(scarf),
      20,
    ).drop(0.055, roundAt(build, 0.44) - 0.012, 0.47, [0.03, 0.022, 0.085], scarf, 12);
  }
  if (tie) g.drop(0, 0.115, 0.56, [0.018, 0.014, 0.015], tie, 8).drop(0, 0.137, 0.47, [0.02, 0.01, 0.075], tie, 10);
  if (build === 'flared') for (const at of [0.46, 0.28, 0.22]) g.ball(-0.03, roundAt(build, at) - 0.006, at, 0.0125, ink('cream'), 1, 8);
  if (!scarf && !tie)
    g.lathe(
      0,
      0.004,
      [
        [0.085, 0.555],
        [0.1, 0.575],
        [0.085, 0.6],
      ],
      ink('white'),
      18,
    );
  return g;
}
const limb = (paint, end, r) =>
  new Clay()
    .lathe(
      0,
      0,
      [
        [r * 0.92, -ARM],
        [r, 0],
      ],
      ink(paint),
      12,
    )
    .ball(0, 0, 0, r, ink(paint), 1, 12)
    .ball(0, 0, -ARM, r * 0.92, ink(paint), 1, 12)
    .drop(0, 0, end ? -ARM - 0.02 : -ARM, end ? [r * 0.98, r * 0.98, r * 0.98] : [r * 0.9, r * 0.9, r * 0.9], end ?? paint, 12);
const legOf = shoe =>
  new Clay()
    .lathe(
      0,
      0,
      [
        [0.046, -0.19],
        [0.048, 0.03],
      ],
      ink('dark'),
      12,
    )
    .drop(0, 0.018, -0.212, [0.046, 0.07, 0.03], shoe, 14);
const tailOf = hair => {
  const g = new Clay();
  for (const [y, z, r] of [
    [0, 0.035, 0.062],
    [-0.045, 0.055, 0.074],
    [-0.1, 0.04, 0.078],
    [-0.145, -0.01, 0.075],
    [-0.17, -0.075, 0.066],
    [-0.178, -0.14, 0.054],
    [-0.17, -0.195, 0.038],
    [-0.155, -0.235, 0.02],
  ])
    g.ball(0, y, z, r, ink(hair), 1, 16);
  return g;
};
const PEOPLE = new Map();
/* The shapes of one person, made once. They follow from the look alone: two shops may use one id for two people. */
function personOf(look) {
  const key = JSON.stringify(look);
  if (!PEOPLE.has(key))
    PEOPLE.set(key, {
      head: thingOf(headOf(look)),
      body: thingOf(bodyOf(look)),
      upper: thingOf(limb(look.coat, null, 0.043)),
      fore: thingOf(limb(look.coat, 'skin', 0.04)),
      leg: thingOf(legOf(look.style === 'ponytail' ? 'cream' : 'trunk')),
      tail: look.style === 'ponytail' && thingOf(tailOf(look.hair)),
    });
  return PEOPLE.get(key);
}
/* Two bones from a shoulder to a hand; the elbow goes out, back and down. */
function elbowOf(from, hand, side) {
  let d = minus(hand, from);
  const long = Math.min(Math.hypot(...d), ARM * 1.985);
  d = unit(d);
  const half = long / 2,
    off = Math.sqrt(Math.max(0, ARM * ARM - half * half)),
    hint = [side * 0.75, -0.45, -0.65],
    along = hint.reduce((s, v, i) => s + v * d[i], 0),
    out = unit(hint.map((v, i) => v - along * d[i]));
  return { elbow: from.map((v, i) => v + d[i] * half + out[i] * off), hand: from.map((v, i) => v + d[i] * long) };
}
const hangingFrom = (a, b) => {
  const z = unit(minus(a, b)),
    x = unit(cross(Math.abs(z[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], z)),
    y = cross(z, x);
  return mat(...x, 0, ...y, 0, ...z, 0, ...a, 1);
}; // what hangs from a down to b

/*
 * All parts of one person, as they stand now. `now`: s, y, z, turn, mood (a mix of MOODS), hands, tip and side of what
 * is held, holds, look [to the right, up], roll (the head to one side), stride (how far it has come, in its own steps),
 * pace (0 stands, 1 walks, 2 runs), sits (from 0 to 1), wears, sink, lean, talk (how far the mouth is open for a sound,
 * or null), blink (1 open), sway.
 */
function partsOf(person, tall, now) {
  const { mood, hands, look, pace } = now,
    parts = [],
    swing = Math.sin(now.stride * Math.PI * 2),
    step = Math.min(1, pace) * 0.5 + Math.max(0, pace - 1) * 0.42,
    bob = Math.abs(Math.cos(now.stride * Math.PI * 2)) * 0.022 * Math.min(1.6, pace),
    low = now.sink;
  const root = times(shift(-now.s, now.y, now.z), aboutZ(now.turn), stretch(tall)),
    put = (thing, pose, coat) => parts.push({ thing, pose, coat });
  for (const k of [1, -1])
    put(
      person.leg,
      times(root, aboutX(-now.lean), shift(k * HIP.x, 0, HIP.z - low * 0.6), aboutX(k * swing * step + SITTING * now.sits), stretch(1, 1, 1 - low * 2.2)),
    );
  const trunk = times(root, shift(0, 0, bob - low), aboutX(-now.lean - pace * 0.07), aboutY(now.sway * 0.5));
  put(person.body, trunk);
  for (const [k, hand] of [
    [1, hands.r],
    [-1, hands.l],
  ]) {
    const from = [k * SHOULDER.x, 0, SHOULDER.z - mood.droop],
      free = now.free,
      to = [hand[0], hand[1] - k * swing * step * 0.3 * free, hand[2] + Math.max(0, pace - 1) * 0.1 * free + now.breath * 0.004],
      { elbow, hand: end } = elbowOf(from, to, k);
    put(person.upper, times(trunk, hangingFrom(from, elbow)));
    put(person.fore, times(trunk, hangingFrom(elbow, end)));
    if (k === 1) now.right = end;
    else now.left = end;
  }
  if (now.holds in HELD) {
    const at = ['papers', 'notebook', 'camera'].includes(now.holds) ? mix(now.right, now.left, 0.5) : now.right;
    put(HELD[now.holds], times(trunk, shift(at[0], at[1] + 0.03, at[2] + 0.02), aboutZ(-now.side), aboutX(now.tip), aboutZ(now.shake ?? 0)));
  }
  now.handsAt = { right: pointOf(trunk, now.right), left: pointOf(trunk, now.left) };
  const head = times(
    trunk,
    shift(0, 0, NECK - mood.droop * 0.6 + now.breath * 0.003),
    aboutZ(look[0]),
    aboutX(look[1] + mood.head),
    aboutY(now.roll + now.sway),
    shift(0, 0, HEAD.up),
  );
  put(person.head, head);
  if (now.wears in HATS) put(HATS[now.wears], head);
  if (person.tail)
    put(
      person.tail,
      times(
        head,
        shift(0.012, -0.09, 0.235),
        aboutZ(-look[0] * 0.5),
        aboutX(-pace * 0.35 - Math.abs(swing) * 0.15 * pace - now.breath * 0.02),
        aboutY(swing * 0.3 * Math.min(1, pace) - now.sway * 2.4 - now.roll * 0.8),
      ),
    );
  const lay = (thing, yaw, up, out, ...more) => {
      const [x, y, z] = onFace(yaw, up, out);
      put(thing, times(head, shift(x, y, z), aboutZ(yaw), aboutX(up), ...more));
    },
    [glanceS, glanceUp] = now.glance;
  for (const k of [1, -1]) {
    const open = Math.max(0.08, mood.lid * now.blink);
    lay(FACE.eye, k * 0.33 + glanceS * 0.13, -0.02 + glanceUp * 0.1, 0.0036 * Math.max(0, 1 - open * open), stretch(1, 1, open)); // half shut it is less bent than the head: it comes out so far that its ends do not sink in
    lay(FACE.brow, k * 0.34, 0.3 + mood.brow[0] * 5, 0.001, aboutY(-k * mood.brow[1]), stretch(1, 0.5, 1));
    lay(FACE.blush, k * 0.62, -0.24, 0, stretch(mood.blush, 1, mood.blush));
  }
  if (now.talk !== null) lay(FACE.mouths.small, 0, -0.37, 0.001, stretch(1.05 - now.talk * 0.2, 1, 0.25 + now.talk));
  else if (['open'].includes(now.mouth)) lay(FACE.mouths.open, 0, -0.4, 0.001, stretch(0.8, 1, 1));
  else put(FACE.mouths[now.mouth], head);
  now.headAt = pointOf(head, [0, 0, 0]);
  return parts;
}

/* Those who only pass by: one shape for all of them, in the colour each copy brings. */
function passer() {
  const COAT = 'mine-accent',
    look = { coat: COAT, hair: 'dark', style: 'short', build: 'plain' },
    one = personOf(look),
    g = new Clay(),
    coat = ink(COAT);
  const parts = partsOf(one, 1, {
    s: 0,
    y: 0,
    z: 0,
    turn: 0,
    mood: MOODS.calm,
    mouth: 'smile',
    hands: { ...ARMS.down },
    tip: 0,
    side: 0,
    free: 1,
    holds: 'nothing',
    look: [0, 0],
    glance: [0, 0],
    roll: 0,
    stride: 0.06,
    pace: 0.7,
    sits: 0,
    sink: 0,
    lean: 0,
    talk: null,
    blink: 1,
    breath: 0,
    sway: 0,
  });
  for (const {
    thing: { mesh },
    pose,
  } of parts)
    for (let i = 0; i < mesh.length; i += 10) {
      const at = pointOf(pose, mesh.subarray(i, i + 3)),
        n = [0, 1, 2].map(r => pose[r] * mesh[i + 3] + pose[4 + r] * mesh[i + 4] + pose[8 + r] * mesh[i + 5]);
      g.data.push(...at, ...n, mesh[i + 6] === coat ? TINTED : mesh[i + 6], mesh[i + 7], mesh[i + 8], mesh[i + 9]);
    }
  return g;
}

export { STYLES, ARMS, BUILDS, Clay, FACE_UP, HATS, HEAD, HELD, MOODS, RAD, SEAT, aboutX, aboutY, aboutZ, hangingFrom, mix, partsOf, passer, personOf, pointOf, roundAt, shift, smooth, stretch, thingOf, times };
