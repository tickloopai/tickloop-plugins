// Draws the stage's own triangles without a browser, onto a canvas of our own. Close to the town, not the same: no cast
// shadows, a system font, and the visitor's own lot is empty. What a reader sees is judged in a browser.
import { ROOM } from '../stage/buildings.mjs';
import { PAINT } from '../stage/paint.mjs';
import { FAR, NEAR, SUN, lookAt, multiply } from '../stage/painter.mjs';
import { eyeOf } from '../stage/place.mjs';
import { box, fitted, ink, lay, line, plain, save } from './picture.mjs';
import { lightOf } from './paper.mjs';

const FLOATS = 10, PLACE_FLOATS = 7, BYTES = 4; // of a corner in a mesh, of a place, of a pixel
const NEAREST = 0.4; // units before the eye
const DARK = 0.02; // from this much night on, rooms shine out
const SKY_ENDS = 0.62; // how far down the sky changes its colour
const ROOM_LIGHT = { from: ROOM.front - 0.07, to: ROOM.front + 0.35, low: ROOM.floor + 0.03, high: ROOM.top - 0.03 }; // as painter.mjs has it: whole up to `from`, gone at `to`
const UNMOVED = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const PLAIN_LIGHT = { above: '#ffffff', below: '#ffffff' };

export class Canvas {
  /** `isPlain`: on white, for the pictures of people. `rooms`: from where to where the lit rooms reach, in the painter's x. */
  constructor(w, h, hour = 'day', { isPlain = false, rooms = [] } = {}) {
    const { paints, sun, sky, night, above, below } = { ...lightOf(hour), ...(isPlain && PLAIN_LIGHT) };
    Object.assign(this, { w, h, night, sun, air: sky, rooms, colour: new Float32Array(w * h * 3), depth: new Float32Array(w * h).fill(Infinity) });
    this.paints = PAINT.map((_, i) => paints.slice(i * 3, i * 3 + 3).map(v => v ** 2.2));
    const [top, low] = [rgbOf(above), rgbOf(below)];
    for (let y = 0; y < h; y++) {
      const k = Math.min(1, y / h / SKY_ENDS);
      for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) this.colour[(y * w + x) * 3 + c] = top[c] + (low[c] - top[c]) * k;
    }
  }
  camera(view) {
    const { to, far, u, x, y } = view, { w, h } = this;
    this.matrix = multiply(new Float32Array([(2 * u * far) / w, 0, 0, 0, 0, (2 * u * far) / h, 0, 0, 1 - (2 * x) / w, (2 * y) / h - 1, (FAR + NEAR) / (NEAR - FAR), -1, 0, 0, (2 * FAR * NEAR) / (NEAR - FAR), 0]), lookAt(eyeOf(view), to));
  }
  /** Where a point of the painter's x, y, z lies in the picture, and how deep. */
  onScreen([x, y, z]) {
    const m = this.matrix, row = r => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r], w = row(3);
    return [((row(0) / w + 1) / 2) * this.w, ((1 - row(1) / w) / 2) * this.h, w];
  }
  /** Cuts off what lies behind the eye: the ground reaches from before the reader to far behind them. */
  cut(mesh, pose) {
    const m = multiply(this.matrix, pose), deep = v => m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15];
    let isWhole = true;
    for (let i = 0; i < mesh.length && isWhole; i += FLOATS) isWhole = m[3] * mesh[i] + m[7] * mesh[i + 1] + m[11] * mesh[i + 2] + m[15] >= NEAREST;
    if (isWhole) return mesh;
    const out = [];
    for (let i = 0; i < mesh.length; i += FLOATS * 3) {
      const corners = [0, 1, 2].map(k => Array.from(mesh.slice(i + k * FLOATS, i + (k + 1) * FLOATS))), kept = [];
      corners.forEach((a, k) => {
        const b = corners[(k + 1) % 3], da = deep(a), db = deep(b);
        if (da >= NEAREST) kept.push(a);
        if (da >= NEAREST !== db >= NEAREST) {
          const part = (NEAREST - da) / (db - da);
          kept.push(a.map((v, n) => (n === 6 ? v : v + (b[n] - v) * part)));
        }
      });
      for (let k = 2; k < kept.length; k++) out.push(...kept[0], ...kept[k - 1], ...kept[k]);
    }
    return out;
  }
  /** A thing of the stage at each of its places. */
  drawThing({ mesh, places }, sheet) {
    for (let i = 0; i < places.length; i += PLACE_FLOATS) {
      const [x, y, z, turn, size, coat, tall] = places.subarray(i, i + PLACE_FLOATS), c = Math.cos(turn) * size, s = Math.sin(turn) * size;
      this.draw(mesh, new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, size * tall, 0, x, y, z, 1]), sheet, coat);
    }
  }
  /** `pose`: a matrix; `sheet`: the picture all words and works of the street lie on. */
  draw(given, pose = UNMOVED, sheet, coat = 0) {
    const mesh = this.cut(given, pose), { w, h } = this;
    const at = i => [0, 1, 2].map(r => pose[r] * mesh[i] + pose[4 + r] * mesh[i + 1] + pose[8 + r] * mesh[i + 2] + pose[12 + r]);
    const turned = i => {
      const n = [0, 1, 2].map(r => pose[r] * mesh[i + 3] + pose[4 + r] * mesh[i + 4] + pose[8 + r] * mesh[i + 5]), l = Math.hypot(...n) || 1;
      return n.map(v => v / l);
    };
    for (let i = 0; i < mesh.length; i += FLOATS * 3) {
      const world = [at(i), at(i + FLOATS), at(i + 2 * FLOATS)], flat = world.map(p => this.onScreen(p));
      if (flat.some(p => p[2] < NEAREST * 0.9)) continue;
      const [[ax, ay], [bx, by], [cx, cy]] = flat, area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-6) continue;
      const left = Math.max(0, Math.floor(Math.min(ax, bx, cx))), right = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), top = Math.max(0, Math.floor(Math.min(ay, by, cy))), low = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      if (left > right || top > low) continue;
      const paint = mesh[i + 6] < 0 ? coat : mesh[i + 6], name = PAINT[paint], base = this.paints[paint], isLit = name === 'glass' && mesh[i + 7] > 0.5 && this.night > 0, picture = name === 'art' && sheet;
      const shades = [0, 1, 2].map(k => this.light(world[k], turned(i + k * FLOATS), name)), uv = [0, 1, 2].map(k => [mesh[i + k * FLOATS + 8], mesh[i + k * FLOATS + 9]]), weight = flat.map(p => 1 / p[2]);
      for (let y = top; y <= low; y++)
        for (let x = left; x <= right; x++) {
          const px = x + 0.5, py = y + 0.5, k1 = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / area, k2 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area, k0 = 1 - k1 - k2;
          if (k0 < -1e-4 || k1 < -1e-4 || k2 < -1e-4) continue;
          const deep = 1 / (k0 * weight[0] + k1 * weight[1] + k2 * weight[2]), spot = y * w + x;
          if (deep >= this.depth[spot]) continue;
          let colour = base;
          if (picture) {
            const part = n => (k0 * uv[0][n] * weight[0] + k1 * uv[1][n] * weight[1] + k2 * uv[2][n] * weight[2]) * deep;
            const column = Math.min(picture.w - 1, Math.max(0, Math.floor(part(0) * picture.w))), row = Math.min(picture.h - 1, Math.max(0, Math.floor(part(1) * picture.h))), o = (row * picture.w + column) * BYTES;
            if (picture.data[o + 3] < 128) continue;
            colour = [0, 1, 2].map(c => (picture.data[o + c] / 255) ** 2.2);
          }
          this.depth[spot] = deep;
          for (let c = 0; c < 3; c++) {
            let v = colour[c] * (k0 * shades[0][c] + k1 * shades[1][c] + k2 * shades[2][c]);
            if (name === 'art') v = Math.max(v, colour[c] * 0.72);
            if (isLit) v = [1.1, 0.72, 0.26][c];
            if (name === 'glow') v = colour[c] * 1.15;
            if (name === 'lamp') v += ([1.4, 1.1, 0.6][c] - v) * this.night;
            this.colour[spot * 3 + c] = Math.min(1, v) ** (1 / 2.2);
          }
        }
    }
  }
  /** The light at a point, near enough to the painter's own. */
  light([x, y, z], n, name) {
    const slope = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]), up = n[2] * 0.5 + 0.5, sun = 0.8 + (0.3 - 0.8) * this.night;
    const light = [0.3, 0.27, 0.24].map((low, c) => (low + (this.air[c] - low) * up) * 0.66 + this.sun[c] * slope * sun);
    if (this.night > DARK && y > ROOM.front)
      for (const [left, right] of this.rooms) {
        const d = [Math.min(right, Math.max(left, x)) - x, ROOM.front - y, Math.min(ROOM.top, Math.max(ROOM.floor, z)) - z], r2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, l = Math.sqrt(r2) || 1;
        const k = (0.9 * this.night * Math.max(((n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l) * 0.6 + 0.4, 0)) / (1 + r2 * 0.5);
        [1, 0.7, 0.34].forEach((v, c) => { light[c] += v * k; });
      }
    const [low, high] = y > ROOM_LIGHT.from ? [ROOM_LIGHT.low, ROOM_LIGHT.high] : [ROOM.floor - 0.01, ROOM.top + 0.01];
    if (y <= ROOM.back - 0.01 || z <= low || z >= high || !this.rooms.some(([left, right]) => x > left && x < right)) return light;
    const out = Math.min(1, Math.max(0, (y - ROOM_LIGHT.from) / (ROOM_LIGHT.to - ROOM_LIGHT.from))), indoors = 1 - out * out * (3 - 2 * out);
    const k = 1.05 * (0.6 + 0.5 * Math.max((n[0] * 0.4 + n[1] * 0.6 + n[2] * 0.69) * 0.75 + 0.25, 0)), lamps = name === 'art' ? [1, 1, 1] : [k, k * 0.89, k * 0.72];
    return light.map((v, c) => v + (lamps[c] - v) * indoors);
  }
  picture() {
    const { w, h } = this, data = new Uint8Array(w * h * BYTES);
    for (let i = 0; i < w * h; i++) {
      for (let c = 0; c < 3; c++) data[i * BYTES + c] = Math.round(Math.min(1, Math.max(0, this.colour[i * 3 + c])) * 255);
      data[i * BYTES + 3] = 255;
    }
    return { w, h, data };
  }
}

