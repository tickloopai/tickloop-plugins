import { ink, noise } from './paint.mjs';

const unit = a => {
  const l = Math.hypot(...a);
  return a.map(v => v / l);
};
class Shape {
  constructor() {
    this.data = [];
  }
  tri(
    a,
    b,
    c,
    n,
    paint,
    lit = 0,
    uv = [
      [0, 0],
      [0, 0],
      [0, 0],
    ],
  ) {
    for (const [i, p] of [a, b, c].entries()) this.data.push(...p, ...n[i], paint, lit, ...uv[i]);
  }
  quad(a, b, c, d, n, paint, lit = 0) {
    this.tri(a, b, c, [n, n, n], paint, lit);
    this.tri(a, c, d, [n, n, n], paint, lit);
    return this;
  }
  box(x, y, z, w, d, h, paint) {
    const X = x + w,
      Y = y + d,
      Z = z + h;
    this.quad([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], [0, 0, 1], paint);
    this.quad([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z], [0, 1, 0], paint);
    this.quad([x, y, z], [X, y, z], [X, y, Z], [x, y, Z], [0, -1, 0], paint);
    this.quad([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z], [1, 0, 0], paint);
    this.quad([x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z], [-1, 0, 0], paint);
    return this;
  }
  windows(x, y, z, w, d, h, across, deep, floors, chance = 0.6) {
    // on all four faces, since the visitor can walk around it
    const e = 0.015,
      pane = (i, n, len) => [((i + 0.22) * len) / n, ((i + 0.78) * len) / n];
    for (let f = 0; f < floors; f++) {
      const a = z + ((f + 0.28) * h) / floors,
        b = z + ((f + 0.8) * h) / floors;
      for (let i = 0; i < across; i++) {
        const [l, r] = pane(i, across, w);
        for (const [Y, n] of [
          [y + d + e, 1],
          [y - e, -1],
        ])
          this.quad(
            [x + l, Y, a],
            [x + r, Y, a],
            [x + r, Y, b],
            [x + l, Y, b],
            [0, n, 0],
            ink('glass'),
            noise(x * 3 + y * 7 + f * 13 + i * 5 + n) < chance ? 1 : 0.001,
          );
      }
      for (let i = 0; i < deep; i++) {
        const [l, r] = pane(i, deep, d);
        for (const [X, n] of [
          [x + w + e, 1],
          [x - e, -1],
        ])
          this.quad(
            [X, y + l, a],
            [X, y + r, a],
            [X, y + r, b],
            [X, y + l, b],
            [n, 0, 0],
            ink('glass'),
            noise(x * 5 + y * 3 + f * 11 + i * 9 + n) < chance ? 1 : 0.001,
          );
      }
    }
    return this;
  }
  gable(x, y, z, w, d, h, paint, over = 0.14) {
    // a roof whose ridge runs along x
    const m = y + d / 2,
      X = x + w,
      Y = y + d,
      t = z + h,
      run = unit([0, h, d / 2]),
      back = [0, -run[1], run[2]];
    this.quad([x - over, Y + over, z - 0.05], [X + over, Y + over, z - 0.05], [X + over, m, t], [x - over, m, t], run, paint);
    this.quad([x - over, y - over, z - 0.05], [X + over, y - over, z - 0.05], [X + over, m, t], [x - over, m, t], back, paint);
    for (const [e, n] of [
      [X, 1],
      [x, -1],
    ])
      this.tri(
        [e, y, z],
        [e, Y, z],
        [e, m, t],
        [
          [n, 0, 0],
          [n, 0, 0],
          [n, 0, 0],
        ],
        ink('cream'),
      );
    return this;
  }
  front(x0, z0, x1, z1, y, paint, lit = 0) {
    return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], paint, lit);
  } // flat, seen from the street
  dial(x, y, z, r, paint, sides = 16) {
    // a disc, seen from the street
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * 6.2832,
        b = ((i + 1) / sides) * 6.2832;
      this.tri(
        [x, y, z],
        [x + r * Math.cos(a), y, z + r * Math.sin(a)],
        [x + r * Math.cos(b), y, z + r * Math.sin(b)],
        [
          [0, 1, 0],
          [0, 1, 0],
          [0, 1, 0],
        ],
        paint,
      );
    }
    return this;
  }
  taper(w, d, z, h, top, paint) {
    // a block around the middle whose upper end is `top` of its foot
    const foot = [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
      ],
      up = ([x, y]) => [x * top, y * top, z + h];
    foot.forEach((a, i) => {
      const b = foot[(i + 1) % 4],
        out = unit([a[0] + b[0], a[1] + b[1], 0]);
      this.quad([...a, z], [...b, z], up(b), up(a), unit([out[0], out[1], (((i % 2 ? w : d) / 2) * (1 - top)) / h]), paint);
    });
    return this.quad(...foot.map(up), [0, 0, 1], paint);
  }
  lathe(x, y, rings, paint, sides = 14) {
    // rings: [radius, z], from the foot up, or they are lit from inside; turned like wood
    for (let k = 0; k + 1 < rings.length; k++)
      for (let i = 0; i < sides; i++) {
        const [r0, z0] = rings[k],
          [r1, z1] = rings[k + 1],
          a = (i / sides) * 6.2832,
          b = ((i + 1) / sides) * 6.2832;
        const p = (r, t, z) => [x + r * Math.cos(t), y + r * Math.sin(t), z],
          slope = r0 - r1,
          rise = z1 - z0,
          n = t => (rise || slope ? unit([Math.cos(t) * rise, Math.sin(t) * rise, slope || 0]) : [0, 0, 1]);
        const A = p(r0, a, z0),
          B = p(r0, b, z0),
          C = p(r1, b, z1),
          D = p(r1, a, z1),
          na = n(a),
          nb = n(b);
        this.tri(A, B, C, [na, nb, nb], paint);
        this.tri(A, C, D, [na, nb, na], paint);
      }
    return this;
  }
  ball(x, y, z, r, paint, squash = 1, sides = 12) {
    const at = (u, v) => {
      const n = [Math.sin(v) * Math.cos(u), Math.sin(v) * Math.sin(u), Math.cos(v)];
      return [[x + n[0] * r, y + n[1] * r, z + n[2] * r * squash], n];
    };
    for (let j = 0; j < sides / 2; j++)
      for (let i = 0; i < sides; i++) {
        const u = (i / sides) * 6.2832,
          U = ((i + 1) / sides) * 6.2832,
          v = (j / sides) * 6.2832,
          V = ((j + 1) / sides) * 6.2832;
        const [A, a] = at(u, v),
          [B, b] = at(U, v),
          [C, c] = at(U, V),
          [D, d] = at(u, V);
        this.tri(A, B, C, [a, b, c], paint);
        this.tri(A, C, D, [a, c, d], paint);
      }
    return this;
  }
}

export { Shape, unit };
