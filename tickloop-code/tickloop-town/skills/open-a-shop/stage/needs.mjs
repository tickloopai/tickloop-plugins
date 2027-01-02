import { LETTERING } from './buildings.mjs';

/*
 * What a shop has to write beside the names of the stage (names.mjs), so that nothing is drawn as nonsense or not at
 * all: shop-check.mjs refuses what lacks it, and what the stage would not read. A new kind of thing, or a new move, gets
 * its line here too; web-town/vite-plugins/townNeeds.test.ts compares the lines with what the stage plays.
 */

/**
 * The fields of each kind of thing beside `kind`, `at` and `shown`: those it `needs`, of which a list means any one of
 * them, and those it `may` have. `art` is one name; with `pieces` it is a list of that many. `isSwinging`: it moves with
 * the act's `tick`. `most`: the largest number of a field the stage draws one piece after another by.
 */
export const THING_NEEDS = {
  panel: { needs: ['art', 'wide'], may: ['frame', 'label', 'legs', 'lit'] },
  bar: { needs: ['art', 'wide', 'paint', ['tall', 'hours']], may: ['none'] },
  strings: { needs: ['art'], pieces: { least: 2 }, isSwinging: true },
  metronome: { needs: ['tall'], isSwinging: true },
  clock: { needs: ['hour'] },
  cup: { needs: ['tall'] },
  hat: { needs: ['size'] },
  dressing: { needs: ['what'] },
  // `wide` and `tall` of the small things of clay also say how a move turns them, and how high one looks at them.
  tally: { needs: ['art', 'wide', 'rows'], may: ['tall'] },
  stroke: { needs: ['tall'], may: ['wide'] },
  college: { needs: ['art'], may: ['wide', 'tall'] },
  bell: { needs: ['tall'], may: ['wide'] },
  leaf: { needs: ['wide', 'tall'] },
  house: { may: ['wide', 'tall'] },
  limit: { needs: ['tall'], may: ['wide'] },
  coin: { needs: ['tall'], may: ['wide'] },
  piggy: { needs: ['tall'], may: ['wide', 'art'] },
  carton: { needs: ['art', 'wide'], may: ['tall'] },
  sugar: { needs: ['tall'], may: ['wide'] },
  shutter: { needs: ['wide', 'tall'], most: { tall: 3.2 } }, // the front of a house (FOOT in buildings.mjs)
  pocket: { needs: ['tall'], may: ['wide'] },
  doodle: { needs: ['tall'], may: ['wide'] },
  tests: { needs: ['tall'], may: ['wide'] },
  'lamps-out': { may: ['wide', 'tall'] },
  letter: { needs: ['art'], pieces: { least: 1 } },
  choices: { needs: ['art', 'shares'], may: ['pick'], pieces: { least: 1 } },
  book: { needs: ['art', 'paint'], pieces: { least: 2, most: 2 } },
  stamp: { needs: ['art', 'wide'] },
  pile: { needs: ['many', 'seed'], most: { many: 30 } }, // books, which are as high as a house's front then
  box: { may: ['size', 'paint', 'turn', 'nod', 'roll', 'hand'] },
  shelf: {},
  pages: {},
  stop: {},
};

/** In a row of a `tally`: eight bundles of five; a ninth would lie beyond the page. */
export const MOST_STROKES = 40;
/** The rows of a `tally`, and the blocks of a `bar`, one for each hour of a day. */
export const MOST_ROWS = 14, MOST_HOURS = 24;
/** The things of an act. With each of them as full as it may be, a browser still models them all in some two seconds. */
export const MOST_THINGS = 300;

/**
 * The fields of each move beside `do`, `after` and `over`, in the same way. `only`: the one kind of thing that shows it.
 * `isFromTelephone`: it begins at the telephone of whoever asks the AI.
 */
export const MOVE_NEEDS = {
  drop: {},
  crash: {},
  leave: { may: ['arc'], isFromTelephone: true },
  blown: {},
  grow: {},
  swept: { may: ['by'] },
  pop: {},
  hide: {},
  take: { may: ['hand', 'turn', 'nod', 'roll'] },
  put: { may: ['to', 'turn', 'nod', 'roll'] },
  unroll: {},
  hoist: {},
  'flip-away': {},
  'flip-in': {},
  fly: { needs: ['to'], may: ['tilt'] },
  straighten: { only: 'strings' },
  slide: { needs: ['to'] },
  turn: { needs: ['by'] },
  read: { needs: ['by'], only: 'pages' },
  into: { needs: ['to'] },
  gulp: {},
  ring: {},
  tip: { needs: ['by'] },
  stand: { needs: ['by'] },
  minute: { only: 'clock' },
  strike: { only: 'clock' },
  rise: { needs: ['to'] },
  fall: { needs: ['to'] },
};

/** What for, how much, and what more there is to say. */
const NOTE_WITH_A_SUM = { least: 2, most: 3 };
/** The kinds of art that can be written on, and in how many rows; every other kind shows a picture only. */
export const ROWS = {
  ...Object.fromEntries(Object.keys(LETTERING).map(kind => [kind, {}])),
  bill: NOTE_WITH_A_SUM,
  owed: NOTE_WITH_A_SUM,
  saved: NOTE_WITH_A_SUM,
};
