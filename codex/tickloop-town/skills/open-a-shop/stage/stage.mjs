import { ARMS, Clay, FACE_UP, HATS, HEAD, HELD, MOODS, RAD, SEAT, aboutX, aboutY, aboutZ, hangingFrom, mix, partsOf, personOf, pointOf, shift, smooth, stretch, thingOf, times } from './actors.mjs';
import { DRESSING, ROOM } from './buildings.mjs';
import { ink, noise } from './paint.mjs';
import { minus } from './painter.mjs';
import { viewOfShot } from './place.mjs';
import { LAB } from './props-lab.mjs';
import { LENT_VOICE, SPEAKERS, spell } from './score.mjs';
import { unit } from './shape.mjs';

/*
 * The stage: plays an act out of its data (acts/<act>.json). Everything on it is worked out from the time alone, so
 * that a beat can be skipped, played again and photographed. A new act touches no code unless somebody does something
 * new: then it is one more line in DOES, SHOWS, ARMS or MOODS.
 * An act: `hour`, `tick`, `screen`, `money`, `cast` (who, and how they stand at first), `called` (the name somebody has
 * in this act, if not that of the shop or the register), `named` (whose name stands over their first words), `props`,
 * `art`, `asker` (who asks the AI, if not the lead), `stands` (the act before whose house it plays, if not its own),
 * `beside` (how far off the houses are it counts on), `card` ({ beat, part }: its picture to pass on), `less`
 * (three beats for less motion) and `beats`. A shot: with `phone`, what is otherwise on an upright screen, and `yours`,
 * what is otherwise once the visitor has a shop. A beat: `name`, `seconds`, `shot`, `cue`, `say` [who, words, mood],
 * `inside` (the act whose house is seen without its front), `hour` (from here on), `mention` (who speaks of the visitor's shop: the beat is there only once there is one), and
 * what changes in it: `cast`, `props`, `tick`, `pace` (of the passers-by), `crowd` (they walk through a near shot too),
 * `pay`, `shows`, `days` (`daysAfter`: so many seconds into the beat, else as it begins), `screen`, `note`, `answer`
 * (words out of the AI's answer, a white card named Tickloop; shop-check.mjs compares them with the record), `large` (the note or the answer in large letters in the middle),
 * `dark` (so many seconds into the beat the lamps of the rooms go out),
 * `asks` (the asker's words to the AI, on the telephone they hold up: `true` for those on the big screen; stand them
 * with their back to the visitor, arms `show`; with a shot on `screen` the telephone's screen is the whole picture),
 * `under` (the bubble hangs below the face), `mark` ({ on, part, after }: the part of a panel that counts, from 0 to 1,
 * the rest goes dim). A change is a list of steps; `after`: seconds into the beat, `over`: how long it takes. Turns are
 * in degrees: 0 to the visitor, 90 to the visitor's right. `sun` (in the act, and in a beat over which it climbs): how
 * high it stands, in degrees; the shadows follow. `small`: the note stands small in the corner.
 */
const KEEPER_TALL = 1.9,
  PAVEMENT = 0.1,
  WALK = 1.35,
  STRIDE = 1.25; // units; units a second at an even walk; units for two steps
const TAKES = { mood: 0.22, arms: 0.3, look: 0.25, turn: 0.3, holds: 0, wears: 0, sits: 0.45, at: 0, shot: 0 }; // seconds a change takes if it does not say
const between = (t, from, over) => (over > 0 ? Math.max(0, Math.min(1, (t - from) / over)) : +(t >= from));
const bounce = k => (k < 0.62 ? (k / 0.62) ** 2 : 1 - 0.14 * Math.sin(((k - 0.62) / 0.38) * Math.PI)); // falls, and springs back once
const spring = k => (k >= 1 ? 1 : 1 - Math.exp(-5.5 * k) * Math.cos(k * 9));

/* What somebody does once, as time since then goes on: it changes how they stand. */
const DOES = {
  hop: (n, t) => {
    if (t < 0.42) n.z += Math.sin((t / 0.42) * Math.PI) * 0.2;
  },
  duck: (n, t) => {
    n.sink += 0.055 * Math.sin(Math.min(1, t / 1.1) * Math.PI) ** 0.6 * (t < 1.1);
  },
  lean: (n, t) => {
    n.lean += 0.16 * smooth(t / 0.25);
    n.z += Math.abs(Math.sin(t * 9)) * 0.02 * (t < 1.4);
  },
  freeze: n => {
    n.isFrozen = true;
  },
  shake: (n, t) => {
    if (t < 1.7) n.look[0] += Math.sin(t * 7.4) * 0.34 * Math.sin(Math.min(1, t / 1.7) * Math.PI);
  },
  nod: (n, t) => {
    if (t < 1) n.look[1] += -Math.abs(Math.sin(t * Math.PI * 2)) * 0.24;
  },
  wipe: (n, t) => {
    const [x, y, z] = n.hands.r;
    n.hands = { ...n.hands, r: [x + Math.sin(t * 5) * 0.05, y, z] };
  },
  tilt: (n, t) => {
    n.roll += 0.26 * smooth(t / 0.35);
  },
};
/* A board turns about the edge that goes back, so that no part of it goes into the wall behind it. */
const aboutBackEdge = (spin, wide) => ({ spin, toward: (Math.abs(Math.sin(spin * RAD)) * wide) / 2 });
/* A sign on posts leans about their feet; `high`: how far over the pavement it begins. */
const aboutFoot = (degrees, high) => ({ roll: degrees * RAD, move: [Math.sin(degrees * RAD) * high, 0, (Math.cos(degrees * RAD) - 1) * high] });
/*
 * How a thing comes and goes. Each gives where it is moved to from its place, and how it is turned and stretched there.
 * `tall`: its own height.
 */
