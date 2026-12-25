/* The paints, by the names a shop uses for them. A shape keeps the number of its paint. */
const PAINT = [
  'lawn',
  'road',
  'walk',
  'line',
  'lilac',
  'cream',
  'coral',
  'blue',
  'brick',
  'roof',
  'white',
  'sun',
  'empty',
  'glass',
  'leaf',
  'leaf2',
  'trunk',
  'skin',
  'dark',
  'cloud',
  'pink',
  'lamp',
  'cafe',
  'red',
  'far',
  'hall',
  'art',
  'grey',
  'blush',
  'glow',
  'mine-wall',
  'mine-trim',
  'mine-accent',
];
const ink = name => {
  const i = PAINT.indexOf(name);
  if (i < 0) throw new Error(`no paint ${name}`);
  return i;
};
const TINTED = -1; // painted with the colour each copy brings
const noise = n => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
/* The three paints of the visitor's own shop, whose colours follow from what they wrote (mine.mjs). */
const OWN_WALL = 'mine-wall',
  OWN_TRIM = 'mine-trim',
  OWN_ACCENT = 'mine-accent';

export { OWN_ACCENT, OWN_TRIM, OWN_WALL, PAINT, TINTED, ink, noise };
