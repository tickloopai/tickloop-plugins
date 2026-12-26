import { MUSIC, OPEN, ROOMS, WHILE_ASKED } from './music.mjs';
import { MAKERS as STREET_MAKERS, diceOf } from './sound.mjs';

/*
 * The score of the acts: a metronome, one tune around it, people who babble, and things that make a noise. All of it is
 * made here, sample by sample; nothing is fetched, no speech is recorded or synthesised.
 * It borrows the bells, paper, birds and children of sound.mjs, and plays into the context that sound-key.mjs opens
 * with the stage.
 */
const RATE = 32000,
  TURN = Math.PI * 2; // the rate of sound.mjs's takes too

/*
 * The tune, in beats of the metronome. It comes LATE, half a beat behind, in every act; only `full`, at the very end,
 * is in step with it. Its first three notes are the three sums of act 1. A question stops on the second of the scale,
 * open; the answer comes home to the first.
 * `pace`: beats a minute when no metronome is heard.
 */
const LATE = 0.5;
const BEGINS = [
    ['G4', 0, 0.8],
    ['A4', 0.5, 0.85],
    ['C5', 1, 1],
  ],
  QUESTION = [...BEGINS, ['E5', 3, 0.9], ['D5', 4, 1]],
  ANSWER = [...BEGINS, ['D5', 3, 0.85], ['A4', 3.5, 0.8], ['C5', 4, 1]];
const after = (beats, notes) => notes.map(([note, beat, loud]) => [note, beat + beats, loud]);
const TUNES = {
  alone: { late: LATE, pace: 92, notes: QUESTION },
  question: { late: LATE, pace: 60, notes: [...QUESTION, ['C4', 1, 0.4], ['G3', 4, 0.5], ['B3', 4, 0.3]] },
  open: {
    late: LATE,
    pace: 66,
    notes: [
      ['E5', 0, 0.8],
      ['D5', 1, 0.9],
      ['G3', 1, 0.4],
    ],
  },
  night: {
    late: LATE,
    pace: 60,
    notes: [
      ['E4', 0, 0.8],
      ['G4', 0.5, 0.85],
      ['A4', 1, 1],
      ['C5', 3, 0.85],
      ['B4', 4, 0.9],
      ['A3', 1, 0.45],
      ['E3', 4, 0.5],
      ['G3', 4, 0.3],
    ],
  }, // the same steps from the sixth: the woman who counts
  full: {
    late: 0,
    pace: 52,
    notes: [
      ...QUESTION,
      ['C4', 1, 0.45],
      ['E4', 1, 0.35],
      ['G3', 4, 0.5],
      ['B3', 4, 0.4],
      ...after(8, ANSWER),
      ...after(8, [
        ['F3', 1, 0.45],
        ['A3', 1, 0.4],
        ['G3', 3, 0.45],
        ['C3', 4, 0.55],
        ['G3', 4, 0.4],
        ['E4', 4, 0.45],
      ]),
    ],
  },
};

/*
 * Who speaks. `pitch` in hertz, `pace` in seconds a letter, `mouth` scales the formants (a smaller mouth is higher),
 * `range` the ups and downs, `breath` the air in it.
 */
const SPEAKERS = {
  lin: { pitch: 226, pace: 0.135, mouth: 1, range: 0.95, breath: 0.07 },
  mama: { pitch: 204, pace: 0.125, mouth: 0.97, range: 1.3, breath: 0.1, isOnTelephone: true },
  'mama-here': { pitch: 204, pace: 0.15, mouth: 0.97, range: 1.1, breath: 0.12 },
  landlord: { pitch: 104, pace: 0.185, mouth: 0.83, range: 0.7, breath: 0.14 },
  'hurry-1': { pitch: 148, pace: 0.125, mouth: 0.9, range: 1.3, breath: 0.05 },
  'hurry-2': { pitch: 262, pace: 0.11, mouth: 1.04, range: 1.4, breath: 0.05 },
  'hurry-3': { pitch: 176, pace: 0.095, mouth: 0.94, range: 1.5, breath: 0.05 },
  teacher: { pitch: 122, pace: 0.165, mouth: 0.87, range: 1.1, breath: 0.07 },
  ache: { pitch: 168, pace: 0.115, mouth: 0.93, range: 1.2, breath: 0.05 },
  xiaoman: { pitch: 248, pace: 0.155, mouth: 1.02, range: 0.7, breath: 0.22 },
  laobai: { pitch: 112, pace: 0.175, mouth: 0.86, range: 0.6, breath: 0.12 },
  librarian: { pitch: 238, pace: 0.115, mouth: 1, range: 1.2, breath: 0.1 },
  foreman: { pitch: 96, pace: 0.16, mouth: 0.82, range: 0.8, breath: 0.1 },
  pupil: { pitch: 290, pace: 0.1, mouth: 1.08, range: 1.1, breath: 0.05 },
  client: { pitch: 230, pace: 0.13, mouth: 1, range: 1, breath: 0.06 },
  'row-1': { pitch: 98, pace: 0.15, mouth: 0.8, range: 0.9, breath: 0.06 },
  'row-2': { pitch: 215, pace: 0.13, mouth: 1, range: 1.4, breath: 0.08 },
  'row-3': { pitch: 150, pace: 0.19, mouth: 0.9, range: 0.4, breath: 0.2 },
  'row-4': { pitch: 120, pace: 0.13, mouth: 0.86, range: 1.3, breath: 0.05 },
  'row-5': { pitch: 268, pace: 0.115, mouth: 1.05, range: 1.5, breath: 0.05 },
  'row-6': { pitch: 172, pace: 0.14, mouth: 0.95, range: 0.6, breath: 0.08 },
  'row-7': { pitch: 330, pace: 0.13, mouth: 1.16, range: 1.1, breath: 0.06 },
  'crew-1': { pitch: 276, pace: 0.115, mouth: 1.06, range: 1.3, breath: 0.05 },
  'crew-2': { pitch: 138, pace: 0.13, mouth: 0.9, range: 1, breath: 0.05 },
  'crew-3': { pitch: 304, pace: 0.125, mouth: 1.1, range: 1.15, breath: 0.08 },
};
/* Whoever a shop only names, as somebody on the telephone, speaks with this voice. */
const LENT_VOICE = SPEAKERS.client;
/* `shift` and `slope` (over one phrase) in semitones, `tremble` in semitones at TREMBLES times a second. */
const TREMBLES = 6.2;
const MOODS = {
  calm: { pace: 1, shift: 0, range: 1, slope: -2, breath: 1, tremble: 0, loud: 1 },
  glad: { pace: 0.92, shift: 3, range: 1.6, slope: 0, breath: 0.7, tremble: 0, loud: 1.1 },
  worried: { pace: 0.96, shift: 2, range: 0.8, slope: 1, breath: 2, tremble: 0.55, loud: 0.9 },
  surprised: { pace: 0.88, shift: 4.5, range: 1.7, slope: 2, breath: 1.2, tremble: 0, loud: 1.1 },
  tired: { pace: 1.35, shift: -2.5, range: 0.45, slope: -3.5, breath: 3.5, tremble: 0, loud: 0.72 },
  firm: { pace: 0.95, shift: 0.5, range: 1.15, slope: -3, breath: 0.6, tremble: 0, loud: 1.15 },
};

/*
 * Every cue a beat may name (`cue`): the parts it is made of. A `thing` is heard once, `after` seconds from the start
 * of the beat (`far`: how much comes back from the houses; `goesOn`: it does not begin again while it sounds); `cuts`
 * ends a thing; `tune` begins one;
 * `street` is how much of the street's own sound is left; `beatIn` puts the next beat of the metronome there; `before`
 * keeps a voice of the same beat waiting.
 */
const slaps = (...times) => times.map(after => ({ thing: 'paperSlap', after, level: 0.24, far: 0.1 })); // a sheet sticks .3 s after its time here
/*
 * Whoever stands in the row of 下一个字 has a note, that of the question first; only the full stop brings them home. In act
 * 2 they never get there: the stamp cuts them off.
 */
const ROW = ['G4', 'A4', 'C5', 'E5', 'D5', 'B4'],
  WORD = { level: 0.21, far: 0.35 },
  word = (n, at) => ({ note: ROW[n - 1], after: at, ...WORD });