const SHOWS = {
  drop: { lasts: 0.5, pose: k => ({ up: 2.6 * (1 - bounce(k)) }) },
  crash: { lasts: 0.45, dust: 0.4, pose: k => ({ up: 7 * (1 - Math.min(1, (k / 0.9) ** 2)), wide: 1 + 0.06 * Math.sin(k * Math.PI) * (k > 0.8) }) },
  leave: {
    lasts: 0.9,
    pose: (k, { place, phone, arc = 0.7 }) => {
      const e = smooth(k);
      return {
        move: place.map((v, i) => (phone[i] - v) * (1 - e) + (i === 2 ? Math.sin(e * Math.PI) * arc : i === 1 ? Math.sin(e * Math.PI) * 0.9 : 0)),
        size: 0.1 + 0.9 * e,
        roll: Math.sin(e * Math.PI) * -0.12,
      };
    },
  }, // out of the telephone, to its place
  blown: {
    lasts: 0.7,
    leaves: true,
    pose: (k, { tall }) => ({ up: 2.6 * k * k, toward: 0.8 * k, ...(tall ? { roll: k * 1.6, nod: -k * 1.1 } : { roll: k * 0.3 }) }),
  }, // what hangs along the whole house has no middle of its own to turn about
  grow: {
    lasts: 0.5,
    pose: (k, { tall }) => {
      const e = Math.max(0.02, 1 - (1 - k) ** 3);
      return { high: e, up: (tall * (e - 1)) / 2 };
    },
  }, // from the floor, and not through the ceiling
  swept: {
    lasts: 0.7,
    leaves: true,
    pose: (k, { by = 2.4 }) => ({ move: [by * k * k, 2.6 * k, 0.5 * Math.sin(k * Math.PI)], roll: -Math.sign(by) * k * 1.8 }),
  }, // out of a room by its open side, for it has a ceiling; `by`: how far to the right
  pop: { lasts: 0.42, pose: k => ({ size: spring(k) }) },
  take: { lasts: 0.3, places: true, pose: () => ({}) }, // into a `hand`, and out of it again `to` a place
  put: { lasts: 0.4, places: true, pose: () => ({}) },
  hide: { lasts: 0.16, leaves: true, pose: k => ({ size: 1 - k }) },
  unroll: {
    lasts: 0.8,
    pose: (k, { tall }) => {
      const open = Math.max(0.02, 1 - (1 - k) ** 3);
      return { high: open, up: (tall * (1 - open)) / 2 };
    },
  },
  hoist: { lasts: 1.3, pose: k => ({ up: -1.35 * (1 - smooth(k)), toward: 0.9 * (1 - smooth(k * 1.2)), roll: Math.sin(k * 14) * 0.05 * (1 - k) }) },
  'flip-away': { lasts: 0.3, leaves: true, pose: (k, { wide }) => aboutBackEdge(90 * k * k, wide) },
  'flip-in': { lasts: 0.6, pose: (k, { wide }) => (k < 0.5 ? { size: 0.001 } : aboutBackEdge(-90 * (1 - smooth((k - 0.5) * 2)), wide)) },
  fly: {
    lasts: 0.5,
    pose: (k, { from, to, tilt = 0 }) => {
      const e = 1 - (1 - k) ** 2;
      return { move: to.map((v, i) => (v - from[i]) * e), roll: -(tilt * k + 220 * (1 - e) * Math.sign(from[0] - to[0] || 1)) * RAD, nod: 1.1 * (1 - e) };
    },
  },
  straighten: { lasts: 0.8, pose: k => ({ straight: 1 - (1 - k) ** 3 }) }, // what hangs on strings
  slide: { lasts: 0.7, pose: (k, { from, to }) => ({ move: to.map((v, i) => (v - from[i]) * smooth(k)) }) },
  turn: { lasts: 0.7, pose: (k, { by, wide }) => aboutBackEdge(by * smooth(k), wide) },
  read: { lasts: 1, pose: (k, { by }) => ({ pages: by * k }) }, // so many pages of a book
  into: {
    lasts: 0.6,
    leaves: true,
    pose: (k, { from, to }) => ({ move: to.map((v, i) => (v - from[i]) * smooth(k) + (i === 2 ? 0.7 * Math.sin(k * Math.PI) : 0)), size: 1 - 0.86 * k * k }),
  }, // into a box, from above
  gulp: { lasts: 0.3, pose: k => ({ high: 1 - 0.12 * Math.sin(k * Math.PI), wide: 1 + 0.1 * Math.sin(k * Math.PI) }) },
  ring: {
    lasts: 1.6,
    pose: (k, { tall }) => {
      const roll = Math.sin(k * 22) * 0.5 * (1 - k);
      return { roll, move: [-Math.sin(roll) * tall, 0, (1 - Math.cos(roll)) * tall] };
    },
  }, // from where it hangs
  tip: { lasts: 0.7, pose: (k, { from, by }) => aboutFoot(by * spring(k), from[2]) }, // leans on its posts, and stays so
  stand: { lasts: 0.5, pose: (k, { from, by }) => aboutFoot(by * (1 - smooth(k)), from[2]) },
  minute: { lasts: 0.16, pose: k => ({ hours: spring(k) / 60 }) }, // one minute, and no more
  strike: { lasts: 1.6, pose: k => ({ hours: 3 * smooth(k) }) }, // the clock goes over to midnight
  rise: {
    lasts: 0.7,
    pose: (k, { from, to }) => {
      const e = smooth(k);
      return { move: to.map((v, i) => (v - from[i]) * e + (i === 2 ? 0.2 * Math.sin(e * Math.PI) : 0)), nod: 1.42 * (1 - e) };
    },
  }, // what fell is stood up again
  fall: {
    lasts: 0.95,
    dust: 0.48,
    pose: (k, { from, to }) => {
      const loose = smooth(k / 0.26),
        down = Math.min(1, Math.max(0, (k - 0.22) / 0.3)) ** 2,
        rock = k > 0.52 ? (Math.sin((k - 0.52) * 22) * 0.16 * (1 - k)) / 0.48 : 0;
      return {
        move: to.map((v, i) => (v - from[i]) * down + (i === 2 ? 0.16 * Math.sin(down * Math.PI) : 0)),
        roll: 0.34 * loose * (1 - down) + rock + 0.06 * down,
        nod: 1.42 * down,
      };
    },
  }, // one corner comes loose, then it lies on its back
};
const PUFF = thingOf(new Clay().ball(0, 0, 0, 1, ink('cloud'), 0.8, 12), false);
const DUST_SECONDS = 0.8,
  dustAt = ([s, y, z], wide, t) =>
    t < 0 || t > DUST_SECONDS
      ? []
      : Array.from({ length: 12 }, (_, i) => {
          const k = t / DUST_SECONDS,
            a = (i / 12) * 6.2832;
          return {
            thing: PUFF,
            pose: times(
              shift(-s + Math.cos(a) * wide * (0.45 + k * 0.45), y + 0.2 + Math.sin(a) * 0.5 * (1 + k), z + 0.1 + noise(i) * 0.3 * k),
              stretch((0.12 + noise(i * 3) * 0.14) * Math.sin(Math.min(1, k * 1.15) * Math.PI) + 0.001),
            ),
          };
        });

/* Things on the stage. A panel shows a piece of a work, or words. */
const METRONOME = {
  body: thingOf(
    new Clay()
      .taper(0.62, 0.5, 0, 0.92, 0.5, ink('trunk'))
      .block(0, -0.29, 0, 0.74, 0.58, 0.1, 'cafe')
      .block(0, -0.15, 0.92, 0.36, 0.3, 0.05, 'cafe')
      .quad([-0.2, 0.2, 0.14], [0.2, 0.2, 0.14], [0.13, 0.13, 0.84], [-0.13, 0.13, 0.84], unit([0, 1, 0.1]), ink('cream')),
  ),
  rod: thingOf(
    new Clay().rod([0, 0, 0], [0, 0, 0.72], 0.014, 'sun').box(-0.06, -0.03, 0.4, 0.12, 0.06, 0.1, ink('sun')).ball(0, 0, 0, 0.035, ink('dark'), 1, 10),
  ),
};
const ROPE_THING = thingOf(new Clay().rod([0, 0, 0], [0, 0, 1], 0.018, 'dark', 6));
const between3 = (a, b) =>
  times(
    hangingFrom(
      a,
      a.map((v, i) => 2 * v - b[i]),
    ),
    stretch(1, 1, Math.hypot(...minus(b, a))),
  ); // lays a length of 1 from a to b
