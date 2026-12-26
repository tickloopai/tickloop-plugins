/*
 * What lies under an act of a shop that has a `music` of its own, and what the place it plays in does to every sound.
 * A shop without one keeps the metronome and the tune of score.mjs.
 */
/*
 * A music goes round for ever at `pace` beats a minute, `beats` long when it is 1, 2 and 3 full. An act says how full it is (`music`, from a beat
 * on): 0 is silence, and each of the three voices comes in from its own number on. A note: name, beat, loudness.
 */
const chord = (from, names, loud) => names.flatMap(name => (name ? [[name, from, loud]] : []));
const broken = (from, names, loud) => names.map((name, i) => [name, from + 1 + i, loud]);
const MUSIC = {
  /* One man in an empty flat: a nylon string, single notes with room between them. The flat fills up, and so does it. */
  'empty-room': {
    pace: 69,
    beats: [32, 32, 32],
    voice: 'string',
    level: 0.29,
    far: 0.35,
    voices: [
      [
        ['E4', 0, 0.9], ['G4', 2, 0.75],
        ['A4', 4, 0.85], ['E4', 6.5, 0.6],
        ['F4', 8, 0.8], ['A4', 10, 0.7], ['C5', 11, 0.85],
        ['D5', 12, 0.95], ['B4', 14, 0.6],
        ['E5', 16, 0.95], ['D5', 17.5, 0.65], ['C5', 18, 0.8],
        ['B4', 20, 0.8], ['G4', 22, 0.65],
        ['A4', 24, 0.8], ['F4', 25.5, 0.6], ['D4', 26, 0.7],
        ['C4', 28, 0.9],
      ],
      [
        ['C3', 0, 0.75], ['A2', 4, 0.75], ['F2', 8, 0.75], ['G2', 12, 0.75], ['C3', 16, 0.75], ['E3', 20, 0.7], ['F2', 24, 0.75], ['G2', 26, 0.65], ['C3', 28, 0.8],
        ['E3', 2, 0.45], ['E3', 6, 0.45], ['C3', 10, 0.45], ['D3', 14, 0.5], ['B3', 14.5, 0.4], ['G3', 18, 0.45], ['G3', 22, 0.45], ['E3', 30, 0.45], ['G3', 30.5, 0.4],
      ],
      [
        ...broken(0, ['G3', 'C4', 'E4'], 0.45), ...broken(4, ['E3', 'A3', 'C4'], 0.45), ...broken(8, ['F3', 'A3', 'C4'], 0.45), ...broken(12, ['G3', 'B3', 'D4'], 0.5),
        ...broken(16, ['G3', 'C4', 'E4'], 0.5), ...broken(20, ['G3', 'B3', 'E4'], 0.45), ...broken(24, ['A3', 'C4', 'F4'], 0.45), ...broken(28, ['E3', 'G3', 'C4'], 0.5),
      ],
    ],
  },
  /* A sentence that breaks off: the wooden bars play its first half and wait. Only where it is full does the other half come. */
  'half-a-line': {
    pace: 92,
    beats: [16, 16, 32],
    voice: 'bar',
    level: 0.25,
    far: 0.25,
    voices: [
      [
        ['D4', 0, 0.8], ['G4', 1, 0.9], ['A4', 1.5, 0.7], ['B4', 2, 0.95],
        ['A4', 4, 0.8], ['G4', 5, 0.7], ['E4', 5.5, 0.6], ['G4', 6, 0.85],
        ['E4', 8, 0.75], ['G4', 9, 0.85], ['A4', 9.5, 0.7], ['B4', 10, 0.9], ['D5', 12, 1],
      ],
      [
        ...[['G3', 'D3'], ['E3', 'B2'], ['C3', 'G3'], ['D3', 'A3'], ['G3', 'D3'], ['E3', 'B2'], ['C3', 'G3'], ['D3', 'G3']].flatMap(([one, other], bar) => [[one, bar * 4, 0.6], [other, bar * 4 + 2, 0.45]]),
      ],
      [
        ['D5', 16, 0.95], ['B4', 17, 0.8], ['A4', 17.5, 0.7], ['G4', 18, 0.9],
        ['E4', 20, 0.75], ['G4', 21, 0.8], ['B4', 21.5, 0.7], ['A4', 22, 0.9],
        ['C5', 24, 0.85], ['B4', 25, 0.8], ['A4', 25.5, 0.7], ['E4', 26, 0.8], ['A4', 28, 0.85], ['G4', 30, 1],
        ...[0, 4, 8, 12, 16, 20, 24, 28].flatMap((at, i) => chord(at + 1, [['B3'], ['G3'], ['E4'], ['C4'], ['B3'], ['G3'], ['E4'], ['B3']][i], 0.4)),
      ],
    ],
  },
  /* Awake at night: long notes that tremble and do not settle. Full, they find the major chord: it gets light. */
  'awake-at-night': {
    pace: 56,
    beats: [32, 32, 32],
    voice: 'vibe',
    level: 0.13,
    far: 0.55,
    voices: [
      [
        ['A4', 0, 0.85], ['E5', 1.5, 0.7], ['D5', 3, 0.75],
        ['B4', 5, 0.8],
        ['C5', 8, 0.85], ['A4', 9.5, 0.65], ['G4', 11, 0.7],
        ['E4', 13, 0.8],
        ['F4', 16, 0.8], ['A4', 17.5, 0.7], ['C5', 19, 0.8],
        ['B4', 21, 0.8],
        ['D5', 24, 0.8], ['B4', 25.5, 0.65], ['G4', 27, 0.7],
        ['A4', 29, 0.85],
      ],
      [
        ['A2', 0, 0.7], ['E3', 4, 0.55], ['F3', 8, 0.6], ['C3', 12, 0.65], ['F3', 16, 0.6], ['G3', 20, 0.55], ['G2', 24, 0.65], ['A2', 28, 0.7],
      ],
      [
        ...chord(2, ['C4', 'E4'], 0.45), ...chord(6, ['B3', 'E4'], 0.4), ...chord(10, ['A3', 'C4'], 0.4), ...chord(14, ['G3', 'C4'], 0.45),
        ...chord(18, ['A3', 'C4'], 0.4), ...chord(22, ['B3', 'D4'], 0.4), ...chord(26, ['B3', 'D4'], 0.45), ...chord(29, ['C3', 'G3', 'E4'], 0.5), ...chord(30.5, ['C5', 'G5'], 0.45),
      ],
    ],
  },
};
/* A part turned up when the act asks the AI is in the way of reading; so is one under a voice, which score.mjs sees to. */
const WHILE_ASKED = 0.35;

