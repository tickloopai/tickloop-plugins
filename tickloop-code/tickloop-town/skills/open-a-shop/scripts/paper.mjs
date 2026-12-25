// The little of a page that the stage's own lettering (street.mjs) and light (hours.mjs) ask for, so that both run without a
// browser: the colours of stage.css, and a pen that writes with resvg. What the page cannot letter throws here as it does there.
import { readFileSync } from 'node:fs';
import { HOURS, hourly } from '../stage/hours.mjs';
import { paintSheet } from '../stage/street.mjs';
import { fitted, ink, lay, plain, read } from './picture.mjs';

const CSS = readFileSync(new URL('../stage/stage.css', import.meta.url), 'utf8');
/** The first value of each name: the later ones are for a visitor's dark theme, and the hour of an act does not follow it. */
const VALUES = new Map([...CSS.matchAll(/(--[\w-]+):\s*([^;]+);/g)].reverse().map(([, name, value]) => [name, value]));
const BYTES = 4; // of a pixel
const BOLD_BELOW_MIDDLE = 0.36; // of a letter's height, from its middle down to the line it stands on

/** How many letters wide words are; Latin letters and figures are narrower than Chinese ones. */
export const lengthOf = text => [...text].reduce((sum, c) => sum + (c.charCodeAt(0) < 256 ? 0.55 : 1), 0);

class Pen {
  constructor(canvas) {
    this.canvas = canvas;
    this.words = [];
  }
  get picture() {
    return (this.drawn ??= { w: this.canvas.width, h: this.canvas.height, data: new Uint8Array(this.canvas.width * this.canvas.height * BYTES) });
  }
  fillRect(x, y, w, h) {
    lay(this.picture, plain(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), this.fillStyle), Math.round(x), Math.round(y));
  }
  get letters() {
    return parseFloat(this.font.match(/([\d.]+)px/)[1]);
  }
  measureText(words) {
    return { width: lengthOf(words) * this.letters };
  }
  fillText(words, x, y, most = Infinity) {
    const letters = this.letters * Math.min(1, most / this.measureText(words).width), safe = words.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
    this.words.push(`<text x="${x}" y="${y + letters * BOLD_BELOW_MIDDLE}" font-size="${letters}" text-anchor="${this.textAlign === 'left' ? 'start' : 'middle'}" fill="${this.fillStyle}" stroke="${this.fillStyle}" stroke-width="${letters / 40}">${safe}</text>`);
  }
  drawImage(from, ...at) {
    if (from === this.canvas) return; // the page draws the sheet under itself, to carry each picture beyond its edge
    const [x, y, w, h, to = [0, 0, from.width, from.height]] = at.length === 8 ? [...at.slice(4), at.slice(0, 4)] : at;
    lay(this.picture, fitted(from.picture, to, Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), Math.round(x), Math.round(y));
  }
}
globalThis.Image = class {
  async decode() {
    this.picture = read(this.src);
    this.width = this.picture.w;
    this.height = this.picture.h;
  }
};
const ROOT = { style: {} }; // what the stage stands in
globalThis.document = {
  querySelector: () => ROOT,
  createElement() {
    const canvas = {}, pen = new Pen(canvas);
    return Object.assign(canvas, { getContext: () => pen });
  },
};
globalThis.getComputedStyle = () => ({ fontFamily: '', getPropertyValue: name => VALUES.get(name) ?? '' });

/** Letters the sheet of a street and answers how to get its picture. Throws where the page would stand still. */
export async function lettered(sheet) {
  const canvas = await paintSheet(sheet, () => true), pen = canvas.getContext('2d');
  return () => ink(pen.picture, pen.words.join(''));
}

/** The paints and the light of an hour, and its sky from the top down. */
export const lightOf = hour => ({ ...hourly(true)(hour, 0), above: HOURS[hour].sky, below: HOURS[hour].low });
