// Pictures without a browser and without programs to install: letters by resvg, WebP by libwebp, both in vendor/. A picture is { w, h, data }, four bytes a pixel.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { initWasm, Resvg } from './vendor/resvg/index.mjs';
import openReader from './vendor/webp/webp_dec.js';
import openWriter from './vendor/webp/webp_enc.js';

const BYTES = 4, QUALITY = 82;
const FONTS = [process.env.SKETCH_FONT, '/System/Library/Fonts/Hiragino Sans GB.ttc', '/System/Library/Fonts/STHeiti Medium.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 'C:\\Windows\\Fonts\\msyhbd.ttc', 'C:\\Windows\\Fonts\\msyh.ttc'], file = FONTS.find((one) => one && existsSync(one));
const WEBP = { quality: QUALITY, target_size: 0, target_PSNR: 0, method: 4, sns_strength: 50, filter_strength: 60, filter_sharpness: 0, filter_type: 1, partitions: 0, segments: 4, pass: 1, show_compressed: 0, preprocessing: 0, autofilter: 0, partition_limit: 0, alpha_compression: 1, alpha_filtering: 1, alpha_quality: 100, lossless: 0, exact: 0, image_hint: 0, emulate_jpeg_size: 0, thread_level: 0, low_memory: 0, near_lossless: 100, use_delta_palette: 0, use_sharp_yuv: 0 }; // the package's own values, but for the quality
const at = (name) => new URL(`./vendor/${name}`, import.meta.url), open = (make, name) => make({ noInitialRun: true, instantiateWasm: (imports, done) => { const made = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(at(name))), imports); done(made); return made.exports; } });
await initWasm(readFileSync(at('resvg/index_bg.wasm')));
const [reader, writer] = await Promise.all([open(openReader, 'webp/webp_dec.wasm'), open(openWriter, 'webp/webp_enc.wasm')]);
/** Read when the first letter is drawn: who only measures needs no font. */
let font;
const fontNow = () => { if (!file) throw new Error('a Chinese font is missing, and a picture with letters needs one: install Noto Sans CJK (Debian and Ubuntu: apt install fonts-noto-cjk; Fedora: dnf install google-noto-sans-cjk-ttc-fonts), or name a font file with SKETCH_FONT=<file>'); return (font ??= { fontBuffers: [readFileSync(file)] }); };

export const plain = (w, h, colour) => { const picture = { w, h, data: new Uint8Array(w * h * BYTES) }, [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)); for (let o = 0; o < picture.data.length; o += BYTES) picture.data.set([r, g, b, 255], o); return picture; };
export function read(path) { const made = reader.decode(readFileSync(path)); if (!made) throw new Error(`${path} is no WebP picture`); return { w: made.width, h: made.height, data: made.data }; }
export function save(path, { w, h, data }) {
  if (path.endsWith('.webp')) { writeFileSync(path, writer.encode(data, w, h, WEBP)); return; }
  if (!path.endsWith('.png')) throw new Error(`${path}: a picture ends in .webp or .png`);
  const lines = Buffer.alloc((w * BYTES + 1) * h), head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8); for (let y = 0; y < h; y++) lines.set(data.subarray(y * w * BYTES, (y + 1) * w * BYTES), y * (w * BYTES + 1) + 1);
  const chunk = (name, body) => { const out = Buffer.alloc(body.length + 12); out.writeUInt32BE(body.length, 0); out.write(name, 4, 'latin1'); out.set(body, 8); out.writeUInt32BE(crc32(out.subarray(4, body.length + 8)), body.length + 8); return out; };
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(lines)), chunk('IEND', Buffer.alloc(0))]));
}
/** The part [x, y, w, h] of a picture, `w` by `h` large: every new pixel is the mean of those it covers. What lies outside the picture stays empty. */
export function fitted(from, [left, top, wide, high], w, h) {
  const out = { w, h, data: new Uint8Array(w * h * BYTES) }, sx = wide / w, sy = high / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor(left + x * sx), x1 = Math.max(x0 + 1, Math.round(left + (x + 1) * sx)), y0 = Math.floor(top + y * sy), y1 = Math.max(y0 + 1, Math.round(top + (y + 1) * sy)), sum = [0, 0, 0, 0]; let many = 0;
    for (let v = Math.max(0, y0); v < Math.min(from.h, y1); v++) for (let u = Math.max(0, x0); u < Math.min(from.w, x1); u++) { const o = (v * from.w + u) * BYTES; for (let c = 0; c < BYTES; c++) sum[c] += from.data[o + c]; many += 1; }
    if (many) for (let c = 0; c < BYTES; c++) out.data[(y * w + x) * BYTES + c] = Math.round(sum[c] / many);
  }
  return out;
}
/** Lays `over` on `under`, its corner at x, y; `isWet`: its colours are multiplied with their cover already, as resvg gives them. */
export function lay(under, over, x = 0, y = 0, isWet = false) {
  for (let v = Math.max(0, -y); v < Math.min(over.h, under.h - y); v++) for (let u = Math.max(0, -x); u < Math.min(over.w, under.w - x); u++) {
    const o = (v * over.w + u) * BYTES, p = ((v + y) * under.w + u + x) * BYTES, cover = over.data[o + 3] / 255; if (!cover) continue; for (let c = 0; c < 3; c++) under.data[p + c] = Math.round(over.data[o + c] * (isWet ? 1 : cover) + under.data[p + c] * (1 - cover)); under.data[p + 3] = Math.round(255 * cover + under.data[p + 3] * (1 - cover));
  }
  return under;
}
const safe = (words) => words.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
/** Draws a piece of SVG over a picture. */
export function ink(picture, svg) { const { width, height, pixels } = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${picture.w}" height="${picture.h}">${svg}</svg>`, { font: svg.includes('<text') ? fontNow() : {} }).render(); return lay(picture, { w: width, h: height, data: pixels }, 0, 0, true); }
export const box = (x, y, w, h, colour, round = 0) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${round}" fill="${colour}"/>`;
/** One line of letters, its top at y. `from`: start or middle. `bold`: how much thicker, in pixels. */
export const line = (words, x, y, size, colour, { from = 'start', bold = 0 } = {}) => `<text x="${x}" y="${y + size * .88}" font-size="${size}" text-anchor="${from}" fill="${colour}"${bold ? ` stroke="${colour}" stroke-width="${bold}"` : ''} xml:space="preserve">${safe(words)}</text>`;