const CARD = { wide: 0.98, tall: 0.39, across: 5, step: [1.32, 0.56], knot: 2.6 }; // units; the cards on their strings, before and after somebody pulls them straight
function stringsOf(names, places) {
  const cards = names.map(name =>
      thingOf(new Clay(places).block(0, -0.03, -0.02, CARD.wide + 0.05, 0.03, CARD.tall + 0.04, 'trunk').art(0, 0, CARD.wide, CARD.tall, 0.006, name)),
    ),
    mid = (CARD.across - 1) / 2,
    rows = Math.ceil(names.length / CARD.across);
  return (pose, { swing, straight = 0, size = 1 }) =>
    size < 0.01
      ? []
      : cards.flatMap((thing, i) => {
          const a = noise(i * 7 + 2),
            b = noise(i * 13 + 5),
            tidy = [-((i % CARD.across) - mid) * CARD.step[0], 0, (rows - 1 - Math.floor(i / CARD.across)) * CARD.step[1]],
            wild = [(i / (names.length - 1) - 0.5) * -5 + (a - 0.5) * 0.7, (b - 0.5) * 0.9, 0.1 + noise(i * 5) * 1.35],
            at = mix(wild, tidy, straight),
            roll = ((a - 0.5) * 1.7 + swing * 0.06 * (i % 2 ? 1 : -1)) * (1 - straight);
          const behind = at[1] - 0.06,
            top = [at[0] + Math.sin(roll) * CARD.tall, behind, at[2] + Math.cos(roll) * CARD.tall],
            knot = [mix((b - 0.5) * -4.5, at[0], straight), behind, CARD.knot + 1.4];
          return [
            { thing, pose: times(pose, shift(...at), aboutY(roll)) },
            {
              thing: ROPE_THING,
              pose: times(
                pose,
                between3(
                  top,
                  top.map((v, k) => v + (knot[k] - v) * 4),
                ),
              ),
            },
          ];
        });
}
const CUP = { tall: 0.085, foot: 0.03 }; // of the one people hold (HELD)
const HANDS = [
  [0.2, 0.02],
  [0.3, 0.014],
].map(([long, r]) => thingOf(new Clay().rod([0, 0, 0], [0, 0, long], r, 'dark')));
const metronomeAt = (s, y, z, tall, swing) => {
  const pose = shift(-s, y, z);
  return [
    { thing: METRONOME.body, pose: times(pose, stretch(tall)) },
    { thing: METRONOME.rod, pose: times(pose, stretch(tall), shift(0, 0.24, 0.2), aboutX(-0.08), aboutY(swing * 0.5)) },
  ];
};
const TELEPHONE = { wide: 0.68, edge: 0.03, tall: 1.12, beside: 0.76, before: 0.45, foot: 0.9 }; // units
const TELEPHONE_THING = thingOf(new Clay().block(0, -0.05, 0, TELEPHONE.wide, 0.05, TELEPHONE.tall, 'dark'));
const STROKES = 5, // to a bundle
  CUP_HIGH = 0.0078, // one cup in a bar
  NOT_COUNTED = 0.24; // an hour nobody counted