const CUES = {
  ...Object.fromEntries(ROW.map((_, i) => [`word-${i + 1}`, [word(i + 1, 0.5)]])),
  'full-stop': ['C5', 'C4', 'E4', 'G4'].map((note, i) => ({ note, after: 2.05, ...WORD, level: i ? 0.1 : 0.22 })),
  thinks: [{ thing: 'tangle', after: 0.35, level: 0.09, far: 0.3 }],
  'row-gasps': [{ thing: 'gasps', after: 0.65, level: 0.13, far: 0.3 }],
  'letter-falls': [{ thing: 'letterFalls', level: 0.24, far: 0.2 }],
  'evening-street': [{ thing: 'nightAir', level: 0.05, far: 0.4 }],
  'book-stands': [
    { thing: 'comesOff', after: 0.6, level: 0.12, far: 0.2 },
    { thing: 'bookDown', after: 1.2, level: 0.24, far: 0.2 },
  ],
  'books-run': [
    word(4, 0.05),
    word(5, 0.25),
    word(6, 0.45),
    { thing: 'bookDown', after: 1.35, level: 0.24, far: 0.2 },
    word(4, 1.45),
    word(5, 1.6),
    word(6, 1.75),
    { thing: 'bookDown', after: 2.7, level: 0.24, far: 0.2 },
  ],
  'stamp-door': [{ cuts: 'note' }, { thing: 'stampDoor', level: 0.46, far: 0.35 }],
  'pages-turn': [{ thing: 'pages', level: 0.17, far: 0.1 }],
  'pages-fly': [{ thing: 'pagesFly', level: 0.17, far: 0.1 }],
  'piles-drop': [0.41, 0.86, 1.31, 1.71, 2.06].map(after => ({ thing: 'bookDown', after, level: 0.26, far: 0.25 })),
  'phone-buzz': [{ thing: 'buzz', level: 0.2, before: 0.72 }],
  'phone-up': [{ thing: 'pickUp', level: 0.16 }],
  'phone-shout': [{ thing: 'crackle', level: 0.12 }],
  'steps-run': [
    { thing: 'running', level: 0.2, far: 0.2, crosses: true },
    { thing: 'running', after: 0.5, level: 0.16, far: 0.25, crosses: true },
    { thing: 'running', after: 0.9, level: 0.2, far: 0.2, crosses: true },
  ],
  'steps-walk': [{ thing: 'walking', level: 0.17, far: 0.15 }],
  'steps-away': [{ thing: 'walkingAway', level: 0.15, far: 0.4 }],
  'screen-on': [{ thing: 'screenOn', after: 0.5, level: 0.17, far: 0.4 }],
  'sum-low': [{ thing: 'sumLow', after: 0.31, level: 0.24, far: 0.25 }],
  'sum-middle': [{ thing: 'sumMiddle', after: 0.66, level: 0.24, far: 0.3 }],
  'sum-high': [{ thing: 'sumHigh', after: 0.66, level: 0.26, far: 0.35 }],
  'sum-crash': [{ thing: 'crash', after: 0.25, level: 0.42, far: 0.3 }],
  'tick-alone': [{ thing: 'tickSoft', after: 0.4, level: 0.3, far: 0.5 }],
  'tick-last': [{ thing: 'tickSoft', after: 0.4, level: 0.32, far: 0.6 }],
  'sign-fall': [{ thing: 'signFalls', level: 0.42, far: 0.25 }],
  'coin-in': [{ thing: 'cup', after: 1.62, level: 0.34, far: 0.3 }],
  'paper-slap': slaps(0.2),
  'paper-slap-2': slaps(0.1, 1.1),
  'paper-slap-3': slaps(0.1, 0.7, 1.3),
  'paper-last': [{ thing: 'paperLast', level: 0.26, far: 0.15 }],
  'paper-unroll': [
    { thing: 'unrolls', level: 0.2, far: 0.25 },
    { thing: 'lands', after: 0.8, level: 0.26, far: 0.4 },
  ],
  paper: [{ thing: 'paper', level: 0.16, far: 0.1 }],
  'money-run': [{ thing: 'money', level: 0.15, far: 0.08, goesOn: true }],
  'money-stop': [
    { cuts: 'money', after: 1.2 },
    { thing: 'stopsDead', after: 1.2, level: 0.3, far: 0.3 },
  ],
  hush: [{ isHush: true }],
  question: [{ tune: 'open' }],
  theme: [{ tune: 'alone' }],
  'theme-full': [{ tune: 'full' }],
  'crowd-press': [{ thing: 'pressing', level: 0.3, far: 0.15 }],
  'poster-slap': [{ thing: 'posterSlap', after: 0.29, level: 0.28, far: 0.2 }],
  'poster-flip': [{ thing: 'posterFlip', level: 0.22, far: 0.2 }],
  'tick-slow': [{ beatIn: 0.6 }],
  'sign-up': [
    { thing: 'hoist', after: 0.2, level: 0.24, far: 0.2 },
    ...[1.5, 1.7, 1.9].map((at, n) => ({ thing: `pop${n + 1}`, after: at, level: 0.2, far: 0.25 })),
  ],
  'metronome-start': [{ thing: 'setDown', level: 0.22, far: 0.2 }, { beatIn: 0.4 }, { tune: 'question' }],
  'days-appear': [{ thing: 'number', level: 0.16, far: 0.2 }],
  'strings-tangle': [{ thing: 'tangle', level: 0.2, far: 0.2 }],
  'card-fall': [{ thing: 'cardFalls', level: 0.24, far: 0.15 }],
  'strings-pull': [{ thing: 'straight', level: 0.22, far: 0.3 }],
  'line-red': [{ thing: 'lineRed', level: 0.2, far: 0.3 }],
  'lights-on': [{ thing: 'lights', level: 0.15, far: 0.45 }, { tune: 'question' }],
  'flags-up': [{ thing: 'flags', level: 0.16, far: 0.2 }],
  pencil: [{ thing: 'pencil', level: 0.1, far: 0.1 }],
  'night-street': [{ thing: 'nightAir', level: 0.06, far: 0.4 }],
  chalk: [{ thing: 'chalk', level: 0.16, far: 0.3 }],
  'board-knock': [{ thing: 'knock', level: 0.22, far: 0.3 }],
  'page-lands': [{ thing: 'lands', level: 0.28, far: 0.4 }],
  'board-turn': [{ thing: 'boardTurns', level: 0.16, far: 0.25 }, { tune: 'question' }],
  'clock-midnight': [{ thing: 'clockTurns', level: 0.26, far: 0.5 }],
  'door-open': [{ thing: 'door', level: 0.24, far: 0.3 }],
  bird: [{ thing: 'bird', level: 0.07, far: 0.5, side: 0.3 }],
  'silence-morning': [{ street: 0.25 }],
  'school-bell': [{ thing: 'schoolBell', level: 0.2, far: 0.6 }, { street: 1 }],
  'crowd-flood': [{ thing: 'flood', level: 0.26, far: 0.3 }],
  'camera-roll': [{ thing: 'camera', level: 0.16, far: 0.05 }],
  'film-opens': [{ thing: 'screenOn', level: 0.15, far: 0.4 }, { tune: 'question' }],
  sip: [{ thing: 'sip', level: 0.1, far: 0.05 }],
  'night-room': [{ street: 0.35 }, { tune: 'night' }],
  typing: [{ thing: 'typing', level: 0.12, far: 0.15 }],
  'chart-drop': [{ thing: 'charts', level: 0.34, far: 0.25 }],
  'long-look': [{ thing: 'longLook', level: 0.12, far: 0.5 }],
  'picture-off': [{ thing: 'comesOff', level: 0.2, far: 0.15 }],
  'cup-down': [{ thing: 'cup', level: 0.22, far: 0.15 }],
  morning: [{ street: 1 }, { thing: 'bird', level: 0.06, far: 0.5, side: -0.3 }, { tune: 'question' }],
  wipe: [{ thing: 'wipe', level: 0.12, far: 0.1 }],
  'sums-count': [{ thing: 'counts', level: 0.17, far: 0.15 }],
  'line-falls': [{ thing: 'lineFalls', level: 0.22, far: 0.25 }],
  'hat-off': [{ thing: 'hat', level: 0.13, far: 0.05 }],
  hug: [
    { thing: 'hat', level: 0.1, far: 0.05 },
    { thing: 'lands', after: 0.3, level: 0.2, far: 0.5 },
  ],
  roofs: [{ thing: 'overTheRoofs', level: 0.08, far: 0.4 }],
  stamp: [{ thing: 'stamp', level: 0.34, far: 0.12 }],
  'phone-down': [{ thing: 'hangUp', level: 0.1 }],
  'act-end': [{ isEnd: true }, { street: 1 }],
};

