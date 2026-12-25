/*
 * What is heard. Every sound is made here, sample by sample, when the visitor first asks for it: nothing is fetched, no
 * recording is used.
 */
/*
 * What a shop or an act may ask for as its `sound`. A place is one entry: `greets` when the visitor comes to it, `beds`
 * go on, `calls` come now and then (`every`: seconds from one to the next, at least and at most).
 * `when` keeps a sound to the day or the night, `far` is how much of it comes back from the houses, `drifts` lets it
 * cross the street.
 */
const PLACES = {
  corner: {
    calls: [
      { voice: 'steps', every: [5, 11], level: 0.26, far: 0.25, drifts: true },
      { voice: 'bicycle', every: [18, 40], level: 0.1, far: 0.5, drifts: true },
      { voice: 'paper', every: [9, 21], level: 0.12, far: 0.1 },
    ],
    greets: { voice: 'bicycle', level: 0.1, far: 0.5, drifts: true },
  },
  cafe: {
    calls: [
      { voice: 'cups', every: [1.4, 5], level: 0.2, far: 0.2 },
      { voice: 'spoon', every: [9, 20], level: 0.1, far: 0.2 },
      { voice: 'steam', every: [19, 38], level: 0.08, far: 0.2 },
      { voice: 'doorbell', every: [24, 50], level: 0.11, far: 0.35 },
    ],
    greets: { voice: 'doorbell', level: 0.11, far: 0.35 },
  },
  school: {
    calls: [
      { voice: 'children', every: [1.6, 3.6], level: 0.055, far: 1, when: 'day' },
      { voice: 'paper', every: [6, 14], level: 0.13, far: 0.15 },
      { voice: 'schoolbell', every: [45, 90], level: 0.16, far: 0.8, when: 'day' },
    ],
    greets: { voice: 'schoolbell', level: 0.16, far: 0.8, when: 'day' },
  },
  desk: {
    calls: [
      { voice: 'keys', every: [3, 9], level: 0.1, far: 0.15 },
      { voice: 'paper', every: [5, 13], level: 0.13, far: 0.15 },
    ],
    greets: { voice: 'paper', level: 0.13, far: 0.15 },
  },
};
const STREET_SOUND = {
  // wherever the visitor stands
  beds: [
    { voice: 'air', level: 0.08 },
    { voice: 'town', level: 0.09 },
    { voice: 'crickets', level: 0.035, far: 0.3, when: 'night' },
  ],
  calls: [
    { voice: 'birds', every: [2.5, 9], level: 0.045, far: 0.6, when: 'day' },
    { voice: 'car', every: [8, 19], level: 0.16, far: 0.2, drifts: true },
    { voice: 'steps', every: [12, 26], level: 0.16, far: 0.3, drifts: true },
  ],
};
const PRESS = { voice: 'press', level: 0.22, far: 0 };

/* ---------- The makers. Each answers one take of a sound, as samples between -1 and 1. ---------- */
const SOUND_RATE = 32000,
  SLOW = 4,
  TURN = Math.PI * 2; // the deep beds are made SLOW times too fast and played as slowly: a quarter of the work, and nothing is lost below 4000 Hz
const silence = seconds => new Float32Array(Math.ceil(seconds * SOUND_RATE));
const between = (dice, low, high) => low + dice() * (high - low);
const diceOf = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let n = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
  return ((n ^ (n >>> 14)) >>> 0) / 2 ** 32;
};
/*
 * Lays `sound(t)` over `into`, from `at` on for `seconds`; past the end of a bed it goes on at the start, so that the
 * bed has no seam.
 */