/*
 * Where a beat is (`room`, from that beat on). `street`: how much of the street is heard, `dulled`: up to which pitch,
 * through a wall or a pane. `near` and `hall`: how much comes back at once, and long after. `hum`: what the place itself
 * sounds like, and how loud. From a bare flat to a furnished one the echo goes.
 */
const OPEN = 20000; // hertz: nothing is dulled
const ROOMS = {
  street: { street: 1, dulled: OPEN, near: 1, hall: 0 },
  bare: { street: 0.4, dulled: 1100, near: 1.8, hall: 1 },
  flat: { street: 0.3, dulled: 800, near: 0.5, hall: 0, hum: ['fridge', 0.035] },
  home: { street: 0.3, dulled: 800, near: 0.2, hall: 0 },
  shop: { street: 0.15, dulled: 900, near: 0.8, hall: 0.15, hum: ['people', 0.05] },
  stairs: { street: 0.03, dulled: 500, near: 1.5, hall: 2 },
  lift: { street: 0, dulled: 400, near: 0.4, hall: 0, hum: ['lift', 0.07] },
  car: { street: 0.45, dulled: 600, near: 0.15, hall: 0, hum: ['engine', 0.05] },
  office: { street: 0.12, dulled: 600, near: 0.7, hall: 0.2, hum: ['air', 0.03] },
};

export { MUSIC, OPEN, ROOMS, WHILE_ASKED };