/* Small things of clay, each out of its prop's own measures. */
const MADE = {
  tally(g, { art, wide, rows }, aspects) {
    // a page of a book: one stroke for one cup
    const head = wide * 0.9 * aspects[art],
      row = wide * 0.15,
      tall = head + rows.length * row + wide * 0.16,
      step = wide * 0.073,
      thin = wide * 0.004;
    g.block(0, -0.05, 0, wide, 0.05, tall, 'white')
      .block(0, -0.09, -0.05, wide + 0.1, 0.04, tall + 0.1, 'red')
      .art(0, tall - head - wide * 0.05, wide * 0.9, head, 0.006, art);
    for (const [i, [name, cups]] of rows.entries()) {
      const z = tall - head - wide * 0.1 - (i + 1) * row;
      g.block(0, 0, z - wide * 0.012, wide * 0.92, 0.004, 0.008, 'line');
      if (name) g.art(-wide * 0.375, z + row * 0.12, wide * 0.2, wide * 0.2 * aspects[name], 0.006, name);
      for (let n = 0; n < cups; n++) {
        const at = -wide * 0.27 + Math.floor(n / STROKES) * step * 1.22,
          k = n % STROKES;
        if (k < STROKES - 1) g.block(at + k * step * 0.22, 0, z + row * 0.12, wide * 0.008, 0.008, row * 0.62, 'dark');
        else g.rod([-(at - step * 0.12), 0.012, z + row * 0.2], [-(at + step * 0.8), 0.012, z + row * 0.62], thin, 'dark', 5);
      }
    }
  },
  stroke: (g, { tall }) => g.block(0, 0, 0, tall * 0.07, 0.02, tall, 'dark'),
  college(g, { art }) {
    // its clock says twenty to ten: the long break
    const [middle, front] = [3.48, 0.225],
      hand = (hours, long) => [-Math.sin((hours / 12) * 2 * Math.PI) * long, front, middle + Math.cos((hours / 12) * 2 * Math.PI) * long];
    for (const k of [-1, 1]) g.block(k * 1.25, -0.2, 0, 0.42, 0.42, 2.5, 'brick').block(k * 1.25, -0.23, 2.5, 0.52, 0.5, 0.1, 'white');
    g.block(0, -0.16, 2.5, 2.1, 0.34, 0.5, 'brick')
      .art(0, 2.57, 1.5, (1.5 * 100) / 420, 0.19, art)
      .block(0, -0.16, 3, 1.05, 0.34, 0.95, 'brick')
      .block(0, -0.2, 3.95, 1.25, 0.44, 0.08, 'white')
      .dial(0, 0.2, middle, 0.38, ink('white'))
      .dial(0, 0.21, middle, 0.04, ink('dark'))
      .rod([0, front, middle], hand(9 + 2 / 3, 0.2), 0.02, 'dark')
      .rod([0, front, middle], hand(8, 0.31), 0.014, 'dark');
  },
  bell: (g, { tall: h }) =>
    g
      .lathe(
        0,
        0,
        [
          [0.36, 0],
          [0.3, 0.12],
          [0.24, 0.5],
          [0.14, 0.78],
          [0, 0.82],
        ].map(([r, z]) => [r * h, z * h]),
        ink('sun'),
        16,
      )
      .ball(0, 0, -0.02 * h, 0.08 * h, ink('dark'), 1, 10)
      .block(0, -0.02, 0.8 * h, 0.05 * h, 0.04, 0.24 * h, 'dark'),
  leaf(g, { wide, tall }) {
    // of an iron gate
    for (const z of [0.12, tall - 0.12]) g.block(0, 0, z, wide, 0.04, 0.06, 'dark');
    for (let k = -3; k <= 3; k++) g.block((k * wide) / 6.4, 0, 0, 0.04, 0.04, tall, 'dark');
  },
  house: g =>
    g
      .block(0, -1.2, 0, 4.6, 1.2, 3.3, 'cream')
      .block(0, -1.25, 3.3, 4.85, 1.45, 0.16, 'blue')
      .block(-1.35, 0.03, 0, 1, 0.06, 2.15, 'blue')
      .block(-1.35, 0.07, 0.95, 0.66, 0.03, 1, 'lamp')
      .block(0.75, 0.03, 0.7, 2.5, 0.06, 1.35, 'blue')
      .block(0.75, 0.07, 0.8, 2.3, 0.03, 1.15, 'lamp')
      .block(0.75, 0.1, 0.8, 0.06, 0.03, 1.15, 'blue')
      .block(0.75, 0, 0.58, 2.7, 0.22, 0.1, 'blue'), // a front across the road, seen from the shop
  limit: (g, { tall }) => g.block(0, 0, 0, 0.07, 0.05, tall, 'red'), // the last day on which it can still be done
  coin: (g, { tall }) =>
    g.drop(0, 0, tall / 2, [tall / 2, 0.14 * tall, tall / 2], 'sun', 20).drop(0, 0.06 * tall, tall / 2, [tall * 0.34, 0.12 * tall, tall * 0.34], 'lamp', 20),
  piggy(g, { tall: h, art }) {
    // it saves, and looks to the left; `art`: how much is to come into it, under the line it is to reach
    const leg = 0.085 * h;
    if (art)
      g.block(0, 0.36 * h, 0.4 * h, 0.62 * h, 0.012 * h, 0.19 * h, 'white')
        .art(0, 0.4 * h, 0.62 * h, 0.186 * h, 0.392 * h, art)
        .block(0, 0.345 * h, 0.61 * h, 0.62 * h, 0.03 * h, 0.022 * h, 'dark');
    g.drop(0, 0, 0.52 * h, [0.5 * h, 0.36 * h, 0.37 * h], 'pink', 22)
      .drop(0.45 * h, 0.02 * h, 0.56 * h, [0.13 * h, 0.15 * h, 0.13 * h], 'blush', 14)
      .block(0, 0, 0.872 * h, 0.24 * h, 0.06 * h, 0.024 * h, 'dark');
    for (const y of [-0.06, 0.08]) g.drop(0.565 * h, y * h, 0.57 * h, [0.02 * h, 0.025 * h, 0.035 * h], 'dark', 8);
    for (const x of [0.26, -0.26]) for (const y of [0.17, -0.17]) g.rod([x * h, y * h, 0], [x * h, y * h, 0.3 * h], leg, 'pink', 10);
    for (const y of [0.16, -0.16]) g.drop(0.24 * h, y * h, 0.86 * h, [0.09 * h, 0.05 * h, 0.12 * h], 'blush', 10);
    g.drop(0.31 * h, 0.29 * h, 0.62 * h, [0.035 * h, 0.03 * h, 0.045 * h], 'dark', 10).drop(-0.5 * h, 0.02 * h, 0.6 * h, [0.07 * h, 0.04 * h, 0.04 * h], 'blush', 8);
  },
  carton(g, { wide, art }) {
    // packed: an old shop's sign stands out of it
    const tall = wide * 0.62;
    g.block(0, -wide * 0.28, 0, wide, wide * 0.56, tall, 'trunk')
      .block(0, wide * 0.28, tall * 0.16, wide * 0.8, 0.012, tall * 0.66, 'white')
      .art(0, tall * 0.2, wide * 0.74, (wide * 0.74 * 110) / 300, wide * 0.28 + 0.02, art)
      .block(wide * 0.12, -wide * 0.1, tall, wide * 0.7, 0.06, wide * 0.34, 'roof')
      .block(wide * 0.12, -wide * 0.035, tall + wide * 0.05, wide * 0.6, 0.01, wide * 0.22, 'cream');
  },
  sugar: (g, { tall }) => g.block(0, -tall / 2, 0, tall, tall, tall, 'white'),
  shutter: (g, { wide, tall }) => {
    g.block(0, 0, 0, wide, 0.05, tall, 'dark');
    for (let z = 0.16; z < tall; z += 0.16) g.block(0, 0.05, z, wide, 0.02, 0.03, 'roof');
  },
  pocket: (g, { tall }) =>
    g.drop(0, 0, tall * 0.42, [tall * 0.36, 0.045, tall * 0.42], 'white', 14).block(0, -0.02, tall * 0.72, tall * 0.56, 0.045, tall * 0.28, 'white'), // turned inside out, it hangs from her hip
  doodle: (g, { tall }) => {
    const wide = tall * 0.92,
      line = tall * 0.045;
    g.block(0, 0, 0, wide, 0.02, tall, 'white');
    for (const [s, z, w, h] of [
      [0, 0.14, 0.5, 0],
      [0, 0.56, 0.5, 0],
      [-0.25, 0.14, 0, 0.42],
      [0.25, 0.14, 0, 0.42],
    ])
      g.block(s * tall, 0.02, z * tall, w * tall + line, 0.012, h * tall + line, 'dark');
    g.rod([-0.02 * tall, 0.032, 0.3 * tall], [-0.2 * tall, 0.032, 0.86 * tall], line * 0.55, 'dark', 6);
  }, // a stick and a box
  tests: (g, { tall, at }) => {
    const foot = at[2] - ROOM.floor;
    for (let i = 0; i < 7; i++) g.block(((i % 3) - 1) * 0.025, -0.2, (i * tall) / 7, 0.8, 0.5, tall / 7 - 0.008, i % 2 ? 'empty' : 'white');
    g.block(0, -0.27, -0.07, 1.06, 0.64, 0.062, 'trunk');
    for (const k of [-1, 1]) g.block(k * 0.47, -0.22, -foot, 0.08, 0.54, foot - 0.07, 'trunk');
  }, // on a table of their own
  'lamps-out': g => {
    for (const s of [-1.7, 1.7]) g.block(s, -0.53, ROOM.top - 0.13, 0.96, 0.24, 0.09, 'dark');
    for (const s of [0.75, 1.55]) g.block(s, -0.235, ROOM.floor + 0.75, 0.66, 0.01, 0.4, 'dark');
  }, // over the two lamps of the office and its two screens
};
/* What a thing of each kind measures, and its `parts` at a pose. */
const inOneShape = (prop, wide, draw, places, aspects) => {
  const g = new Clay(places);
  draw(g, prop, aspects);
  const thing = thingOf(g);
  return { wide, tall: 0, ...prop, parts: pose => [{ thing, pose }] };
};
const THINGS = {
  ...LAB,
  ...Object.fromEntries(Object.entries(MADE).map(([kind, draw]) => [kind, (prop, places, aspects) => inOneShape(prop, 0.5, draw, places, aspects)])),
  dressing: (prop, places) => ({ ...inOneShape(prop, 1, DRESSING[prop.what], places), wide: 1, tall: 0 }),
  metronome: prop => ({
    ...prop,
    wide: prop.tall * 0.7,
    parts: (pose, { swing }) => [
      { thing: METRONOME.body, pose: times(pose, stretch(prop.tall)) },
      { thing: METRONOME.rod, pose: times(pose, stretch(prop.tall), shift(0, 0.24, 0.2), aboutX(-0.08), aboutY(swing * 0.5)) },
    ],
  }),
  cup: prop => ({
    ...prop,
    wide: prop.tall * 1.2,
    parts: pose => [{ thing: HELD.cup, pose: times(pose, stretch(prop.tall / CUP.tall), shift(0, 0, CUP.foot)) }],
  }),
  hat: prop => ({ ...prop, wide: prop.size * 0.7, tall: prop.size * 0.32, parts: pose => [{ thing: HATS.straw, pose: times(pose, stretch(prop.size)) }] }),
  strings: (prop, places) => ({ ...prop, wide: 5, tall: 0, parts: stringsOf(prop.art, places) }),
  clock: prop => ({
    ...prop,
    wide: 0.7,
    tall: 0,
    parts: (pose, { hours = 0 }) => HANDS.map((thing, i) => ({ thing, pose: times(pose, aboutY(-(i ? hours * 360 : (prop.hour + hours) * 30) * RAD)) })),
  }),
  /* `hours`: one block for the cups of each, and an outline, with `none` in it, for the one nobody counted. */
  bar(prop, places, aspects) {
    const { wide, paint, hours, none } = prop,
      g = new Clay(places),
      high = wide * aspects[prop.art],
      blocks = hours ? hours.map(cups => (cups === null ? NOT_COUNTED : cups * CUP_HIGH)) : [prop.tall],
      seam = hours ? 0.014 : 0;
    let tall = 0;
    for (const [i, block] of blocks.entries()) {
      if (hours?.[i] === null) {
        for (let k = -2; k <= 2; k++) for (const z of [0, block - 0.035]) g.block(k * wide * 0.22, -0.02, tall + z, wide * 0.13, 0.02, 0.02, 'dark');
        for (const k of [-1, 1]) for (const z of [0.045, 0.14]) g.block(k * wide * 0.49, -0.02, tall + z, 0.02, 0.02, 0.055, 'dark');
        g.art(0, tall + 0.04, wide * 0.8, wide * 0.8 * aspects[none], 0, none);
      } else g.block(0, -0.25, tall, wide, 0.25, block - seam, paint);
      tall += block;
    }
    g.block(0, -0.27, tall, wide + 0.1, 0.3, high + 0.06, 'white').art(0, tall + 0.03, wide, high, 0.04, prop.art);
    const thing = thingOf(g);
    return { ...prop, tall, parts: pose => [{ thing, pose }] };
  },
  /* `isLoose`: it lies about or is in a `hand`, and spotOf says where that is and how it is turned. */
  box({ size = 1, paint = 'trunk', ...prop }) {
    const thing = thingOf(new Clay().block(0, -0.23, 0, 0.6, 0.46, 0.44, paint));
    return { ...prop, wide: 0.3 * size, tall: 0, behind: 0.25 * size, isLoose: true, parts: pose => [{ thing, pose: times(pose, stretch(size)) }] };
  },
  /* A piece of a work, or words, on a board; `lit`: a screen, which shows its own colours at every hour. */
  panel(prop, places, aspects) {
    const tall = prop.wide * aspects[prop.art],
      g = new Clay(places);
    if (prop.legs) for (const k of [-1, 1]) g.block(k * prop.wide * 0.38, -0.06, -prop.legs, 0.07, 0.07, prop.legs, 'trunk');
    if (prop.frame) g.block(0, -0.07, -0.06, prop.wide + 0.12, 0.07, tall + 0.12, prop.frame);
    else g.block(0, -0.012, 0, prop.wide, 0.012, tall, 'cream');
    g.art(0, 0, prop.wide, tall, 0.006, prop.art, +!!prop.lit);
    if (prop.label) {
      const wide = prop.wide + 0.12,
        high = wide * aspects[prop.label],
        foot = tall + 0.06;
      g.block(0, -0.07, foot, wide, 0.07, high, /^los(s|es)-/.test(prop.label) ? 'red' : 'leaf').art(0, foot, wide, high, 0.006, prop.label);
    } // on the frame, never over it: two faces at one depth flicker
    const thing = thingOf(g);
    return { ...prop, tall, parts: pose => [{ thing, pose }] };
  },
};
const propOf = (prop, places, aspects) => THINGS[prop.kind](prop, places, aspects);

