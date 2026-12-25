import { Clay, aboutY, shift, thingOf, times } from './actors.mjs';
import { spines } from './buildings.mjs';
import { ink, noise } from './paint.mjs';

/*
 * The things of a laboratory and a library, which stage.mjs has beside its own. Each gives back the prop with what it
 * measures and its `parts`, as the kinds in stage.mjs do.
 */

const inOnePiece = (prop, wide, tall, g) => {
  const thing = thingOf(g);
  return { ...prop, wide, tall, parts: pose => [{ thing, pose }] };
};
const CHOICE = { wide: 1.3, tall: 0.34, gap: 0.05, bar: 0.05 }; // units; one card, the likeliest on top
const LETTER = { wide: 2.3, edge: 0.16 };
const SHELF = { wide: 3.3, deep: 0.42, rows: [0.12, 0.82, 1.72], high: [0.6, 0.8, 0.55], gaps: [-1.05, 0, 1.05], gap: 0.86 }; // the three gaps are in the middle row, their middles from its own
const BOOK = { wide: 0.82, tall: 0.72, deep: 0.2 };
const PILE = { wide: 0.52, deep: 0.4, step: 0.1 };
const LEAF = { wide: 0.34, deep: 0.42 };
const COVERS = ['blue', 'coral', 'leaf', 'sun', 'lilac', 'brick', 'cafe'],
  coverOf = n => COVERS[Math.floor(noise(n) * COVERS.length)];

const OPEN_BOOK = thingOf(
  new Clay()
    .block(0, -LEAF.deep / 2 - 0.02, 0, LEAF.wide * 2 + 0.06, LEAF.deep + 0.04, 0.03, 'red')
    .block(-LEAF.wide / 2, -LEAF.deep / 2, 0.03, LEAF.wide, LEAF.deep, 0.04, 'white')
    .block(LEAF.wide / 2, -LEAF.deep / 2, 0.03, LEAF.wide, LEAF.deep, 0.04, 'white'),
);
const LOOSE_LEAF = thingOf(new Clay().box(0, -LEAF.deep / 2, -0.004, LEAF.wide, LEAF.deep, 0.008, ink('cream')));

