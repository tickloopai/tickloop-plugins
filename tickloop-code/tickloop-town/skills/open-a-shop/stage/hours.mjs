import { mix } from './actors.mjs';
import { PAINT } from './paint.mjs';
import { readPalette } from './painter.mjs';
import { root } from './root.mjs';

/* ---------- The hour belongs to the story, not to the visitor's theme ---------- */
const HOURS = {
  day: { sky: '#8fd0ee', low: '#fff0d6', sun: '#fff4dc', air: '#c3d8f2', night: 0 },
  morning: { sky: '#a9d6ee', low: '#ffe3c2', sun: '#ffe2b4', air: '#c9d3ea', night: 0 },
  evening: { sky: '#40477f', low: '#f2a07c', sun: '#c98a86', air: '#6f77ae', night: 0.75 },
  night: { sky: '#0b1130', low: '#3a3568', sun: '#8fa2ea', air: '#4a5599', night: 1 },
  late: { sky: '#060919', low: '#1d2147', sun: '#36447f', air: '#1b2350', night: 1 }, // everybody sleeps
};
const AT_NIGHT = {
  lawn: '#4f8f70',
  road: '#4b5480',
  walk: '#9a94bb',
  line: '#d5daf5',
  lilac: '#8f82cf',
  cream: '#d8c6bd',
  coral: '#dd7763',
  blue: '#5f86c8',
  roof: '#454f83',
  white: '#dcdcf0',
  empty: '#7f87aa',
  glass: '#4a5c96',
  leaf: '#3f9071',
  leaf2: '#57a27a',
  cloud: '#5a639c',
  dark: '#2c3459',
  far: '#2f3a70',
  hall: '#b56f62',
};
const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255),
  hexOf = c =>
    `#${c
      .map(v =>
        Math.round(v * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
function hourly(isStill) {
  // the light goes over from one hour to the next
  const { paints } = readPalette(),
    dark = PAINT.flatMap((name, i) => (AT_NIGHT[name] ? rgbOf(AT_NIGHT[name]) : paints.slice(i * 3, i * 3 + 3))),
    numbers = ({ sky, low, sun, air, night }) => ({ sky: rgbOf(sky), low: rgbOf(low), sun: rgbOf(sun), air: rgbOf(air), night: [night] });
  let now = null,
    shown = '';
  return (hour, dt) => {
    const want = numbers(HOURS[hour]),
      k = now && !isStill ? 1 - Math.exp(-dt * 2.2) : 1;
    now = now ? Object.fromEntries(Object.entries(want).map(([name, value]) => [name, mix(now[name], value, k)])) : want;
    const sky = `linear-gradient(${hexOf(now.sky)}, ${hexOf(now.low)} 62%)`;
    if (sky !== shown) {
      shown = sky;
      root().style.background = sky;
    }
    return { paints: mix(paints, dark, now.night[0]), sun: now.sun, sky: now.air, night: now.night[0] };
  };
}

export { HOURS, hourly };