/* Who keeps the visitor's shop next door, as the people of the acts are made; she only stands there. */
function keeperOf({ person, her: { s, y, turn, mood, arms, holds } }, at, idle) {
  const { r, l, tip = 0, side = 0 } = ARMS[arms],
    blinks = idle % 3.4;
  return partsOf(personOf(person), person.tall ?? KEEPER_TALL, {
    s: at + s,
    y,
    z: PAVEMENT,
    turn,
    mood: MOODS[mood],
    mouth: MOODS[mood].mouth,
    hands: { r, l },
    tip,
    side,
    free: +(arms === 'down'),
    holds,
    wears: 'nothing',
    look: [0, 0],
    glance: [0, 0],
    roll: 0,
    stride: 0,
    pace: 0,
    sits: 0,
    sink: 0,
    lean: 0,
    talk: null,
    blink: blinks < 0.15 ? Math.abs(blinks / 0.075 - 1) : 1,
    breath: Math.sin(idle * 2),
    sway: Math.sin(idle * 0.8) * 0.02,
  });
}
/* ---------- An act, laid out in time ---------- */
const voiceOf = (cast, who) => cast[who].voice ?? SPEAKERS[who] ?? LENT_VOICE;
const steps = change => (Array.isArray(change) ? change : [change]);
const MENTION_SECONDS = 2.6,
  READ = { least: 0.8, letter: 0.19 }; // seconds