const GAP = 5, NAME = 15, NAME_HIGH = 22, TITLE = 20, TITLE_HIGH = 34;
/** Lays pictures side by side, each `wide` pixels wide (or as it is) and with its name under it. */
export function sheet(pictures, { across, wide, names, title, back = '#222222', front = '#dddddd' }) {
  const small = pictures.map((one) => wide ? fitted(one, [0, 0, one.w, one.h], wide, Math.round(one.h * wide / one.w)) : one), w = Math.max(...small.map((one) => one.w)) + GAP * 2, h = Math.max(...small.map((one) => one.h)) + GAP * 2 + (names ? NAME_HIGH : 0), top = title ? TITLE_HIGH : 0;
  const whole = plain(w * across, top + h * Math.ceil(small.length / across), back), spot = (i) => [i % across * w, top + Math.floor(i / across) * h]; small.forEach((one, i) => { const [x, y] = spot(i); lay(whole, one, x + Math.round((w - one.w) / 2), y + GAP); });
  return ink(whole, `${title ? line(title, whole.w / 2, GAP, TITLE, front, { from: 'middle' }) : ''}${(names ?? []).map((name, i) => { const [x, y] = spot(i); return line(name, x + w / 2, y + h - NAME_HIGH, NAME, front, { from: 'middle' }); }).join('')}`);
}
export { box, fitted, ink, lay, line, plain, save };