function add(into, at, seconds, sound) {
  const from = Math.round(at * SOUND_RATE),
    many = Math.round(seconds * SOUND_RATE);
  for (let i = 0; i < many; i++) into[(from + i) % into.length] += sound(i / SOUND_RATE, i / many);
}
const hiss = (dice, seconds) => silence(seconds).map(() => dice() * 2 - 1);
function low(samples, hertz) {
  const k = 1 - Math.exp((-TURN * hertz) / SOUND_RATE);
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
/* Something hard is struck: each part has its pitch, its strength and the seconds it rings. */
function strike(into, at, parts, strength) {
  const from = Math.round(at * SOUND_RATE),
    soft = 0.0012 * SOUND_RATE; // samples until the full blow
  for (const [hertz, loud, rings] of parts) {
    // a ringing part follows from its last two samples, which is far cheaper than a sine for each
    const fades = Math.exp(-1 / (rings * SOUND_RATE)),
      turn = (TURN * hertz) / SOUND_RATE,
      a = 2 * fades * Math.cos(turn),
      b = fades * fades,
      until = Math.min(into.length - from, Math.round(rings * 6 * SOUND_RATE));
    for (let i = 0, last = -Math.sin(turn) / fades, now = 0; i < until; i++) {
      into[from + i] += strength * loud * Math.min(1, i / soft) * now;
      [last, now] = [now, a * now - b * last];
    }
  }
}
/* A whistled note that slides through `pitches`. */
const whistle = (into, at, seconds, pitches, strength) => {
  let turn = 0;
  add(into, at, seconds, (t, done) => {
    const k = done * (pitches.length - 1),
      i = Math.min(pitches.length - 2, Math.floor(k));
    turn += (TURN * (pitches[i] + (pitches[i + 1] - pitches[i]) * (k - i))) / SOUND_RATE;
    return strength * Math.sin(Math.PI * done) ** 1.4 * (Math.sin(turn) + 0.07 * Math.sin(turn * 2));
  });
};
/* A bed of rustle without a seam: its last second flows into its first. */
function endless(samples, seam = 1 / SLOW) {
  const n = Math.round(seam * SOUND_RATE),
    out = samples.slice(0, samples.length - n);
  for (let i = 0; i < n; i++) {
    const k = ((i / n) * Math.PI) / 2;
    out[i] = samples[i] * Math.sin(k) + samples[out.length + i] * Math.cos(k);
  }
  return out;
}
const swell = (samples, depth, waves) =>
  samples.map((x, i) => x * (1 - depth + (depth * waves.reduce((sum, w, k) => sum + Math.sin((TURN * w * i) / samples.length + k * 2), 0)) / waves.length)); // whole waves, so that the bed stays seamless
const WAVE = 1024,
  SPEECH = [
    [850, 1500],
    [420, 2700],
    [600, 2200],
    [500, 1050],
  ]; // what a child's mouth lets through: a, i, e, o
const MAKERS = {
  air: {
    takes: 2,
    slow: SLOW,
    make: (dice, k) => level(swell(endless(band(hiss(dice, (19 + k * 8.3) / SLOW), 220 * SLOW, 1100 * SLOW)), 0.3, [2, 3, 7]), 0.5),
  },
  town: { takes: 2, slow: SLOW, make: (dice, k) => level(swell(endless(band(hiss(dice, (23 + k * 7.7) / SLOW), 70 * SLOW, 240 * SLOW)), 0.25, [1, 4]), 0.5) },
  crickets: {
    takes: 2,
    make(dice, k) {
      const all = 17.3 + k * 6.6,
        out = silence(all);
      for (let one = 0; one < 3; one++) {
        const hertz = between(dice, 4050, 4750),
          pace = between(dice, 0.46, 0.74),
          loud = between(dice, 0.3, 1);
        for (let at = dice() * pace; at < all - 0.1; at += pace * between(dice, 0.92, 1.1)) {
          if (dice() < 0.12) at += between(dice, 0.5, 2.5);
          for (let n = 0; n < 3; n++)
            add(out, at + n * 0.031, 0.021, (t, done) => loud * (0.6 + n * 0.2) * Math.sin(Math.PI * done) ** 2 * Math.sin(TURN * hertz * t));
        }
      }
      return level(out, 0.8);
    },
  },
  children: {
    takes: 9,
    make(dice) {
      // a playground a few streets away: short calls over each other, none of them to be made out
      const all = 4.2,
        out = silence(all);
      for (let n = 0; n < 22; n++) {
        const pitch = between(dice, 290, 500),
          rise = between(dice, 0.85, 1.35),
          seconds = between(dice, 0.14, 0.55),
          loud = between(dice, 0.15, 1) ** 2,
          [one, two] = SPEECH[Math.floor(dice() * SPEECH.length)],
          shiver = between(dice, 4, 7);
        let turn = 0;
        const parts = Array.from({ length: 6 }, (_, h) => {
          const hertz = pitch * (h + 1),
            near = (f, w) => Math.exp(-(((hertz - f) / w) ** 2));
          return (near(one, 260) + 0.55 * near(two, 420) + 0.04) / (h + 1) ** 0.4;
        });
        const wave = Float32Array.from({ length: WAVE }, (_, i) => parts.reduce((sum, loud, h) => sum + loud * Math.sin(((TURN * i) / WAVE) * (h + 1)), 0)); // one turn of this voice
        add(out, dice() * (all - seconds), seconds, (t, done) => {
          turn += (WAVE * pitch * (1 + (rise - 1) * Math.sin(Math.PI * done) + 0.012 * Math.sin(TURN * shiver * t))) / SOUND_RATE;
          return loud * Math.sin(Math.PI * done ** 0.7) * wave[Math.floor(turn) % WAVE];
        });
      }
      return level(low(low(out, 1700), 2400));
    },
  },
  birds: {
    takes: 12,
    make(dice, k) {
      const out = silence(2.4);
      let at = 0.02;
      if (k % 3 === 0)
        for (let n = 0, many = 3 + Math.floor(dice() * 4); n < many; n++) {
          const top = between(dice, 3900, 4700),
            seconds = between(dice, 0.045, 0.08);
          whistle(out, at, seconds, [top, top * 0.72, top * 0.9], between(dice, 0.5, 1));
          at += seconds + between(dice, 0.08, 0.24);
        }
      // a sparrow
      else if (k % 3 === 1) {
        const top = between(dice, 3700, 4300),
          pace = between(dice, 0.3, 0.36);
        for (let n = 0, many = 2 + Math.floor(dice() * 3); n < many; n++, at += pace) {
          whistle(out, at, 0.1, [top * 0.98, top, top * 0.97], 0.9);
          whistle(out, at + 0.13, 0.14, [top * 0.77, top * 0.75, top * 0.74], 0.7);
        }
      } // a tit, two notes again and again
      else
        for (let n = 0, many = 4 + Math.floor(dice() * 3), pitch = between(dice, 2100, 2600); n < many; n++) {
          const seconds = between(dice, 0.07, 0.16),
            next = Math.min(3300, Math.max(1800, pitch * between(dice, 0.8, 1.28)));
          whistle(out, at, seconds, [pitch, ((pitch + next) / 2) * 1.06, next], between(dice, 0.5, 1));
          at += seconds + between(dice, 0.02, 0.09);
          pitch = next;
        } // a bulbul
      return level(out);
    },
  },
  steps: {
    takes: 4,
    make(dice) {
      const many = 6 + Math.floor(dice() * 3),
        pace = between(dice, 0.47, 0.56),
        out = silence(many * pace + 0.4),
        rough = hiss(dice, 1),
        sole = low(rough, 700),
        scuff = band(rough, 1300, 3200);
      for (let n = 0; n < many; n++) {
        const near = 0.25 + 0.75 * Math.sin((Math.PI * (n + 0.5)) / many) ** 2 * between(dice, 0.8, 1),
          at = n * pace + dice() * 0.02,
          deep = between(dice, 78, 96) * (n % 2 ? 1 : 1.06),
          skip = Math.floor(dice() * 0.85 * SOUND_RATE);
        add(
          out,
          at,
          0.12,
          t =>
            near *
            (0.5 * Math.exp(-t / 0.02) * Math.sin(TURN * deep * t) + 1.5 * Math.exp(-t / 0.013) * sole[skip + Math.floor(t * SOUND_RATE)]) *
            Math.min(1, t / 0.002),
        );
        add(out, at + 0.055, 0.09, (t, done) => near * 0.5 * Math.sin(Math.PI * done) ** 2 * scuff[skip + Math.floor(t * SOUND_RATE)]);
      }
      return level(out);
    },
  },
  bicycle: {
    takes: 2,
    make(dice) {
      const out = silence(2.6),
        tone = between(dice, 2150, 2450);
      for (const from of [0, 0.42])
        for (let n = 0; n < 7; n++)
          strike(
            out,
            from + n * 0.034 + dice() * 0.004,
            [
              [tone, 0.5, 0.42],
              [tone * 1.006, 0.4, 0.4],
              [tone * 1.74, 0.22, 0.2],
              [tone * 2.61, 0.1, 0.1],
            ],
            0.35 + 0.65 * Math.sin((Math.PI * (n + 1)) / 8),
          );
      return level(low(out, 6000));
    },
  },
  paper: {
    takes: 4,
    make(dice) {
      const seconds = between(dice, 0.35, 0.8),
        out = band(hiss(dice, seconds + 0.1), 1500, 5200),
        folds = Array.from({ length: 9 }, () => [dice() * seconds, between(dice, 0.012, 0.06), between(dice, 0.2, 1)]);
      return level(
        out.map((x, i) => {
          const t = i / SOUND_RATE;
          return (
            x *
            Math.sin(Math.PI * Math.min(1, t / (seconds + 0.1))) *
            (0.12 + folds.reduce((sum, [at, wide, loud]) => sum + loud * Math.exp(-(((t - at) / wide) ** 2)), 0))
          );
        }),
      );
    },
  },
  keys: {
    takes: 5,
    make(dice) {
      // somebody types a few words
      const out = silence(2.6),
        click = high(hiss(dice, 0.5), 1800);
      let at = 0.02;
      for (let n = 0, many = 6 + Math.floor(dice() * 9); n < many && at < 2.4; n++) {
        const loud = between(dice, 0.45, 1),
          skip = Math.floor(dice() * 0.4 * SOUND_RATE),
          deep = between(dice, 170, 230);
        add(
          out,
          at,
          0.05,
          t => loud * (Math.exp(-t / 0.004) * click[skip + Math.floor(t * SOUND_RATE)] + 0.5 * Math.exp(-t / 0.012) * Math.sin(TURN * deep * t)),
        );
        at += dice() < 0.18 ? between(dice, 0.25, 0.45) : between(dice, 0.08, 0.17);
      }
      return level(low(out, 3800));
    },
  },
  cups: {
    takes: 6,
    make(dice) {
      const out = silence(0.9),
        tone = between(dice, 1750, 2350),
        parts = [
          [1, 1, 0.075],
          [1.53, 0.55, 0.06],
          [2.41, 0.35, 0.04],
          [3.37, 0.16, 0.025],
        ].map(([r, loud, rings]) => [tone * r * between(dice, 0.985, 1.015), loud, rings]);
      let at = 0.005,
        loud = 1;
      for (let n = 0, many = 2 + Math.floor(dice() * 3); n < many; n++) {
        strike(out, at, parts, loud);
        at += between(dice, 0.05, 0.15);
        loud *= between(dice, 0.35, 0.65);
      }
      return level(low(out, 5200));
    },
  },
  spoon: {
    takes: 3,
    make(dice) {
      const out = silence(2.4),
        tone = between(dice, 2700, 3200);
      let at = 0.01;
      for (let n = 0, many = 5 + Math.floor(dice() * 3); n < many; n++) {
        strike(
          out,
          at,
          [
            [tone * between(dice, 0.985, 1.015), 1, 0.09],
            [tone * 1.62, 0.3, 0.05],
          ],
          between(dice, 0.35, 1),
        );
        at += between(dice, 0.19, 0.29);
      }
      return level(low(out, 6000));
    },
  },
  steam: {
    takes: 2,
    make(dice) {
      const seconds = between(dice, 1.8, 2.6),
        out = band(hiss(dice, seconds), 1700, 4600),
        flutter = low(hiss(dice, seconds), 9);
      const most = flutter.reduce((top, x) => Math.max(top, Math.abs(x)), 0);
      return level(
        out.map((x, i) => {
          const done = i / out.length;
          return x * Math.sin(Math.PI * done ** 0.8) ** 1.5 * (1 + (0.5 * flutter[i]) / most);
        }),
      );
    },
  },
  doorbell: {
    takes: 3,
    make(dice) {
      const out = silence(3),
        tone = between(dice, 1480, 1620);
      let at = 0.01,
        loud = 0.8;
      for (let n = 0; n < 4; n++) {
        strike(
          out,
          at,
          [
            [tone, 0.8, 0.7],
            [tone * 1.004, 0.5, 0.65],
            [tone * 2.03, 0.4, 0.35],
            [tone * 2.74, 0.22, 0.2],
            [tone * 3.9, 0.08, 0.08],
          ],
          loud,
        );
        at += between(dice, 0.11, 0.2) + n * 0.05;
        loud *= 0.66;
      }
      return level(low(out, 5500));
    },
  },
  schoolbell: {
    takes: 1,
    make() {
      const out = silence(8.5);
      for (let n = 0; n < 3; n++)
        strike(
          out,
          n * 1.7,
          [
            [262, 0.35, 1.3],
            [524, 1, 1.1],
            [527, 0.5, 1],
            [623, 0.3, 0.6],
            [786, 0.3, 0.5],
            [1050, 0.25, 0.35],
            [1400, 0.1, 0.15],
          ],
          1 - n * 0.16,
        );
      return level(low(low(out, 1300), 1800));
    },
  },
  car: {
    takes: 3,
    make(dice) {
      const seconds = between(dice, 4.5, 6.5),
        out = band(hiss(dice, seconds), 160, 620);
      return level(out.map((x, i) => x * Math.sin((Math.PI * i) / out.length) ** 3));
    },
  },
  press: {
    takes: 1,
    make() {
      const out = silence(0.2);
      strike(
        out,
        0,
        [
          [430, 1, 0.022],
          [645, 0.5, 0.014],
          [215, 0.5, 0.03],
        ],
        1,
      );
      return level(low(out, 2500));
    },
  },
};

/* ---------- The street as it is heard, in any audio context: the page's own, or one that writes a file. ---------- */
const ECHO_SECONDS = 1.3,
  FOLLOW_SECONDS = 0.25,
  TURN_IN_SECONDS = 1.5; // how long the houses answer; how fast the sound follows the camera; how fast a bed comes and goes
const QUIETER_FROM = 11,
  REACH = 0.22,
  WIDEST = 0.7; // the span of the picture from which a place gets quieter; how much of the span a place is heard over; how far to one side it goes
function streetSound(ctx, out, dice) {
  const takes = {},
    unheard = {},
    at = { ear: 0, span: 24, isNight: false };
  const suits = ({ when }) => !when || (when === 'night') === at.isNight;
  const gainTo = (to, value) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const sideTo = (to, value = 0) => {
    const s = ctx.createStereoPanner();
    s.pan.value = value;
    s.connect(to);
    return s;
  };
  const echo = ctx.createConvolver(),
    rate = ctx.sampleRate,
    room = ctx.createBuffer(2, ECHO_SECONDS * rate, rate);
  echo.connect(out); // an echo has to be at the context's own rate
  for (const side of [0, 1])
    room.copyToChannel(
      low(hiss(dice, (ECHO_SECONDS * rate) / SOUND_RATE), (2600 * SOUND_RATE) / rate)
        .subarray(0, room.length)
        .map((x, i) => {
          const t = i / rate;
          return x * Math.min(1, t / 0.02) * Math.exp(-t / 0.28);
        }),
      side,
    );
  echo.buffer = room;
  const corner = (sound, s) => {
    const gain = gainTo(out, 0);
    return {
      ...sound,
      s,
      gain,
      side: sideTo(gain),
      sent: gainTo(echo, 0),
      beds: (sound.beds ?? []).map(bed => ({ ...bed })),
      calls: (sound.calls ?? []).map(call => ({ ...call, next: between(dice, 0.2, call.every[0]) })),
    };
  };
  const everywhere = corner(STREET_SOUND, null);
  let places = {},
    corners = [everywhere];
  function play(take, { level: loud, far = 0 }, dry, sent) {
    const s = ctx.createBufferSource();
    s.buffer = take;
    s.connect(gainTo(dry, loud * (1 - far * 0.6)));
    if (far) s.connect(gainTo(sent, loud * far));
    return s;
  }
  function next(voice) {
    // every take is heard once before one comes back
    if (!unheard[voice]?.length) unheard[voice] = [...takes[voice]];
    return unheard[voice].splice(Math.floor(dice() * unheard[voice].length), 1)[0];
  }
  function say(from, call, time) {
    const side = sideTo(from.side, between(dice, -0.35, 0.35)),
      s = play(next(call.voice), call, side, from.sent);
    s.playbackRate.value = between(dice, 0.96, 1.04);
    if (call.drifts) {
      const way = dice() < 0.5 ? -WIDEST : WIDEST;
      side.pan.setValueAtTime(-way, time);
      side.pan.linearRampToValueAtTime(way, time + s.buffer.duration);
    }
    s.start(time);
  }
  function startBed(bed, from) {
    bed.gains = [gainTo(from.side, 0), gainTo(from.sent, 0)];
    takes[bed.voice].forEach((take, k) => {
      const s = play(take, bed, sideTo(bed.gains[0], k ? 0.8 : -0.8), bed.gains[1]);
      s.loop = true;
      s.start(ctx.currentTime, dice() * take.duration);
    });
    for (const g of bed.gains) g.gain.setTargetAtTime(1, ctx.currentTime, TURN_IN_SECONDS);
  }
  async function takesOf(voice, pause) {
    // `pause` lets the picture move between two of them
    const { takes: many, slow = 1, make } = MAKERS[voice],
      all = [];
    for (let k = 0; k < many; k++) {
      const made = make(dice, k),
        take = ctx.createBuffer(1, made.length, SOUND_RATE / slow);
      take.copyToChannel(made, 0);
      all.push(take);
      await pause();
    }
    return all;
  }
  return {
    /*
     * The lots of the street in view, each with its `id`, its `sound` and its place `s`; those of the street before
     * fall silent.
     */
    stand(lots) {
      for (const c of Object.values(places)) for (const g of [c.gain, c.sent]) g.gain.setTargetAtTime(0, ctx.currentTime, FOLLOW_SECONDS);
      places = Object.fromEntries(lots.map(({ id, sound, s }) => [id, corner(PLACES[sound], s)]));
      corners = [everywhere, ...Object.values(places)];
    },
    /* Makes what suits the hour and is not there yet; each sound is heard as soon as it is made. */
    async prepare(pause) {
      takes[PRESS.voice] ??= await takesOf(PRESS.voice, pause);
      for (const kind of ['beds', 'calls'])
        for (const c of corners)
          for (const sound of c[kind])
            if (suits(sound)) {
              takes[sound.voice] ??= await takesOf(sound.voice, pause);
              if (kind === 'beds' && !sound.gains) startBed(sound, c);
            }
    },
    /* Where the visitor stands: `ear` on the street, `span` of it in the picture. */
    listen(place, follow = FOLLOW_SECONDS) {
      Object.assign(at, place);
      const steer = (param, value, seconds) => {
        if (follow) param.setTargetAtTime(value, ctx.currentTime, seconds);
        else param.setValueAtTime(value, ctx.currentTime);
      };
      for (const { s, gain, sent, side, beds } of corners) {
        const near = s === null ? 1 : Math.exp(-(((s - at.ear) / (at.span * REACH)) ** 2) / 2) * Math.min(1, QUIETER_FROM / at.span) ** 0.8;
        steer(gain.gain, near, follow);
        steer(sent.gain, near, follow);
        if (s !== null) steer(side.pan, Math.max(-WIDEST, Math.min(WIDEST, ((s - at.ear) / at.span) * 2)), follow);
        for (const bed of beds) for (const g of bed.gains ?? []) steer(g.gain, suits(bed) ? 1 : 0, TURN_IN_SECONDS);
      }
    },
    /* Lets everything speak that is due within `seconds`. */
    go(seconds) {
      const now = ctx.currentTime;
      for (const c of corners)
        for (const call of c.calls)
          for (call.next = Math.max(call.next, now); call.next < now + seconds; call.next += between(dice, ...call.every))
            if (suits(call) && takes[call.voice]) say(c, call, call.next);
    },
    greet(id) {
      const greets = places[id]?.greets;
      if (greets && suits(greets) && takes[greets.voice]) say(places[id], greets, ctx.currentTime);
    },
    press() {
      if (takes[PRESS.voice]) play(takes[PRESS.voice][0], PRESS, out, echo).start();
    },
  };
}

export { MAKERS, PLACES, diceOf, streetSound };