function layOutAct(act, cast, mention) {
  let at = 0,
    money = act.money,
    days,
    tick = act.tick,
    pace = act.pace ?? 1,
    hour = act.hour,
    screen = act.screen ?? 'on',
    music = act.music,
    room = act.room,
    beaten = 0;
  const beats = [],
    shots = [],
    people = {},
    things = {},
    seen = {};
  for (const [name, { at: place, ...first }] of Object.entries(act.cast))
    people[name] = {
      first: { turn: 0, mood: 'calm', arms: 'down', look: 'ahead', holds: 'nothing', wears: 'nothing', sits: 0, ...first, at: place },
      keys: [],
      did: [],
    };
  for (const name of Object.keys(act.props ?? {})) things[name] = [];
  /* What a cut hides: nobody is seen turning or reaching, nothing is seen going. */
  const overOf = (beat, after, what, over) => (beat.shot?.cut && !after && !beat.shot.after && ['turn', 'arms', 'hide'].includes(what) ? 0 : over);
  for (const planned of act.beats) {
    if (planned.mention && !mention) continue;
    const beat = planned.mention
      ? { ...planned, say: [planned.mention, mention, 'calm'], seconds: Math.max(MENTION_SECONDS, READ.least + READ.letter * mention.length) }
      : planned;
    const start = at,
      from = { money, days };
    tick = beat.tick ?? tick;
    pace = beat.pace ?? pace;
    hour = beat.hour ?? hour;
    screen = beat.screen ?? screen;
    music = beat.music ?? music;
    room = beat.room ?? room;
    if (beat.pay) money -= beat.pay;
    days = beat.days ?? days;
    if (beat.shows) seen[beat.shows] = start;
    for (const shot of [beat.shot, beat.then]) if (shot) shots.push({ ...shot, t: start + (shot.after ?? 0), until: start + beat.seconds });
    for (const [name, change] of Object.entries(beat.cast ?? {}))
      for (const { after = 0, over, do: does, head, jump, to, ...rest } of steps(change)) {
        const t = start + after,
          person = people[name],
          last = person.keys.findLast(key => key.what === 'at')?.value ?? person.first.at;
        if (does ?? head) person.did.push({ t, does: DOES[does ?? head] });
        if (jump) person.keys.push({ t, over: 0, what: 'at', value: jump });
        if (to) {
          const [ds, dy] = [to[0] - last[0], to[1] - last[1]],
            far = Math.hypot(ds, dy);
          person.keys.push({ t, over: over ?? far / WALK, what: 'at', value: to, far });
          if (rest.turn === undefined) person.keys.push({ t, over: 0.2, what: 'turn', value: Math.atan2(ds, dy) / RAD });
        }
        for (const [what, value] of Object.entries(rest))
          person.keys.push({ t, over: overOf(beat, after, what, over && !to ? over : TAKES[what]), what, value });
      }
    for (const [name, change] of Object.entries(beat.props ?? {}))
      for (const { after = 0, do: does, over, ...rest } of steps(change))
        things[name].push({ t: start + after, show: SHOWS[does], over: overOf(beat, after, does, over ?? SHOWS[does].lasts), ...rest });
    beats.push({
      ...beat,
      mouth: beat.say ? spell(voiceOf(cast, beat.say[0]), beat.say[1], beat.say[2], beat.seconds).seconds : 0,
      start,
      end: start + beat.seconds,
      tick,
      pace,
      hour,
      screen,
      music,
      room,
      money: [from.money, money],
      days: [from.days, days],
      beaten,
    });
    at += beat.seconds;
    beaten += (beat.seconds * tick) / 60;
  }
  for (const person of Object.values(people)) {
    person.keys.sort((a, b) => a.t - b.t);
    for (const one of person.did) one.until = person.keys.find(({ what, over, t }) => what === 'at' && !over && t > one.t)?.t ?? Infinity;
  } // who is set down elsewhere begins anew
  return { beats, shots, people, things, seen, lasts: at };
}
const turned = (a, b, k) => a + (((((b - a) % 360) + 540) % 360) - 180) * k;

/** What tells one person from another on the street: neither the name they have in an act nor how tall they are in it. */
const lookOf = person => JSON.stringify({ ...person, name: null, tall: null });