/* ---------- Tools of the makers. A take is a row of samples between -1 and 1. ---------- */
const silence = seconds => new Float32Array(Math.ceil(seconds * RATE));
const between = (dice, low, high) => low + dice() * (high - low);
const hiss = (dice, seconds) => silence(seconds).map(() => dice() * 2 - 1);
function low(samples, hertz) {
  const k = 1 - Math.exp((-TURN * hertz) / RATE);
  let y = 0;
  return samples.map(x => (y += (x - y) * k));
}
const high = (samples, hertz) => {
  const under = low(samples, hertz);
  return samples.map((x, i) => x - under[i]);
};
const band = (samples, from, to) => low(low(high(high(samples, from), from), to), to);
function level(samples, peak = 1) {
  const top = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
  return samples.map(x => (x / top) * peak);
}
const hertzOf = note => {
  const [, name, octave] = /^([A-G])(\d)$/.exec(note);
  return 440 * 2 ** (({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[name] - 9) / 12 + +octave - 4);
};
/* Lays `sound(t, done)` over `into`, from `at` on for `seconds`. */
function add(into, at, seconds, sound) {
  const from = Math.round(at * RATE),
    many = Math.min(into.length - from, Math.round(seconds * RATE));
  for (let i = 0; i < many; i++) into[from + i] += sound(i / RATE, i / many);
}
/* Lays one take over another. */
function lay(into, at, take, loud = 1) {
  const from = Math.round(at * RATE),
    many = Math.min(take.length, into.length - from);
  for (let i = 0; i < many; i++) into[from + i] += take[i] * loud;
}
/*
 * Something is struck: each part has its pitch, its strength and the seconds it rings; the blow takes `soft` seconds.
 */
function strike(into, at, parts, strength = 1, soft = 0.0012) {
  const from = Math.round(at * RATE);
  for (const [hertz, loud, rings] of parts) {
    // a ringing part follows from its last two samples
    const fades = Math.exp(-1 / (rings * RATE)),
      turn = (TURN * hertz) / RATE,
      a = 2 * fades * Math.cos(turn),
      b = fades * fades,
      until = Math.min(into.length - from, Math.round(rings * 7 * RATE));
    for (let i = 0, last = -Math.sin(turn) / fades, now = 0; i < until; i++) {
      into[from + i] += strength * loud * Math.min(1, i / RATE / soft) * now;
      [last, now] = [now, a * now - b * last];
    }
  }
}
const thud = (into, at, hertz, strength, rings = 0.06) =>
  strike(
    into,
    at,
    [
      [hertz, 1, rings],
      [hertz * 1.9, 0.55, rings * 0.6],
      [hertz * 3.3, 0.3, rings * 0.35],
    ],
    strength,
    0.002,
  );
const click = (into, at, noise, strength, fades = 0.004) =>
  add(into, at, fades * 8, t => strength * Math.min(1, t / 0.0004) * Math.exp(-t / fades) * noise[Math.floor(t * RATE)]);
/* A gust: noise that swells and goes. */
const gust = (into, at, noise, strength, sharp = 2) =>
  add(into, at, noise.length / RATE, (t, done) => strength * Math.sin(Math.PI * done) ** sharp * noise[Math.floor(t * RATE)]);
/* A string: a short noise runs round a loop as long as its wave and gets duller. */
function pluck(into, at, dice, hertz, strength, dull = 0.5) {
  const loop = low(hiss(dice, 1 / hertz), 3500),
    from = Math.round(at * RATE),
    n = loop.length,
    mean = loop.reduce((sum, x) => sum + x, 0) / n;
  for (let i = 0; i < n; i++) loop[i] -= mean;
  for (let i = 0; from + i < into.length; i++) {
    const k = i % n,
      x = loop[k];
    into[from + i] += strength * Math.min(1, i / 24) * x;
    loop[k] = 0.994 * ((1 - dull) * x + dull * loop[(k + 1) % n]);
  }
}
/* The tune's own voice, a soft hammer on two strings that are not quite one. */
const FELT = [
  [1, 1, 1.1],
  [2, 0.34, 0.7],
  [3, 0.13, 0.45],
  [4, 0.06, 0.3],
  [5, 0.025, 0.2],
];
function felt(into, at, note, strength = 1) {
  const hertz = hertzOf(note),
    slower = (440 / hertz) ** 0.4;
  for (const apart of [0.9994, 1.0006])
    strike(
      into,
      at,
      FELT.map(([n, loud, rings]) => [hertz * n * apart * (1 + 0.0003 * n * n), loud, rings * slower]),
      strength / 2,
      0.006,
    );
}
/* The voices of music.mjs: a nylon string, a wooden bar, and a metal one that trembles. */
const VOICES = {
  string(note) {
    const out = silence(2.8);
    pluck(out, 0, diceOf(Math.round(hertzOf(note))), hertzOf(note), 1, 0.38);
    return low(out, 2600);
  },
  bar(note) {
    const out = silence(1.1),
      hertz = hertzOf(note),
      longer = (300 / hertz) ** 0.5;
    strike(out, 0, [[hertz, 1, 0.2 * longer], [hertz * 3.93, 0.22, 0.05], [hertz * 9.2, 0.06, 0.02]], 1, 0.003);
    return out;
  },
  vibe(note) {
    const out = silence(4.2),
      hertz = hertzOf(note);
    strike(out, 0, [[hertz, 1, 1.1], [hertz * 4, 0.12, 0.35]], 1, 0.012);
    return out.map((x, i) => x * (0.86 + 0.14 * Math.sin((TURN * 4.6 * i) / RATE)));
  },
};
/* Goes round without a seam: its last `seam` seconds flow into its first. */
function round(samples, seam = 0.5) {
  const n = Math.round(seam * RATE),
    out = samples.slice(0, samples.length - n);
  for (let i = 0; i < n; i++) out[i] = samples[i] * Math.sin(((i / n) * Math.PI) / 2) + samples[out.length + i] * Math.cos(((i / n) * Math.PI) / 2);
  return out;
}
const humming = (seconds, parts, noise) => silence(seconds).map((_, i) => parts.reduce((sum, [hertz, loud]) => sum + loud * Math.sin((TURN * hertz * i) / RATE), noise[i]));
/* What a room sounds like by itself. Whole waves fit into the seconds that go round. */
const HUMS = {
  fridge: dice => round(humming(4.5, [[50, 0.5], [100, 1], [150, 0.4], [200, 0.25]], band(hiss(dice, 4.5), 250, 900).map(x => x * 0.5))),
  lift: dice => round(humming(4.5, [[60, 1], [120, 0.6], [180, 0.2]], low(hiss(dice, 4.5), 260).map(x => x * 1.6))),
  engine: dice => round(humming(4.5, [[26, 0.6], [52, 1], [78, 0.5], [104, 0.3]], low(hiss(dice, 4.5), 180).map(x => x * 1.4))),
  air: dice => round(band(hiss(dice, 6.5), 140, 700)),
  people: dice => round(low(gathering(dice, 16, 9.5, () => dice() * 8), 1400)),
};
/* A sheet flies up and slaps on. */
function flies(out, dice, at) {
  const swift = between(dice, 900, 1500);
  gust(out, at, band(hiss(dice, 0.3), swift, swift * 2.6), 1.2, 3);
  click(out, at + 0.3, low(hiss(dice, 0.1), 3200), 1, 0.008);
  for (let n = 0; n < 3; n++) click(out, at + 0.33 + dice() * 0.1, high(hiss(dice, 0.1), 1300), between(dice, 0.2, 0.5), between(dice, 0.003, 0.007));
}
const ends = (take, seconds = 0.03) => {
  const n = Math.round(seconds * RATE);
  for (let i = 0; i < n; i++) take[take.length - 1 - i] *= i / n;
  return take;
}; // nothing is cut off with a click
const borrowed = (voice, takes = STREET_MAKERS[voice].takes) => ({ takes, make: STREET_MAKERS[voice].make });

/* ---------- The things. `takes`: how many there are of it, so that it is not twice the same. ---------- */
const WOOD = [
    [1180, 1, 0.016],
    [1830, 0.7, 0.011],
    [2790, 0.45, 0.007],
    [420, 0.6, 0.028],
  ],
  WOOD_LOW = WOOD.map(([hertz, loud, rings]) => [hertz * 0.79, loud, rings * 1.15]);
const wooden = (parts, ringing, bright) => dice => {
  const out = silence(0.5);
  strike(
    out,
    0,
    parts.map(([hertz, loud, rings]) => [hertz, hertz > 1500 ? loud * bright : loud, rings * ringing]),
    1,
  );
  click(out, 0, high(hiss(dice, 0.05), 1500), 0.5 * bright, 0.0015);
  return level(out);
};
function feet(out, dice, at, many, pace, loudOf) {
  const rough = hiss(dice, 0.6),
    sole = low(rough, 800),
    scuff = band(rough, 1200, 3600);
  for (let n = 0; n < many; n++) {
    const skip = (dice() * 0.4 * RATE) | 0,
      loud = loudOf(n / many),
      when = at + n * pace * between(dice, 0.94, 1.06);
    thud(out, when, between(dice, 105, 135), 0.5 * loud, 0.022);
    add(
      out,
      when,
      0.08,
      t => loud * Math.min(1, t / 0.001) * Math.exp(-t / 0.013) * (1.6 * sole[skip + ((t * RATE) | 0)] + 0.5 * scuff[skip + ((t * RATE) | 0)]),
    );
  }
}
const sum = (notes, dullness) => ({
  takes: 1,
  make(dice) {
    const out = silence(2.2);
    click(out, 0, high(hiss(dice, 0.05), 1200), 0.4, 0.002);
    thud(out, 0, 180, 0.3, 0.025);
    notes.forEach((note, i) => felt(out, 0.004, note, i ? 0.45 : 1));
    return ends(level(low(out, dullness)));
  },
}); // a number comes down and stays, on a note of the tune
/* Somebody reads: `many` leaves a second go over. */
const leaves = (many, seconds) => ({
  takes: 1,
  make(dice) {
    const out = silence(seconds + 0.1),
      each = 1 / many;
    for (let n = 0; n < Math.round(many * seconds); n++) {
      const at = n * each * between(dice, 0.98, 1.02);
      gust(out, at, band(hiss(dice, each * 0.7), 1100, 3900), between(dice, 0.45, 0.8), 1.6);
      click(out, at + each * 0.72, low(hiss(dice, 0.05), 3200), between(dice, 0.5, 0.8), 0.003);
    }
    return ends(level(out));
  },
});
const MAKERS = {
  tickHard: { takes: 1, make: wooden(WOOD, 1, 1) },
  tockHard: { takes: 1, make: wooden(WOOD_LOW, 1, 1) },
  tickSoft: { takes: 1, make: wooden(WOOD, 1.7, 0.35) },
  tockSoft: { takes: 1, make: wooden(WOOD_LOW, 1.7, 0.35) },
  buzz: {
    takes: 1,
    make(dice) {
      // it shakes against her hand, twice
      const out = silence(0.8),
        rattle = band(hiss(dice, 0.3), 900, 2600);
      for (const at of [0.01, 0.36])
        add(out, at, 0.24, (t, done) => {
          const shake = Math.max(0, Math.sin(TURN * 172 * t));
          return (
            Math.min(1, done * 9, (1 - done) * 9) *
            (0.5 * Math.sin(TURN * 172 * t) + 0.5 * Math.sin(TURN * 344 * t) + 0.28 * Math.sin(TURN * 688 * t) + 1.1 * shake ** 3 * rattle[(t * RATE) | 0])
          );
        });
      return ends(level(out));
    },
  },
  pickUp: {
    takes: 1,
    make(dice) {
      const out = silence(0.25),
        noise = band(hiss(dice, 0.1), 700, 3000);
      click(out, 0, noise, 1, 0.005);
      click(out, 0.07, noise, 0.5, 0.003);
      thud(out, 0, 240, 0.25, 0.012);
      return level(out);
    },
  },
  hangUp: {
    takes: 1,
    make() {
      const out = silence(1);
      for (const at of [0.02, 0.42])
        add(out, at, 0.2, (t, done) => Math.min(1, done * 12, (1 - done) * 12) * (Math.sin(TURN * 450 * t) + 0.2 * Math.sin(TURN * 1350 * t)));
      return level(out);
    },
  }, // the line is dead
  crackle: {
    takes: 1,
    make(dice) {
      const out = band(hiss(dice, 0.95), 1300, 2900),
        shivers = low(hiss(dice, 0.95), 38),
        most = shivers.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
      return level(out.map((x, i) => x * Math.sin((Math.PI * i) / out.length) ** 0.5 * (Math.abs(shivers[i]) / most) ** 1.5));
    },
  }, // too loud for its little speaker
  running: {
    takes: 3,
    make(dice) {
      const out = silence(2.4);
      feet(out, dice, 0.02, 12, 0.178, done => 0.2 + 0.8 * Math.sin(Math.PI * (done + 0.04)) ** 2);
      return ends(level(out));
    },
  },
  walking: {
    takes: 1,
    make(dice) {
      const out = silence(2.3);
      feet(out, dice, 0.03, 5, 0.42, done => 0.8 + 0.2 * done);
      return ends(level(out));
    },
  },
  walkingAway: {
    takes: 1,
    make(dice) {
      const out = silence(4);
      feet(out, dice, 0.03, 7, 0.52, done => (1 - done) ** 1.5);
      return ends(level(out));
    },
  },
  screenOn: {
    takes: 1,
    make() {
      const out = silence(3);
      ['G4', 'C5', 'E5', 'G5'].forEach((note, i) => {
        const hertz = hertzOf(note);
        add(out, i * 0.07, 1.9 - i * 0.07, t => (Math.sin(Math.PI * Math.min(0.5, t / 0.5)) * Math.exp(-t / 0.5) * Math.sin(TURN * hertz * t)) / (1 + i * 0.3));
      });
      felt(out, 0.22, 'G5', 0.5);
      return ends(level(out));
    },
  },
  lands: {
    takes: 1,
    make() {
      const out = silence(3.2);
      thud(out, 0, 130, 0.45, 0.05);
      ['C4', 'G4', 'D5', 'E5'].forEach((note, i) => felt(out, 0.02 + i * 0.028, note, [0.8, 0.9, 0.6, 0.8][i]));
      return ends(level(out), 0.2);
    },
  }, // what was really made is there
  sumLow: sum(['G4', 'G3'], 1300),
  sumMiddle: sum(['A4', 'C4'], 5000),
  sumHigh: sum(['C5', 'E4', 'C4'], 7000),
  number: sum(['D5'], 6000),
  pop1: sum(['G4'], 5000),
  pop2: sum(['A4'], 5000),
  pop3: sum(['C5', 'E4'], 6000),
  signFalls: {
    takes: 1,
    make(dice) {
      // it creaks, comes loose at .25 s, is on the pavement at .75 s and rocks twice
      const out = silence(2.1);
      let at = 0.01;
      for (let n = 0; n < 8; n++) {
        strike(
          out,
          at,
          [
            [690 + n * 30, 0.5, 0.012],
            [1420 + n * 40, 0.3, 0.008],
          ],
          0.18 + n * 0.03,
        );
        at += 0.034 - n * 0.0015;
      }
      click(out, 0.25, high(hiss(dice, 0.05), 1800), 0.5, 0.003);
      gust(out, 0.4, band(hiss(dice, 0.36), 300, 1400), 1, 3);
      for (const [when, loud] of [
        [0.75, 1],
        [1.0, 0.4],
        [1.17, 0.2],
      ]) {
        thud(out, when, 128 + when * 25, loud, 0.06);
        strike(
          out,
          when,
          [
            [345, 0.5, 0.05],
            [610, 0.4, 0.035],
            [1130, 0.3, 0.02],
            [1900, 0.16, 0.012],
          ],
          loud,
        );
        click(out, when, low(hiss(dice, 0.1), 2600), loud * 0.9, 0.007);
      }
      return ends(level(out));
    },
  },
  crash: {
    takes: 1,
    make(dice) {
      // it falls for .45 s
      const out = silence(2.4),
        down = 0.45;
      let turn = 0;
      add(out, 0.03, down - 0.03, (t, done) => {
        turn += (TURN * (620 - 380 * done)) / RATE;
        return 0.16 * done ** 2 * Math.sin(turn);
      });
      gust(out, 0.12, band(hiss(dice, 0.34), 250, 1100), 0.8, 3);
      thud(out, down, 72, 1, 0.16);
      thud(out, down, 150, 0.8, 0.07);
      felt(out, down, 'G3', 0.35);
      click(out, down, low(hiss(dice, 0.3), 1100), 1.4, 0.02);
      for (let n = 0; n < 5; n++) thud(out, down + 0.12 + n * 0.055 * between(dice, 0.8, 1.2), between(dice, 320, 520), 0.2 / (n + 1), 0.02);
      gust(out, down + 0.05, band(hiss(dice, 0.9), 700, 2300), 0.16, 1);
      return ends(level(out));
    },
  },
  hoist: {
    takes: 1,
    make(dice) {
      const out = silence(2.2);
      for (let n = 0; n < 13; n++)
        strike(
          out,
          0.01 + n * 0.096,
          [
            [820 + n * 26, 0.6, 0.014],
            [1500 + n * 34, 0.35, 0.009],
            [430, 0.3, 0.012],
          ],
          between(dice, 0.22, 0.34),
        );
      gust(out, 0, band(hiss(dice, 1.3), 500, 1500), 0.22, 0.7);
      strike(
        out,
        1.3,
        [
          [520, 0.7, 0.03],
          [1240, 0.5, 0.02],
          [2300, 0.25, 0.012],
        ],
        1,
      );
      thud(out, 1.3, 165, 0.7, 0.04);
      click(out, 1.3, high(hiss(dice, 0.06), 900), 0.6, 0.003);
      return ends(level(out));
    },
  }, // up on its ropes for 1.3 s, and it holds
  paperSlap: {
    takes: 5,
    make(dice) {
      const out = silence(0.72);
      flies(out, dice, 0);
      return ends(level(low(out, 5500)));
    },
  },
  paperLast: {
    takes: 1,
    make(dice) {
      const out = silence(1.7);
      gust(out, 0.2, band(hiss(dice, 0.9), 420, 1500), 0.7, 1.3);
      for (const at of [0.42, 0.74]) gust(out, at, band(hiss(dice, 0.2), 900, 2600), 0.35, 2);
      click(out, 1.1, low(hiss(dice, 0.2), 2400), 1.1, 0.012);
      thud(out, 1.1, 150, 0.5, 0.04);
      return ends(level(out));
    },
  },
  unrolls: {
    takes: 1,
    make(dice) {
      const out = silence(0.95),
        whole = band(hiss(dice, 0.8), 500, 2400);
      add(
        out,
        0,
        0.8,
        (t, done) => (0.25 + 0.75 * done) * Math.min(1, done * 12, (1 - done) * 20) * whole[(t * RATE) | 0] * (1 + 0.5 * Math.sin(TURN * (9 + 14 * done) * t)),
      );
      click(out, 0.8, low(hiss(dice, 0.1), 2200), 1, 0.01);
      return ends(level(out));
    },
  },
  posterSlap: {
    takes: 1,
    make(dice) {
      const out = silence(0.9);
      gust(out, 0, band(hiss(dice, 0.22), 600, 2400), 0.5, 2);
      click(out, 0.22, low(hiss(dice, 0.1), 2800), 1.2, 0.009);
      thud(out, 0.22, 190, 0.5, 0.03);
      felt(out, 0.23, 'E4', 0.22);
      felt(out, 0.23, 'F4', 0.22);
      return ends(level(out), 0.2);
    },
  }, // two notes that do not go together: it is the wrong one
  posterFlip: {
    takes: 1,
    make(dice) {
      const out = silence(2.6);
      gust(out, 0, band(hiss(dice, 0.3), 500, 2000), 0.55, 2);
      gust(out, 0.27, band(hiss(dice, 0.3), 800, 2800), 0.6, 2.4);
      click(out, 0.58, low(hiss(dice, 0.08), 2600), 0.6, 0.006);
      felt(out, 0.6, 'C5', 0.55);
      felt(out, 0.6, 'E4', 0.4);
      felt(out, 0.6, 'G4', 0.35);
      return ends(level(out), 0.2);
    },
  },
  paper: borrowed('paper'),
  money: {
    takes: 1,
    make(dice) {
      const all = 9.5,
        out = silence(all + 0.08);
      for (let at = 0; at < all; at += 0.1 - (0.06 * at) / all) {
        const hertz = (2350 - (1150 * at) / all) * between(dice, 0.985, 1.015);
        strike(
          out,
          at,
          [
            [hertz, 1, 0.018],
            [hertz * 2.42, 0.35, 0.01],
            [hertz * 0.5, 0.3, 0.012],
          ],
          between(dice, 0.6, 0.85) + (0.15 * at) / all,
        );
      }
      return ends(level(low(out, 6000)));
    },
  }, // it runs lower and faster until something cuts it
  stopsDead: {
    takes: 1,
    make(dice) {
      const out = silence(1.6);
      strike(
        out,
        0,
        [
          [640, 0.8, 0.02],
          [1010, 0.5, 0.014],
        ],
        1,
      );
      thud(out, 0, 98, 0.8, 0.07);
      felt(out, 0, 'E3', 0.5);
      click(out, 0, low(hiss(dice, 0.05), 1800), 0.5, 0.004);
      return ends(level(out), 0.2);
    },
  },
  pressing: {
    takes: 1,
    make: dice => {
      const all = 7.5,
        out = gathering(dice, 30, all, n => (n / 30) * 5.6);
      return level(out.map((x, i) => x * (0.16 + 0.84 * Math.min(1, i / RATE / 6) ** 1.6)));
    },
  }, // more and more of them, and nearer
  setDown: {
    takes: 1,
    make(dice) {
      const out = silence(0.5);
      thud(out, 0, 210, 0.9, 0.03);
      strike(
        out,
        0,
        [
          [540, 0.5, 0.03],
          [1180, 0.3, 0.016],
        ],
        1,
      );
      click(out, 0, low(hiss(dice, 0.05), 2500), 0.6, 0.004);
      return ends(level(out));
    },
  },
  tangle: {
    takes: 2,
    make(dice) {
      const out = silence(1.3);
      for (const [at, hertz] of [
        [0, 207],
        [0.06, 220],
        [0.13, 233],
        [0.3, 196],
        [0.37, 247],
      ])
        pluck(out, at, dice, hertz * between(dice, 0.99, 1.01), 0.7, 0.5);
      return ends(level(out), 0.2);
    },
  },
  cardFalls: {
    takes: 2,
    make(dice) {
      const out = silence(0.8);
      pluck(out, 0, dice, 392, 0.5);
      gust(out, 0.1, band(hiss(dice, 0.28), 700, 2400), 0.4, 2);
      click(out, 0.42, low(hiss(dice, 0.06), 3000), 1, 0.006);
      thud(out, 0.42, 300, 0.4, 0.015);
      return ends(level(out), 0.1);
    },
  },
  straight: {
    takes: 1,
    make(dice) {
      const out = silence(2.9),
        steps = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'];
      for (let n = 0; n < 15; n++)
        pluck(out, n * 0.085, dice, hertzOf(steps[Math.min(n, 10)]) * (n > 10 ? [1, 0.749, 0.891, 1][n - 11] : 1), 0.55 + n * 0.02, 0.35);
      return ends(level(out), 0.5);
    },
  }, // fifteen strings
  lights: {
    takes: 1,
    make(dice) {
      const out = silence(3.2);
      ['G5', 'C6', 'A5', 'D6', 'C6', 'E6', 'G6', 'C7'].forEach((note, i) => {
        const hertz = hertzOf(note);
        strike(
          out,
          i * 0.13,
          [
            [hertz, 0.8, 0.4],
            [hertz * 2.76, 0.22, 0.12],
          ],
          between(dice, 0.5, 0.9),
          0.003,
        );
      });
      return ends(level(low(out, 5500)), 0.3);
    },
  },
  lineRed: {
    takes: 1,
    make(dice) {
      const out = silence(2);
      for (const [at, note, loud] of [
        [0, 'A4', 0.8],
        [0.22, 'A4', 1],
      ]) {
        felt(out, at, note, loud);
        strike(out, at, [[hertzOf(note) * 3, 0.3, 0.03]], loud);
      }
      click(out, 0, high(hiss(dice, 0.04), 1500), 0.2, 0.002);
      return ends(level(out), 0.2);
    },
  },
  flags: {
    takes: 1,
    make(dice) {
      const out = silence(1.5);
      for (let n = 0; n < 6; n++) {
        const at = n * 0.19 + dice() * 0.05;
        gust(out, at, band(hiss(dice, between(dice, 0.1, 0.16)), 500, 2200), between(dice, 0.5, 1), 2);
        click(out, at + 0.07, low(hiss(dice, 0.05), 2600), between(dice, 0.2, 0.5), 0.004);
      }
      return ends(level(out));
    },
  },
  nightAir: {
    takes: 1,
    make: dice => {
      const take = STREET_MAKERS.crickets.make(dice, 0).slice(0, 7 * RATE);
      return take.map((x, i) => x * Math.min(1, i / RATE, (7 - i / RATE) / 2));
    },
  },
  knock: {
    takes: 1,
    make(dice) {
      const out = silence(0.8);
      for (const at of [0, 0.19]) {
        strike(
          out,
          at,
          [
            [310, 0.8, 0.03],
            [560, 0.5, 0.022],
            [1080, 0.25, 0.012],
          ],
          1,
        );
        click(out, at, low(hiss(dice, 0.05), 2200), 0.5, 0.003);
      }
      return ends(level(out));
    },
  },
  boardTurns: {
    takes: 1,
    make(dice) {
      const out = silence(1.3);
      for (let n = 0; n < 16; n++)
        strike(
          out,
          0.02 + n * 0.045 + dice() * 0.008,
          [
            [560 + 160 * Math.sin(n / 5), 0.5, 0.016],
            [1240, 0.2, 0.008],
          ],
          0.2 + 0.3 * Math.sin((Math.PI * n) / 16),
        );
      click(out, 0.85, low(hiss(dice, 0.05), 2400), 0.7, 0.005);
      thud(out, 0.85, 230, 0.4, 0.02);
      return ends(level(out));
    },
  },
  door: {
    takes: 2,
    make(dice, k) {
      const out = silence(3.2),
        noise = band(hiss(dice, 0.1), 500, 2600);
      click(out, 0, noise, 0.8, 0.006);
      thud(out, 0, 210, 0.35, 0.018);
      click(out, 0.08, noise, 0.4, 0.004);
      lay(out, 0.2, STREET_MAKERS.doorbell.make(dice, k), 0.7);
      return ends(level(out), 0.2);
    },
  },
  cup: {
    takes: 3,
    make(dice) {
      const out = silence(0.7),
        tone = between(dice, 1700, 1950);
      thud(out, 0.004, 260, 0.3, 0.02);
      strike(
        out,
        0.004,
        [
          [tone, 0.7, 0.08],
          [tone * 1.52, 0.5, 0.06],
          [tone * 2.44, 0.25, 0.035],
        ],
        1,
      );
      strike(
        out,
        0.055,
        [
          [tone * 1.03, 0.7, 0.06],
          [tone * 1.55, 0.4, 0.04],
        ],
        0.35,
      );
      return ends(level(low(out, 5200)));
    },
  },
  schoolBell: borrowed('schoolbell'),
  bird: borrowed('birds', 6),
  typing: borrowed('keys'),
  sip: {
    takes: 1,
    make(dice) {
      const out = silence(0.8);
      gust(out, 0, band(hiss(dice, 0.34), 1500, 4200), 0.5, 0.8);
      for (const [at, hertz] of [
        [0.46, 330],
        [0.55, 270],
      ]) {
        let turn = 0;
        add(out, at, 0.07, (t, done) => {
          turn += (TURN * hertz * (1 + 0.7 * done)) / RATE;
          return 0.6 * Math.sin(Math.PI * done) ** 2 * Math.sin(turn);
        });
      }
      return ends(level(out));
    },
  },
  charts: {
    takes: 1,
    make(dice) {
      const out = silence(2.6);
      for (const [at, hertz, loud] of [
        [0, 92, 1],
        [0.42, 84, 1],
        [0.84, 77, 1],
        [1.5, 420, 0.28],
      ]) {
        thud(out, at, hertz, loud, at < 1 ? 0.1 : 0.02);
        click(out, at, low(hiss(dice, 0.08), at < 1 ? 1300 : 3000), loud, 0.01);
      }
      return ends(level(out));
    },
  }, // three big ones, and a very small one
  longLook: {
    takes: 1,
    make() {
      const out = silence(3.6);
      felt(out, 0, 'A3', 1);
      felt(out, 0.9, 'E4', 0.7);
      return ends(level(out), 0.4);
    },
  },
  counts: {
    takes: 1,
    make(dice) {
      const out = silence(2.6);
      for (const [from, hertz, many] of [
        [0, 1500, 9],
        [0.75, 1500, 9],
        [1.5, 1050, 6],
      ]) {
        for (let n = 0; n < many; n++)
          strike(
            out,
            from + n * 0.045,
            [
              [hertz * between(dice, 0.985, 1.015), 1, 0.016],
              [hertz * 2.42, 0.3, 0.01],
            ],
            0.5,
          );
        felt(out, from + many * 0.045, from < 1.5 ? 'G4' : 'E4', 0.7);
      }
      return ends(level(out), 0.2);
    },
  },
  lineFalls: {
    takes: 1,
    make(dice) {
      const out = silence(2.6);
      ['C5', 'A4', 'G4', 'E4', 'D4', 'A3'].forEach((note, i) => felt(out, i * 0.13, note, 0.7));
      thud(out, 0.78, 120, 0.5, 0.04);
      click(out, 0.78, low(hiss(dice, 0.08), 1800), 0.4, 0.008);
      return ends(level(out), 0.3);
    },
  },
  overTheRoofs: {
    takes: 1,
    make(dice) {
      const seconds = 7,
        out = band(hiss(dice, seconds), 260, 900);
      return level(out.map((x, i) => x * Math.sin((Math.PI * i) / out.length) ** 1.4));
    },
  },
  stampDoor: {
    takes: 1,
    make(dice) {
      // as wide as three people; it is down at .4 s
      const out = silence(2.6),
        down = 0.4;
      gust(out, 0.04, band(hiss(dice, 0.36), 160, 800), 0.9, 3);
      thud(out, down, 58, 1, 0.2);
      thud(out, down, 122, 0.9, 0.08);
      strike(
        out,
        down,
        [
          [410, 0.5, 0.05],
          [720, 0.35, 0.03],
          [1190, 0.2, 0.02],
        ],
        0.8,
      );
      click(out, down, low(hiss(dice, 0.3), 900), 1.5, 0.025);
      gust(out, down + 0.05, band(hiss(dice, 0.8), 600, 2000), 0.14, 1);
      return ends(level(out), 0.2);
    },
  },
  bookDown: {
    takes: 3,
    make(dice) {
      const out = silence(0.6);
      thud(out, 0, between(dice, 125, 175), 0.9, 0.04);
      click(out, 0, low(hiss(dice, 0.08), 1500), 1, 0.008);
      click(out, 0.03, band(hiss(dice, 0.08), 900, 3000), 0.3, 0.006);
      return ends(level(out));
    },
  },
  letterFalls: {
    takes: 1,
    make(dice) {
      const out = silence(1);
      strike(
        out,
        0.02,
        [
          [1480, 0.4, 0.03],
          [2230, 0.25, 0.02],
        ],
        0.6,
      );
      click(out, 0.02, band(hiss(dice, 0.06), 800, 3000), 0.6, 0.004);
      gust(out, 0.12, band(hiss(dice, 0.36), 700, 2400), 0.5, 2);
      click(out, 0.51, low(hiss(dice, 0.1), 2600), 1, 0.009);
      thud(out, 0.51, 210, 0.3, 0.02);
      return ends(level(out));
    },
  }, // through the slot, and down
  pages: leaves(2.5, 2.4),
  pagesFly: leaves(6, 3),
  gasps: {
    takes: 1,
    make(dice) {
      const out = silence(1.1);
      for (let n = 0; n < 7; n++) {
        const from = between(dice, 900, 1700);
        gust(out, n * 0.035 + dice() * 0.05, band(hiss(dice, between(dice, 0.26, 0.42)), from, from * 2.4), between(dice, 0.5, 1), 1.4);
      }
      return ends(level(out));
    },
  }, // seven people breathe in
  stamp: {
    takes: 2,
    make(dice) {
      const out = silence(0.6),
        noise = low(hiss(dice, 0.12), 1700);
      strike(
        out,
        0,
        [
          [620, 0.3, 0.02],
          [980, 0.2, 0.012],
        ],
        0.5,
      );
      thud(out, 0.06, 118, 1, 0.045);
      click(out, 0.06, noise, 1.1, 0.012);
      click(out, 0.24, band(hiss(dice, 0.1), 900, 3000), 0.22, 0.01);
      return ends(level(out));
    },
  },
  flood: {
    takes: 1,
    make(dice) {
      const all = 5.2,
        out = gathering(dice, 8, all).map(x => x * 0.55);
      lay(out, 0.1, STREET_MAKERS.children.make(dice, 0), 0.55);
      for (let n = 0; n < 5; n++)
        feet(out, dice, n * 0.33 + dice() * 0.3, 14, between(dice, 0.17, 0.23), done => 0.1 + 0.24 * Math.sin(Math.PI * (done + 0.03)));
      return ends(level(out), 0.5);
    },
  },
  chalk: {
    takes: 3,
    make(dice) {
      const out = silence(1.1),
        scrape = band(hiss(dice, 0.3), 1700, 4200);
      let at = 0.01;
      for (let n = 0; n < 4; n++) {
        strike(
          out,
          at,
          [
            [1500 * between(dice, 0.95, 1.05), 0.7, 0.01],
            [2600, 0.3, 0.006],
            [380, 0.5, 0.014],
          ],
          between(dice, 0.6, 1),
        );
        const from = at + 0.012,
          long = between(dice, 0.09, 0.19);
        add(out, from, long, (t, done) => 0.5 * Math.sin(Math.PI * done) * scrape[(t * RATE) | 0]);
        at += long + between(dice, 0.05, 0.1);
      }
      return ends(level(out));
    },
  },
  pencil: {
    takes: 3,
    make(dice) {
      const seconds = 1.1,
        out = band(hiss(dice, seconds), 2000, 5000),
        strokes = Array.from({ length: 10 }, (_, n) => [((n + dice() * 0.7) / 10) * seconds, between(dice, 0.018, 0.04), between(dice, 0.3, 1)]);
      return ends(level(out.map((x, i) => x * strokes.reduce((sum, [at, wide, loud]) => sum + loud * Math.exp(-(((i / RATE - at) / wide) ** 2)), 0))));
    },
  },
  camera: {
    takes: 1,
    make(dice) {
      const out = silence(0.3),
        noise = band(hiss(dice, 0.1), 1200, 5000);
      click(out, 0.002, noise, 1, 0.004);
      thud(out, 0.002, 330, 0.3, 0.01);
      click(out, 0.075, noise, 0.7, 0.007);
      return ends(level(out));
    },
  },
  clockTurns: {
    takes: 1,
    make(dice) {
      const out = silence(3.4);
      click(out, 0.002, low(hiss(dice, 0.1), 3500), 0.9, 0.006);
      strike(
        out,
        0.002,
        [
          [760, 0.6, 0.02],
          [1210, 0.4, 0.014],
        ],
        1,
      );
      strike(
        out,
        0.25,
        [
          [294, 0.5, 0.9],
          [588, 0.6, 0.7],
          [591, 0.3, 0.7],
          [882, 0.2, 0.4],
          [1190, 0.1, 0.25],
        ],
        0.55,
        0.004,
      );
      return ends(level(out), 0.3);
    },
  },
  comesOff: {
    takes: 1,
    make(dice) {
      const out = silence(0.5);
      gust(out, 0, band(hiss(dice, 0.16), 1300, 4200), 0.9, 1.5);
      click(out, 0.15, low(hiss(dice, 0.06), 2500), 0.8, 0.004);
      return ends(level(out));
    },
  },
  wipe: {
    takes: 2,
    make(dice) {
      const out = silence(1.5);
      for (const [at, seconds] of [
        [0, 0.42],
        [0.46, 0.38],
        [0.9, 0.5],
      ])
        gust(out, at, band(hiss(dice, seconds), 450, 2100), between(dice, 0.7, 1), 1.6);
      return ends(level(out));
    },
  },
  hat: {
    takes: 1,
    make(dice) {
      const out = silence(0.7);
      gust(out, 0, band(hiss(dice, 0.4), 350, 1700), 1, 1.6);
      gust(out, 0.36, band(hiss(dice, 0.22), 250, 1100), 0.7, 1.6);
      return ends(level(out));
    },
  },
};
/* `many` people talk at once, none to be made out: a few voices, again and again from another place. */
const MURMURS = 7,
  murmurs = [];
function murmur(dice, n) {
  return (murmurs[n] ??= babble(
    SPEAKERS[['hurry-1', 'hurry-2', 'hurry-3', 'crew-1', 'crew-2', 'crew-3', 'ache'][n]],
    Array.from({ length: 14 }, () => String.fromCodePoint((0x4e00 + dice() * 5000) | 0)).join(''),
    ['firm', 'glad', 'surprised'][n % 3],
    Infinity,
    dice,
  ));
}
function gathering(dice, many, seconds, from = () => dice() * (seconds - 1.5)) {
  const out = silence(seconds);
  for (let n = 0; n < many; n++) lay(out, from(n), murmur(dice, n % MURMURS), between(dice, 0.35, 1));
  return level(low(low(out, 1700), 2600).map((x, i) => x * Math.min(1, i / RATE / 0.5, (seconds - i / RATE) / 1.2)));
}

/*
 * The babble. A letter is one syllable; the same letter always sounds the same, but it is no word: its number, not its
 * reading, picks the sound.
 */
const SPOKEN = /[\p{L}\p{N}]/u,
  PAUSES = { '，': 0.16, '、': 0.11, '。': 0.26, '？': 0.26, '！': 0.22, '：': 0.18, '…': 0.19, '—': 0.13, '-': 0.1, ',': 0.06, '.': 0.08 },
  DRAWN = 1.8,
  TELEPHONE = [420, 2900]; // seconds of a pause at a pace of .15; how much longer the letter before …… is
const VOWELS = [
  [820, 1350, 2800],
  [500, 1250, 2700],
  [310, 2400, 3100],
  [480, 880, 2700],
  [350, 820, 2600],
  [550, 1950, 2750],
]; // a, e, i, o, u, eh
const GLIDES = [
  [0, 0],
  [0, 2],
  [0, 3],
  [1, 1],
  [5, 2],
  [2, 0],
  [2, 2],
  [3, 4],
  [4, 0],
  [4, 5],
  [2, 5],
  [1, 3],
]; // from one vowel to another
const ONSETS = [
  { hum: 0.4, near: [270, 1000, 2200] },
  { hum: 0.4, near: [280, 1500, 2600] },
  { hum: 0.03, near: [320, 800, 2300], burst: 0.5 },
  { hum: 0.03, near: [320, 1750, 2700], burst: 0.6 },
  { hum: 0.45, near: [350, 1250, 2800] },
  { hum: 0.5, near: [320, 650, 2400] },
  { hum: 0.5, near: [290, 2200, 2950] },
]; // m, n, b, d, l, w, y
const TONES = [
  [1.6, 1.6],
  [-1, 2.4],
  [-1.4, -2.2],
  [2.8, -1.6],
]; // semitones where a letter begins and ends
const CLOSES = { '？': [1, 6], '！': [3, -1], '。': [-0.5, -2.5], '…': [-0.5, -1.5] };
/*
 * When each letter of `line` is spoken, in seconds from the call, and how long the line lasts; `within` seconds, faster
 * if it has to be.
 */
function spell(voice, line, mood, within = Infinity, hurry = 1) {
  const pace = voice.pace * MOODS[mood].pace * hurry,
    all = [...line];
  let at = 0.02;
  const letters = all.map((letter, i) => {
    const isSpoken = SPOKEN.test(letter),
      lasts = isSpoken ? pace * (all[i + 1] === '…' ? DRAWN : 1) : ((PAUSES[letter] ?? 0) * pace) / 0.15,
      from = at;
    at += lasts;
    return { letter, at: from, lasts, isSpoken };
  });
  const seconds = at + 0.08;
  return seconds > within ? spell(voice, line, mood, Infinity, (hurry * within) / seconds) : { letters, seconds };
}
function babble(voice, line, mood, within, dice) {
  const { pitch, mouth, range, breath, isOnTelephone } = voice,
    feels = MOODS[mood],
    { letters, seconds } = spell(voice, line, mood, within),
    out = silence(seconds),
    STEP = 32; // the mouth moves every STEP samples
  const said = letters.filter(({ isSpoken }) => isSpoken),
    phrases = [];
  letters.forEach((l, i) => {
    if (!l.isSpoken) return;
    if (!i || !letters[i - 1].isSpoken) phrases.push([]);
    phrases.at(-1).push(l);
    l.close = letters[i + 1] && !letters[i + 1].isSpoken ? CLOSES[letters[i + 1].letter] : i === letters.length - 1 ? CLOSES['。'] : undefined;
  });
  for (const phrase of phrases)
    phrase.forEach((l, i) => {
      const n = Math.imul(l.letter.codePointAt(0), 0x9e3779b1) >>> 0,
        bends = l.close ?? TONES[n % 4];
      Object.assign(l, {
        vowels: GLIDES[(n >>> 4) % GLIDES.length].map(v => VOWELS[v]),
        onset: ONSETS[(n >>> 12) % ONSETS.length],
        bends: bends.map(x => feels.shift + (feels.slope * i) / Math.max(1, phrase.length - 1) + x * range * feels.range),
      });
    });
  const CONSONANT = 0.27,
    CLOSING = 0.86,
    air = breath * feels.breath,
    now = { loud: 0, semitones: feels.shift, burst: 0, formants: [500, 1400, 2700] },
    rows = [0, 1, 2, 3].map(() => ({ a: 1, b: 0, c: 0, y1: 0, y2: 0 }));
  let turn = 0,
    tilted = 0,
    k = 0,
    before = 0,
    loudAt = 0;
  for (let i = 0; i < out.length; i++) {
    if (i % STEP === 0) {
      const t = i / RATE;
      while (k < said.length - 1 && t >= said[k + 1].at) k++;
      const l = said[k],
        p = l ? (t - l.at) / l.lasts : 2,
        isIn = p >= 0 && p < 1,
        v = Math.max(0, (p - CONSONANT) / (1 - CONSONANT)); // where in the letter, where in its vowel
      const to = !isIn
        ? { loud: 0, burst: 0, formants: now.formants, semitones: now.semitones }
        : {
            loud: p < CONSONANT ? l.onset.hum : p < CLOSING ? 1 : 0.3,
            burst: p > CONSONANT * 0.6 && p < CONSONANT ? (l.onset.burst ?? 0) : 0,
            formants: p < CONSONANT ? l.onset.near : l.vowels[0].map((f, n) => f + (l.vowels[1][n] - f) * v),
            semitones: l.bends[0] + (l.bends[1] - l.bends[0]) * p,
          };
      const near = (x, target, ms) => x + (target - x) * (1 - Math.exp(((-STEP / RATE) * 1000) / ms));
      now.loud = near(now.loud, to.loud, 8);
      now.burst = near(now.burst, to.burst, 2.5);
      now.semitones = near(now.semitones, to.semitones, 14);
      now.formants = now.formants.map((f, n) => near(f, to.formants[n], 13));
      [...now.formants, 3700].forEach((f, n) => {
        const wide = [80, 110, 170, 260][n],
          c = -Math.exp((-TURN * wide) / RATE),
          b = 2 * Math.exp((-Math.PI * wide) / RATE) * Math.cos((TURN * f * mouth) / RATE);
        Object.assign(rows[n], { a: 1 - b - c, b, c });
      });
    }
    const step = (pitch * 2 ** ((now.semitones + feels.tremble * Math.sin((TURN * TREMBLES * i) / RATE)) / 12)) / RATE;
    turn += step;
    if (turn >= 1) turn -= 1;
    let saw = 2 * turn - 1;
    if (turn < step) {
      const x = turn / step;
      saw -= x + x - x * x - 1;
    } else if (turn > 1 - step) {
      const x = (turn - 1) / step;
      saw -= x * x + x + x + 1;
    } // its corner is rounded, or it would whistle
    const noise = dice() * 2 - 1;
    loudAt += (now.loud - loudAt) * 0.01;
    tilted += (saw - tilted) * 0.22;
    let x = loudAt * (tilted + noise * air * 0.5) + now.burst * noise * 0.35;
    for (const r of rows) {
      const y = r.a * x + r.b * r.y1 + r.c * r.y2;
      r.y2 = r.y1;
      r.y1 = y;
      x = y;
    }
    out[i] = x - 0.9 * before;
    before = x;
  }
  const heard = isOnTelephone ? band(band(out, ...TELEPHONE), ...TELEPHONE) : high(out, 90),
    spoken = said.reduce((sum, l) => sum + l.lasts, 0),
    mean = Math.sqrt(heard.reduce((sum, x) => sum + x * x, 0) / (spoken * RATE)),
    VOICED = 0.22;
  return ends(
    heard.map(x => Math.tanh((x / mean) * VOICED * feels.loud * 1.1) / 1.1),
    0.05,
  ); // every voice is as loud as the next, whoever it is
}

/* ---------- The player. ---------- */
const VOICE = { level: 0.62, far: 0.06 },
  UNDER_A_VOICE = 0.32,
  NOTE = { level: 0.19, far: 0.4 },
  TICK = { hard: 0.3, soft: 0.3, far: 0.12 },
  PRESSED = 132,
  CALM = 52; // the metronome is hard and near from PRESSED on, wood in a room at CALM
const DUCKS_SECONDS = 0.04,
  RETURNS_SECONDS = 0.3,
  HUSH_SECONDS = 0.025,
  STREET_SECONDS = 0.8,
  GLIDE_SECONDS = 1,
  ECHO_SECONDS = 1.1,
  HALL = { seconds: 2.4, fades: 0.55 },
  HUSHED_SECONDS = 2,
  COMES_BACK_SECONDS = 1.2,
  ROOM_SECONDS = 0.25,
  MUSIC_SECONDS = 0.35,
  BAR = 4,
  WIDEST = 0.7,
  BEATS_KEPT = 8,
  AHEAD_SECONDS = 0.6,
  LAY_MS = 100;
function makeScore(ctx, out, dice = Math.random) {
  const gainTo = (to, value) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const echo = ctx.createConvolver(),
    rate = ctx.sampleRate,
    answerOf = (seconds, fades) => {
      const room = ctx.createBuffer(2, seconds * rate, rate);
      for (const side of [0, 1]) {
        let y = 0;
        room.copyToChannel(
          Float32Array.from({ length: room.length }, (_, i) => {
            const t = i / rate;
            y += (dice() * 2 - 1 - y) * 0.32;
            return y * Math.min(1, t / 0.012) * Math.exp(-t / fades);
          }),
          side,
        );
      }
      return room;
    };
  echo.buffer = answerOf(ECHO_SECONDS, 0.22);
  echo.connect(out);
  const near = gainTo(echo, 1),
    front = gainTo(out, 1),
    frontEcho = gainTo(near, 1),
    under = gainTo(out, 1),
    underEcho = gainTo(near, 1), // the voice in front, everything else under it
    outside = gainTo(under, 1),
    wall = ctx.createBiquadFilter(),
    street = gainTo(wall, 1),
    song = { gain: gainTo(under, 0), sent: gainTo(underEcho, 0), name: undefined, full: 0, beat: 0, next: 0, isHushed: false },
    hums = {};
  wall.type = 'lowpass';
  wall.frequency.value = OPEN;
  wall.connect(outside);
  let hall = null, // the long echo is made where a room first has one
    roomNow = 'street',
    streetNow = 1;
  const takes = {},
    heardOf = {},
    sounding = new Set(),
    pulse = { from: 0, to: 0, since: 0, isHeard: false, next: 0, beat: 0 };
  let beats = [],
    tunes = [],
    isResting = false,
    voiceFrom = 0;
  const isRunning = () => ctx.state === 'running'; // while the page is silenced its context rests and the stage goes on: what is cued then is not kept for later
  const tempoAt = time => pulse.from + (pulse.to - pulse.from) * Math.min(1, (time - pulse.since) / GLIDE_SECONDS);
  const buffer = samples => {
    const b = ctx.createBuffer(1, samples.length, RATE);
    b.copyToChannel(samples, 0);
    return b;
  };
  const allOf = thing => (takes[thing] ??= Array.from({ length: MAKERS[thing].takes }, (_, k) => buffer(MAKERS[thing].make(dice, k))));
  const noteOf = note =>
    (takes[note] ??= (() => {
      const all = silence(3.4);
      felt(all, 0, note);
      return buffer(ends(all, 0.4));
    })());
  const takeOf = thing => {
    const all = allOf(thing);
    heardOf[thing] = ((heardOf[thing] ?? -1) + 1) % all.length;
    return all[heardOf[thing]];
  };
  function play(take, { thing, level: loud, far = 0, side = 0, crosses = false }, at, to = under, sent = underEcho) {
    const s = ctx.createBufferSource(),
      pan = ctx.createStereoPanner(),
      own = gainTo(pan, loud * (1 - far * 0.5)),
      send = gainTo(sent, loud * far * 0.6),
      one = { thing, own, send, s };
    pan.connect(to);
    s.buffer = take;
    s.connect(own);
    s.connect(send);
    if (crosses) {
      const way = dice() < 0.5 ? -WIDEST : WIDEST;
      pan.pan.setValueAtTime(-way, at);
      pan.pan.linearRampToValueAtTime(way, at + take.duration);
    } else pan.pan.value = side;
    s.start(at);
    sounding.add(one);
    s.onended = () => {
      sounding.delete(one);
      for (const node of [own, send, pan]) node.disconnect();
    };
    return one;
  }
  function cut(one, at = ctx.currentTime) {
    for (const { gain } of [one.own, one.send]) gain.setTargetAtTime(0, at, HUSH_SECONDS);
    one.s.stop(at + HUSH_SECONDS * 8);
  }
  function stepBack(to, at, seconds) {
    for (const { gain } of [under, underEcho]) gain.setTargetAtTime(to, at, seconds);
  }
  /* Beats laid out ahead are taken back, so that a change is heard on the very next one. */
  function replan() {
    const now = ctx.currentTime,
      past = beats.filter(({ at }) => at <= now),
      last = past.at(-1);
    for (const { sounds } of beats.slice(past.length)) for (const one of sounds) cut(one);
    pulse.beat = last ? last.beat + 1 : (beats[0]?.beat ?? pulse.beat);
    pulse.next = last ? Math.max(now, last.at + 60 / tempoAt(now)) : now;
    beats = past;
  }
  function layBeat(at) {
    const bpm = tempoAt(at),
      sounds = [],
      isTick = pulse.beat % 2 === 0,
      hard = Math.max(0, Math.min(1, (bpm - CALM) / (PRESSED - CALM)));
    if (pulse.isHeard && !isResting)
      for (const [thing, loud] of [
        [isTick ? 'tickHard' : 'tockHard', TICK.hard * hard],
        [isTick ? 'tickSoft' : 'tockSoft', TICK.soft * (1 - hard)],
      ])
        if (loud) sounds.push(play(takeOf(thing), { level: loud, far: TICK.far + 0.3 * (1 - hard) }, at));
    for (const { from, notes, late } of tunes)
      for (const [note, beat, loud] of notes) {
        const due = from + beat + late - pulse.beat;
        if (due >= 0 && due < 1) sounds.push(play(noteOf(note), { level: NOTE.level * loud, far: NOTE.far }, at + (due * 60) / bpm));
      }
    tunes = tunes.filter(({ from, notes }) => notes.some(([, beat]) => from + beat + 1 > pulse.beat - BEATS_KEPT));
    beats.push({ at, beat: pulse.beat, sounds });
    if (beats.length > BEATS_KEPT) beats.shift();
  }
  function setStreet(value, seconds) {
    street.gain.cancelScheduledValues(ctx.currentTime);
    street.gain.setTargetAtTime(value, ctx.currentTime, seconds);
  }
  const musicalNote = (name, note) => (takes[`${name} ${note}`] ??= buffer(ends(level(VOICES[MUSIC[name].voice](note)), 0.3)));
  /* The shop's own music. */
  function goSong(seconds) {
    const now = ctx.currentTime;
    if (!isRunning() || !song.full || song.isHushed || isResting) return;
    const { pace, beats, level: loud, far, voices } = MUSIC[song.name],
      many = beats[song.full - 1];
    song.beat %= many;
    if (song.next < now) song.next = now;
    for (; song.next < now + seconds; song.next += 60 / pace, song.beat = (song.beat + 1) % many)
      for (const [note, beat, strength] of voices.slice(0, song.full).flat())
        if (Math.floor(beat) === song.beat) play(musicalNote(song.name, note), { thing: 'song', level: loud * strength, far }, song.next + ((beat - song.beat) * 60) / pace, song.gain, song.sent);
  }
  function enter(name) {
    if (name === roomNow) return;
    roomNow = name;
    const { street: left, dulled, near: soon, hall: late, hum } = ROOMS[name],
      steer = (param, value, seconds = ROOM_SECONDS) => param.setTargetAtTime(value, ctx.currentTime, seconds);
    steer(outside.gain, left);
    steer(wall.frequency, dulled);
    steer(near.gain, soon);
    if (late && !hall) {
      const long = ctx.createConvolver();
      long.buffer = answerOf(HALL.seconds, HALL.fades);
      long.connect(out);
      hall = gainTo(long, 0);
      frontEcho.connect(hall);
      underEcho.connect(hall);
    }
    if (hall) steer(hall.gain, late);
    if (hum && !hums[hum[0]]) {
      const s = ctx.createBufferSource();
      s.buffer = buffer(level(HUMS[hum[0]](dice)));
      s.loop = true;
      s.connect((hums[hum[0]] = gainTo(under, 0)));
      s.start();
    }
    for (const [one, { gain }] of Object.entries(hums)) steer(gain, one === hum?.[0] ? hum[1] : 0);
  }
  /* Lays out the beats that are due within `seconds`. */
  function go(seconds) {
    goSong(seconds);
    const now = ctx.currentTime;
    if (!isRunning() || !((pulse.isHeard && !isResting) || tunes.length)) return;
    if (pulse.next < now) pulse.next = now;
    for (; pulse.next < now + seconds; pulse.next += 60 / tempoAt(pulse.next), pulse.beat++) layBeat(pulse.next);
  }
  function fallSilent() {
    tunes = [];
    replan();
    beats = [];
    for (const one of sounding) cut(one);
    for (const { gain } of [under, underEcho]) gain.cancelScheduledValues(ctx.currentTime);
    stepBack(1, ctx.currentTime, HUSH_SECONDS);
    voiceFrom = 0;
  }
  function wake() {
    if (isResting) {
      isResting = false;
      pulse.next = ctx.currentTime;
    }
  }
  function playPart({ thing, note, after: later = 0, cuts, tune, street: left, beatIn, before, isHush, isEnd, goesOn, ...how }) {
    const now = ctx.currentTime,
      at = now + later;
    if (isHush) {
      pulse.isHeard = false;
      fallSilent();
      setStreet(0, HUSH_SECONDS);
      if (song.name) street.gain.setTargetAtTime(streetNow, now + HUSHED_SECONDS, COMES_BACK_SECONDS); // no metronome brings it back here
      song.isHushed = true;
    }
    if (isEnd) {
      pulse.isHeard = false; // a tick that is laid out already still comes, and a tune plays to its end
      song.full = 0;
      enter('street');
    }
    if (left !== undefined) {
      streetNow = left;
      setStreet(left, STREET_SECONDS);
    }
    if (beatIn !== undefined) {
      replan();
      pulse.next = now + beatIn;
    }
    if (cuts) for (const one of sounding) if (one.thing === cuts) cut(one, at);
    if (tune && !song.name) {
      if (pulse.isHeard) {
        if (beatIn === undefined && pulse.next <= now) replan();
      } else {
        Object.assign(pulse, { from: TUNES[tune].pace, to: TUNES[tune].pace, next: now });
        beats = [];
      }
      tunes.push({ ...TUNES[tune], from: pulse.beat });
    }
    if (!isRunning()) return;
    if (before) voiceFrom = now + before;
    if (note) play(noteOf(note), { thing: 'note', ...how }, at);
    if (thing && !(goesOn && [...sounding].some(one => one.thing === thing))) play(takeOf(thing), { thing, ...how }, at);
  }
  /* Where the act is and what lies under it, from the beat on that begins now. */
  function scene({ music, full = 0, room = 'street', isAsked = false }) {
    wake();
    if (music !== song.name) Object.assign(song, { name: music, beat: 0 });
    if (full && (!song.full || song.isHushed)) Object.assign(song, { beat: (Math.ceil(song.beat / BAR) * BAR) % MUSIC[music].beats[full - 1], next: ctx.currentTime }); // it comes back with a bar
    Object.assign(song, { full, isHushed: false });
    for (const { gain } of [song.gain, song.sent]) {
      gain.cancelScheduledValues(ctx.currentTime);
      gain.setTargetAtTime(!full ? 0 : isAsked ? WHILE_ASKED : 1, ctx.currentTime, MUSIC_SECONDS);
    }
    enter(room);
  }
  setInterval(() => go(AHEAD_SECONDS), LAY_MS);
  return {
    /* Where the street's own sound goes in: it steps back under a voice, and is still when the act is. */
    street,
    scene,
    /* Makes every take ahead of its cue, first those of `music`; `pause` lets the picture move between two of them. */
    async prepare(pause, music) {
      for (const note of new Set((MUSIC[music]?.voices ?? []).flatMap(notes => notes.map(([name]) => name)))) {
        musicalNote(music, note);
        await pause();
      }
      for (let n = 0; n < MURMURS; n++) {
        murmur(dice, n);
        await pause();
      }
      for (const thing of Object.keys(MAKERS)) {
        allOf(thing);
        await pause();
      }
      for (const note of new Set([
        ...Object.values(TUNES).flatMap(({ notes }) => notes.map(([name]) => name)),
        ...Object.values(CUES).flatMap(parts => parts.flatMap(({ note }) => note ?? [])),
      ])) {
        noteOf(note);
        await pause();
      }
    },
    /* Faster, it gets there in GLIDE_SECONDS; slower, or out of silence, it is there at once. */
    tempo(bpm) {
      const now = ctx.currentTime,
        wasHeard = pulse.isHeard && !isResting;
      wake();
      if (!bpm) {
        pulse.isHeard = false;
        replan();
        return;
      }
      const from = wasHeard ? Math.min(bpm, tempoAt(now)) : bpm;
      Object.assign(pulse, { from, to: bpm, since: now, isHeard: true });
      replan();
      if (!wasHeard) setStreet(1, STREET_SECONDS);
    },
    cue(name) {
      wake();
      for (const part of CUES[name] ?? []) playPart(part);
    },
    /* One bubble. Who spoke before falls silent; a bubble of …… alone is silence. */
    say(voice, words, { seconds, mood }) {
      wake();
      if (!isRunning() || !SPOKEN.test(words)) return;
      const now = ctx.currentTime,
        at = Math.max(now, voiceFrom),
        take = buffer(babble(voice, words, mood, now + seconds - at, dice));
      for (const one of sounding) if (one.thing === 'voice') cut(one);
      play(take, { thing: 'voice', ...VOICE }, at, front, frontEcho);
      for (const { gain } of [under, underEcho]) gain.cancelScheduledValues(now);
      stepBack(UNDER_A_VOICE, at, DUCKS_SECONDS);
      stepBack(1, at + take.duration, RETURNS_SECONDS);
    },
    /*
     * The visitor goes on: all that sounds is gone within .1 s. The metronome comes back with the next call, at its
     * tempo.
     */
    hush() {
      fallSilent();
      isResting = true;
      enter('street');
      if (!song.name) return;
      song.beat = 0;
      streetNow = 1;
      setStreet(1, STREET_SECONDS);
    },
    go,
  };
}

export { CUES, LENT_VOICE, MOODS, SPEAKERS, makeScore, spell };