const LAB = {
  /* A letter somebody wrote: `art` has its lines. */
  letter(prop, places, aspects) {
    const high = LETTER.wide * aspects[prop.art[0]],
      wide = LETTER.wide + 2 * LETTER.edge,
      tall = high * prop.art.length + 2 * LETTER.edge,
      g = new Clay(places).block(0, -0.02, 0, wide, 0.02, tall, 'white').pane(-wide / 2 + 0.07, 0, 0.03, tall, 0.004, 'red');
    prop.art.forEach((name, i) => g.art(0, tall - LETTER.edge - high * (i + 1), LETTER.wide, high, 0.008, name));
    return inOnePiece(prop, wide, tall, g);
  },
  /*
   * What one of the row could say: a card for each word of `art`, its share in `shares` as a green bar; `pick` is the
   * one that is said.
   */
  choices(prop, places) {
    const step = CHOICE.tall + CHOICE.gap,
      g = new Clay(places);
    prop.art.forEach((name, i) => {
      const z = (prop.art.length - 1 - i) * step;
      g.block(0, -0.05, z - 0.02, CHOICE.wide + 0.06, 0.04, CHOICE.tall + 0.03, i === prop.pick ? 'red' : 'dark')
        .block(0, -0.012, z, CHOICE.wide, 0.012, CHOICE.tall, 'white')
        .art(0, z + CHOICE.bar, CHOICE.wide, CHOICE.tall - CHOICE.bar, 0.006, name)
        .pane((-(1 - prop.shares[i] / 100) * CHOICE.wide) / 2, z, (CHOICE.wide * prop.shares[i]) / 100, CHOICE.bar, 0.008, 'leaf');
    });
    return inOnePiece(prop, CHOICE.wide, step * prop.art.length, g);
  },
  /* Shelves full of books, and in the middle, as high as a face, three places where nothing stands. */
  shelf(prop, places) {
    const { wide, deep, rows, high, gaps, gap } = SHELF,
      tall = rows[2] + high[2] + 0.1,
      g = new Clay(places).block(0, -deep, 0, wide, 0.05, tall, 'trunk'),
      [, middle] = rows;
    for (const z of [...rows, tall]) g.block(0, -deep, z - 0.06, wide + 0.08, deep, 0.06, 'trunk');
    for (const k of [-1, 1]) g.block((k * wide) / 2, -deep, 0, 0.08, deep, tall, 'trunk');
    for (const i of [0, 2]) spines(g, -wide / 2 + 0.06, wide / 2 - 0.06, -deep + 0.1, rows[i], high[i]);
    let from = -wide / 2 + 0.06;
    for (const at of [...gaps, wide / 2 + gap / 2 - 0.06]) {
      spines(g, from, at - gap / 2, -deep + 0.1, middle, high[1]);
      from = at + gap / 2;
    }
    for (const at of gaps) g.pane(at, middle, gap - 0.06, high[1] - 0.02, -deep + 0.055, 'dark');
    return inOnePiece(prop, wide, tall, g);
  },
  /* A book with its face to the visitor; `art`: its title and its year. */
  book(prop, places, aspects) {
    const { wide, tall, deep } = BOOK,
      inner = wide - 0.08,
      [title, year] = prop.art,
      high = inner * aspects[title],
      low = inner * 0.72 * aspects[year];
    return inOnePiece(
      prop,
      wide,
      tall,
      new Clay(places)
        .block(0, -deep, 0, wide, deep, tall, prop.paint)
        .block(0.02, -deep + 0.025, 0.02, wide, deep - 0.05, tall - 0.04, 'white')
        .art(0, tall * 0.55, inner, high, 0.008, title)
        .art(0, tall * 0.2, inner * 0.72, low, 0.008, year),
    );
  },
  /* A stamp to be put on a whole wall: its face looks at the visitor. */
  stamp(prop, places, aspects) {
    const { wide } = prop,
      face = wide - 0.24,
      high = face * aspects[prop.art],
      tall = high + 0.24,
      top = wide * 0.11;
    return inOnePiece(
      prop,
      wide,
      tall + top * 4.4,
      new Clay(places)
        .block(0, -0.34, 0, wide, 0.34, tall, 'red')
        .art(0, 0.12, face, high, 0.01, prop.art)
        .block(0, -0.32, tall, wide * 0.62, 0.3, top * 0.7, 'trunk')
        .lathe(
          0,
          -0.17,
          [
            [top * 0.62, tall + top * 0.7],
            [top * 0.5, tall + top * 1.7],
            [top * 1.05, tall + top * 2.9],
            [top * 0.9, tall + top * 3.9],
            [0, tall + top * 4.4],
          ],
          ink('trunk'),
          20,
        ),
    );
  },
  /* `many` books on top of each other, none quite straight. */
  pile(prop) {
    const g = new Clay();
    for (let i = 0; i < prop.many; i++) {
      const n = i * 3 + prop.seed,
        s = (noise(n) - 0.5) * 0.12,
        wide = PILE.wide * (0.84 + noise(n + 1) * 0.3);
      g.block(s, -PILE.deep / 2, i * PILE.step, wide, PILE.deep, PILE.step - 0.008, coverOf(n + 2)).block(
        s + 0.02,
        -PILE.deep / 2 + 0.02,
        i * PILE.step + 0.016,
        wide,
        PILE.deep,
        PILE.step - 0.04,
        'white',
      );
    }
    return inOnePiece(prop, PILE.wide, prop.many * PILE.step, g);
  },
  /* An open book; `read` in stage.mjs says how many `pages` have gone over. */
  pages: prop => ({
    ...prop,
    wide: LEAF.wide * 2,
    tall: 0.07,
    parts: (pose, { pages = 0 }) => [
      { thing: OPEN_BOOK, pose },
      { thing: LOOSE_LEAF, pose: times(pose, shift(0, 0, 0.075), aboutY(-(pages % 1) * Math.PI)) },
    ],
  }),
  /* Where one waits for a bus. */
  stop: prop =>
    inOnePiece(
      prop,
      0.6,
      2.6,
      new Clay()
        .block(0, -0.03, 0, 0.06, 0.06, 2.1, 'dark')
        .block(0, -0.16, 0, 0.34, 0.32, 0.06, 'dark')
        .block(0, -0.05, 2.06, 0.62, 0.08, 0.56, 'blue')
        .block(0, 0.032, 2.2, 0.4, 0.006, 0.24, 'white')
        .block(-0.1, 0.04, 2.31, 0.15, 0.004, 0.09, 'blue')
        .block(0.1, 0.04, 2.31, 0.15, 0.004, 0.09, 'blue')
        .block(-0.12, 0.036, 2.16, 0.07, 0.006, 0.05, 'white')
        .block(0.12, 0.036, 2.16, 0.07, 0.006, 0.05, 'white'),
    ),
};

export { LAB };