function stageOf(act, cast, middle, { places, aspects, rooms = [], home, mention }) {
  // `middle`: where its house stands; `rooms`: where the floor is higher, `home`: its own lot, both along the street
  const { asker } = act,
    laid = layOutAct(act, cast, mention),
    { beats, shots, people, things, seen, lasts } = laid,
    props = Object.fromEntries(Object.entries(act.props ?? {}).map(([name, prop]) => [name, propOf(prop, places, aspects)])),
    who = Object.fromEntries(Object.keys(people).map(name => [name, personOf(cast[name])])),
    looks = Object.fromEntries(Object.keys(people).map(name => [name, lookOf(cast[name])]));
  const beatAt = t => beats.findLast(beat => beat.start <= t) ?? beats[0],
    seeds = Object.fromEntries(Object.keys(people).map((name, i) => [name, i * 3.7 + 1]));
  const read = (name, what, t, blend) => {
    const { first, keys } = people[name];
    let value = blend.of(first[what]);
    for (const key of keys) {
      if (key.t > t) break;
      if (key.what === what) value = blend.mix(value, blend.of(key.value), smooth(between(t, key.t, key.over)));
    }
    return value;
  };
  const plain = { of: v => v, mix: (a, b, k) => mix(a, b, k) },
    swap = { of: v => v, mix: (a, b, k) => (k >= 0.5 ? b : a) },
    angle = { of: v => v, mix: turned };
  const feeling = {
    of: m => MOODS[m],
    mix: (a, b, k) => ({
      brow: mix(a.brow, b.brow, k),
      lid: mix(a.lid, b.lid, k),
      blush: mix(a.blush, b.blush, k),
      head: mix(a.head, b.head, k),
      droop: mix(a.droop, b.droop, k),
    }),
  };
  const posture = {
    of: a => ({ r: ARMS[a].r, l: ARMS[a].l, tip: ARMS[a].tip ?? 0, side: ARMS[a].side ?? 0, free: +(a === 'down') }),
    mix: (a, b, k) => ({ r: mix(a.r, b.r, k), l: mix(a.l, b.l, k), tip: mix(a.tip, b.tip, k), side: mix(a.side, b.side, k), free: mix(a.free, b.free, k) }),
  };
  const floorAt = (s, y) => (y < ROOM.front && y > ROOM.back && rooms.some(([from, to]) => s > from && s < to) ? ROOM.floor : PAVEMENT);
  const seatOf = (name, t) => {
      const seat = read(name, 'sits', t, plain);
      return [Math.min(1, seat / 0.1), seat];
    },
    standsAt = (name, t) => {
      const [s, y] = read(name, 'at', t, plain),
        [k, seat] = seatOf(name, t);
      return [middle + s, y, floorAt(middle + s, y) + k * (seat - SEAT * cast[name].tall)];
    };
  const faceOf = (name, t) => {
    const [s, y, z] = standsAt(name, t);
    return [s, y, z + FACE_UP * cast[name].tall];
  };
  /* Where somebody looks, as turns of the head; the eyes go a little further. */
  function lookTo(name, target, t, turn, eye) {
    if (target === 'ahead') return [0, 0];
    if (target === 'phone') return [-0.06, -0.3];
    if (target === 'down') return [0.05, -0.34];
    if (target === 'up') return [0, 0.36];
    const [s, y, z] = faceOf(name, t),
      there =
        target === 'reader'
          ? [-eye[0], eye[1], eye[2]]
          : target in people
            ? faceOf(target, t)
            : props[target].isLoose
              ? spotOf(target, t, 0).at.map((v, i) => v + (i === 2 ? props[target].wide * 0.6 : 0))
              : [middle + props[target].at[0], props[target].at[1], props[target].at[2] + props[target].wide * 0.6],
      ds = there[0] - s,
      dy = there[1] - y,
      side = turned(0, Math.atan2(ds, dy) / RAD - turn, 1) * RAD;
    return [Math.max(-1.05, Math.min(1.05, side)), Math.max(-0.4, Math.min(0.4, Math.atan2(there[2] - z, Math.hypot(ds, dy))))];
  }
  /* The telephone the asker holds up, larger than it is, so that it can be read. */
  const phoneAt = t => {
    const [s, y, z] = standsAt(asker, t);
    return [s - middle + TELEPHONE.beside, y - TELEPHONE.before, z - PAVEMENT + TELEPHONE.foot + TELEPHONE.tall / 2];
  };
  /* How somebody stands. `looksTo(turn)`: the turns of the head, which do not move the hands. */
  function nowOf(name, t, idle, looksTo) {
    const { first, keys, did } = people[name],
      beat = beatAt(t),
      seed = seeds[name];
    let far = 0,
      speed = 0;
    for (const key of keys) {
      if (key.t > t) break;
      if (!key.far) continue;
      const k = between(t, key.t, key.over);
      far += key.far * smooth(k);
      if (k < 1) speed = (key.far / key.over) * 6 * k * (1 - k);
    }
    const [s, y, z] = standsAt(name, t),
      turn = read(name, 'turn', t, angle),
      runs = first.gait === 'run',
      hands = read(name, 'arms', t, posture),
      look = looksTo(turn);
    const now = {
      s,
      y,
      z,
      sits: seatOf(name, t)[0],
      wears: read(name, 'wears', t, swap),
      sink: 0,
      lean: 0,
      roll: 0,
      look,
      turn: turn * RAD,
      mood: read(name, 'mood', t, feeling),
      mouth: MOODS[read(name, 'mood', t, swap)].mouth,
      hands,
      tip: hands.tip,
      side: hands.side,
      free: hands.free,
      holds: read(name, 'holds', t, swap),
      stride: far / (runs ? STRIDE * 1.7 : STRIDE),
      pace: Math.min(runs ? 2 : 1.2, speed / WALK),
    };
    for (const { t: since, does, until } of did) if (since <= t && t < until) does(now, t - since);
    const clock = now.isFrozen ? 0 : idle + seed,
      round = Math.floor(clock / 2.9),
      blinks = clock - round * 2.9 - noise(round + seed) * 1.9;
    now.blink = blinks > 0 && blinks < 0.15 ? Math.abs(blinks / 0.075 - 1) : 1;
    now.breath = Math.sin(clock * 2.1);
    now.sway = Math.sin(clock * 0.9) * 0.018;
    now.glance = look.map(v => v * 0.9 + (now.isFrozen ? 0 : (noise(Math.floor(clock * 0.7) + seed) - 0.5) * 0.16));
    now.look = look.map(v => v * 0.72);
    const said = t - beat.start;
    now.talk = beat.say?.[0] === name && said > 0.1 && said < beat.mouth ? Math.abs(Math.sin(said * 13)) * (0.45 + noise(Math.floor(said * 5)) * 0.55) : null;
    now.shake = beat.cue?.includes('phone-buzz') && now.holds === 'phone' && said < 0.9 && said % 0.5 < 0.3 ? Math.sin(said * 90) * 0.1 : 0;
    return now;
  }
  function person(name, t, idle, eye) {
    const { first, keys } = people[name];
    const looksTo = turn => {
      let look = [0, 0];
      for (const key of [{ t: -1, over: 0, what: 'look', value: first.look }, ...keys]) {
        if (key.t > t) break;
        if (key.what === 'look') look = mix(look, lookTo(name, key.value, t, turn, eye), smooth(between(t, key.t, key.over)));
      }
      return look;
    };
    return partsOf(who[name], cast[name].tall, nowOf(name, t, idle, looksTo));
  }
  /* ---------- What is in somebody's hand ---------- */
  /* `hand`: such as "xiaohe left". Where it is on the street, and how its owner is turned. */
  function handAt(hand, t, idle) {
    const [name, side] = hand.split(' '),
      now = nowOf(name, t, idle, () => [0, 0]);
    partsOf(who[name], cast[name].tall, now);
    const [x, y, z] = now.handsAt[side];
    return { at: [-x, y, z], turn: now.turn / RAD };
  }
  /* Every step that brings a thing to another place: into a hand, out of it, or by a move with a `to`. */
  const placesOf = name => [{ t: 0, over: 0, ...props[name], to: props[name].at }, ...things[name].filter(({ show, to }) => show.places || to)],
    handOf = (name, t) => placesOf(name).findLast(step => step.t <= t).hand;
  /*
   * Where a thing is on the street, and how it is turned: in a hand it goes and turns with its owner, until it leaves the
   * hand. `without`: a move that is left out, for it draws the way itself.
   */
  function spotOf(name, t, idle, without) {
    let spot;
    const steps = placesOf(name);
    for (const [i, step] of steps.entries()) {
      const { t: since, over, hand, to, show } = step;
      if (since > t) break;
      if (step === without) continue;
      const { turn = 0, nod = 0, roll = 0 } = show && !show.places ? spot : step; // a move leaves it turned as it was
      let next = { at: to && [middle + to[0], to[1], to[2]], turn, nod, roll };
      if (hand) {
        const held = handAt(hand, Math.min(t, steps[i + 1]?.t ?? t), idle);
        next = { at: held.at, turn: held.turn + turn, nod, roll };
      }
      const k = spot ? smooth(between(t, since, over)) : 1;
      spot = k === 1 ? next : { at: mix(spot.at, next.at, k), turn: turned(spot.turn, next.turn, k), nod: turned(spot.nod, next.nod, k), roll: turned(spot.roll, next.roll, k) };
    }
    return spot;
  }
  const turnsOf = ({ turn, nod, roll }) => times(aboutZ(turn * RAD), aboutX(nod * RAD), aboutY(roll * RAD));
  function prop(name, t, swing, idle) {
    const one = props[name];
    let isShown = one.shown !== false,
      rest = {},
      dust = [];
    const place = [...one.at];
    let last = null;
    for (const step of things[name]) {
      if (step.t > t) break;
      if (last?.to)
        last.to.forEach((v, i) => {
          place[i] = v;
        });
      last = step;
      if (one.isLoose && step.to) spotOf(name, step.t, idle, step).at.forEach((v, i) => (place[i] = i ? v : v - middle));
      const k = between(t, step.t, step.over);
      isShown = !(step.show.leaves && k >= 1);
      rest = {
        ...step.show.pose(k, {
          from: place,
          place,
          phone: step.show === SHOWS.leave && phoneAt(step.t),
          to: step.to,
          tilt: step.tilt,
          arc: step.arc,
          by: step.by,
          tall: one.tall ?? one.wide,
          wide: one.wide,
        }),
      };
      if (step.show.dust)
        dust = dustAt(
          [middle + (step.to ?? place)[0], (step.to ?? place)[1], (step.to ?? place)[2]],
          one.wide * 0.6,
          t - step.t - step.over * step.show.dust * (step.show === SHOWS.crash ? 2.1 : 1),
        );
    }
    if (!isShown) return dust;
    const spot = one.isLoose && spotOf(name, t, idle, last?.show.places ? undefined : last);
    if (spot) spot.at.forEach((v, i) => (place[i] = i ? v : v - middle));
    const { move = [0, 0, 0], up = 0, toward = 0, roll = 0, nod = 0, spin = 0, size = 1, high = 1, wide = 1 } = rest,
      lift = (one.tall ?? 0) / 2;
    const pose = times(
      shift(-(middle + place[0] + move[0]), place[1] + move[1] + toward, place[2] + move[2] + up),
      aboutZ(spin * RAD),
      shift(0, 0, lift * (nod ? Math.cos(Math.min(1.42, Math.abs(nod))) : 1)),
      aboutX(nod),
      aboutY(roll),
      stretch(size * wide, size, size * high),
      shift(0, 0, -lift),
      ...(spot ? [turnsOf(spot)] : []),
    );
    const off = last?.show === SHOWS.hoist ? Math.max(0, t - last.t - last.over) * 9 : 7,
      ropes =
        off < 7
          ? [-1, 1].map(k => {
              const [x, y, z] = pointOf(pose, [k * one.wide * 0.36, 0, one.tall]);
              return { thing: ROPE_THING, pose: times(shift(x, y, z + off), stretch(1, 1, 7)) };
            })
          : []; // the ropes go up when it hangs
    return [...one.parts(pose, { ...rest, swing }), ...ropes, ...dust];
  }
  const isCarried = (name, t) => props[name].isLoose && !!handOf(name, t); // it goes with its owner when the act is over
  function view(t, W, H) {
    // the shot at this time; a new one is cut to, or travelled to
    let now = null;
    for (const planned of shots) {
      if (planned.t > t) break;
      const shot = { ...planned, ...(W < H && planned.phone), ...(mention && planned.yours) };
      const point =
          shot.on === 'phone' || shot.on === 'screen'
            ? (([s, y, z]) => [middle + s, y, z])(phoneAt(t))
            : Array.isArray(shot.on)
              ? [middle + shot.on[0], shot.on[1], shot.on[2]]
              : faceOf(shot.on, t),
        zoom = mix(1, shot.push ?? 1, between(t, shot.t, shot.until - shot.t)),
        next = viewOfShot(shot, point, W, H, zoom),
        k = now && !shot.cut ? smooth(between(t, shot.t, shot.over ?? 0.45)) : 1;
      now = k >= 1 ? next : blendViews(now, next, k);
      const rocks = shot.shake === undefined ? 0 : t - shot.t - shot.shake;
      if (rocks > 0 && rocks < 0.6) now = { ...now, y: now.y + Math.sin(rocks * 55) * 11 * (1 - rocks / 0.6) };
    }
    return now;
  }
  return {
    lasts,
    beats,
    beatAt,
    view,
    less: (act.less ?? []).map(name => beats.find(beat => beat.name === name).end - 0.05),
    hourAt: t => beatAt(t).hour,
    /* How high the sun stands, in degrees; without a word about it in the act, as high as on every street. */
    sunAt(t) {
      let high = act.sun;
      for (const beat of beats) {
        if (beat.start > t) break;
        if (beat.sun !== undefined) high = mix(high, beat.sun, smooth(between(t, beat.start, beat.seconds)));
      }
      return high;
    },
    insideAt: t => beatAt(t).inside,
    screenOn: t => beatAt(t).screen !== 'off',
    /* What stands in the corner at this time: money runs while it is paid. */
    counts(t) {
      const beat = beatAt(t),
        k = smooth(between(t, beat.start + 0.15, Math.min(1.2, beat.seconds - 0.4)));
      return {
        money: seen.money !== undefined && t >= seen.money ? Math.round(mix(...beat.money, k) / 10) * 10 + 0 : null,
        days: seen.days !== undefined && t >= seen.days ? beat.days[+(t >= beat.start + (beat.daysAfter ?? 0))] : null,
      };
    },
    /* Whether it has a beat, which the metronome in the corner shows. */
    isTicking: beats.some(({ tick }) => tick !== undefined),
    swingAt(t) {
      const beat = beatAt(t);
      return Math.sin((beat.beaten + ((Math.min(t, beat.end) - beat.start) * beat.tick) / 60) * Math.PI);
    },
    propNames: Object.keys(props),
    propAt: (name, t) => prop(name, t, 0, 0),
    backOf: (name, t) => (isCarried(name, t) ? -Infinity : (props[name].isLoose ? spotOf(name, t, 0).at : props[name].at)[1] - (props[name].behind ?? 0)), // for the check of what moves; nothing is behind what is in a hand
    bodiesAt: t => Object.keys(people).map(name => ({ name, at: standsAt(name, t), tall: cast[name].tall, build: cast[name].build })), // for the check of where people stand
    /*
     * What it leaves on the street, without its people. `isOver`: seen from another act, which has only what stands
     * before this one's own house.
     */
    scenery(t, isOver = false, idle = 0) {
      const swing = this.swingAt(t),
        isAtHome = ({ at: [s] }) => middle + s > home[0] && middle + s < home[1];
      return Object.keys(props)
        .filter(name => !isOver || act.stands || isAtHome(props[name]))
        .filter(name => !isOver || !isCarried(name, t))
        .flatMap(name => prop(name, t, swing, idle));
    },
    /*
     * `isWhole`: with those too who are elsewhere on the street; from afar only who is at home. `drawn`: the looks of
     * those who stand on the street already, who are not drawn again; whoever is drawn here is added.
     */
    parts(t, idle, eye, isWhole, drawn) {
      const there = Object.keys(people).filter(name => {
        const [s] = standsAt(name, t);
        return (isWhole || (s > home[0] && s < home[1])) && !drawn.includes(looks[name]);
      });
      drawn.push(...there.map(name => looks[name]));
      return [
        ...there.flatMap(name => person(name, t, idle, eye)),
        ...(isWhole || !act.stands ? this.scenery(t, false, idle) : []),
        ...(beatAt(t).asks ? (([s, y, z]) => [{ thing: TELEPHONE_THING, pose: shift(-(middle + s), y, z - TELEPHONE.tall / 2) }])(phoneAt(t)) : []),
      ];
    },
    /* What the page lays over the picture: the telephone's screen, and the mark on a panel. */
    asksAt(t) {
      const beat = beatAt(t);
      if (!beat.asks) return null;
      const [s, y, z] = phoneAt(t);
      return {
        words: beat.asks,
        isWhole: beat.shot?.on === 'screen',
        left: beat.start + beat.seconds - t,
        k: between(t, beat.start, beat.seconds),
        at: { s: middle + s, y: y + 0.012, z: z - TELEPHONE.tall / 2 + TELEPHONE.edge, w: TELEPHONE.wide - 2 * TELEPHONE.edge },
        tall: TELEPHONE.tall - 2 * TELEPHONE.edge,
      };
    },
    markAt(t) {
      const beat = beatAt(t),
        { mark } = beat;
      if (!mark) return null;
      const { wide, tall } = props[mark.on],
        [s, y, z] = spotOf(mark.on, t, 0).at;
      return { part: mark.part, isLight: !!mark.light, k: between(t, beat.start + mark.after, 0.3), at: { s, y: y + 0.02, z, w: wide }, tall };
    },
    /* The name on the plate of who is on the telephone. */
    calledOf: name => cast[name].name,
    /* The name over the words of who stands there: over the first ones only, and only of those in `named`. */
    labelOf: (name, beat) => (act.named?.includes(name) && beat === beats.find(({ say }) => say?.[0] === name) ? cast[name].name : null),
    voiceOf: name => voiceOf(cast, name),
    /* Above whose head the words of this moment hang; a voice in the telephone has no head. */
    headOf: (name, t) => (name in people ? (([s, y, z]) => [s, y, z + (HEAD.r + 0.05) * cast[name].tall])(faceOf(name, t)) : null),
  };
}
const blendViews = (a, b, k) => ({
  to: mix(a.to, b.to, k),
  yaw: mix(a.yaw, b.yaw, k),
  pitch: mix(a.pitch, b.pitch, k),
  far: Math.exp(mix(Math.log(a.far), Math.log(b.far), k)),
  u: Math.exp(mix(Math.log(a.u), Math.log(b.u), k)),
  x: mix(a.x, b.x, k),
  y: mix(a.y, b.y, k),
  ear: mix(a.ear, b.ear, k),
});

export { DOES, PUFF, SHOWS, THINGS, blendViews, keeperOf, metronomeAt, stageOf };
