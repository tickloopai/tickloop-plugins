import { ARMS, MOODS, mix, partsOf, passer, personOf, smooth } from './actors.mjs';
import { FRONT, KERB, ROAD_TOP, ROOM, Street, back, car, cloud, ground, house, lamp, signedShop, skyline, tree } from './buildings.mjs';
import { FACE, FLOOR, LOT_TOP, SHEET, doorOf, drawLot, drawRent, housePartsOf, openOf, pageFace, penOf, placesOn, rowsOf, topOf, write } from './mine-house.mjs';
import { HERO_HIGH, copy, lengthOf } from './mine-words.mjs';
import { OWN_ACCENT, ink, noise } from './paint.mjs';
import { HOME, NEAR_BOARDS, NEAR_ROOMS, SUN, Thing, lightAt, lookAt, multiply, readPalette, rgb } from './painter.mjs';
import { fill } from './question.mjs';

/* ---------- The people (actors.mjs), each worked out from the time alone ---------- */
const SPEAKS = 2.5,
  SPEAKS_FOR = 1.9,
  BLINKS_EVERY = 3.1; // seconds
const turnedTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k; // the shorter way round
const mirrored = ([x, y, z]) => [-x, y, z];
/* How somebody stands. `side`: 1 when the arms are as in ARMS, -1 for the other hand; `armed`: how far they are up. */
function posed(
  look,
  tall,
  { s, y, z, turn, mood = 'calm', arms = 'down', side = 1, armed = 1, holds = 'nothing', head = [0, 0], walked = 0, pace = 0, talk = null },
  clock,
) {
  const { r, l, tip = 0 } = ARMS[arms],
    to = side > 0 ? { r, l } : { r: mirrored(l), l: mirrored(r) },
    hands = { r: mix(ARMS.down.r, to.r, armed), l: mix(ARMS.down.l, to.l, armed) },
    blinks = clock % BLINKS_EVERY;
  return partsOf(personOf(look), tall, {
    s,
    y,
    z,
    turn,
    sink: 0,
    lean: 0,
    roll: 0,
    mood: MOODS[mood],
    mouth: MOODS[mood].mouth,
    hands,
    tip,
    side: 0,
    free: 1 - armed,
    holds,
    look: head,
    glance: head,
    stride: walked / STRIDE_LONG,
    pace,
    sits: 0,
    talk,
    blink: blinks < 0.15 ? Math.abs(blinks / 0.075 - 1) : 1,
    breath: Math.sin(clock * 2.1),
    sway: Math.sin(clock * 0.9) * 0.018,
  });
}

/* ---------- The lot in its street: what is built, who comes ---------- */
const PERSON_HIGH = 1.7,
  STRIDE_LONG = 1.25,
  BUILT = 3,
  ALL_ON = [0, 0, 1, 1]; // seconds
const back2 = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2,
  out = x => 1 - (1 - x) ** 3,
  part = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const standing = (s, y, z, turn, size, coat = 0, tall = 1) => [-s, y, z, turn, size, coat, tall],
  NOWHERE = standing(0, 0, -50, 0, 0.001);
function sceneOf(shop, lead) {
  const places = placesOn(ALL_ON),
    things = [],
    moves = [],
    add = (shape, at, hasShade = true) => {
      const thing = new Thing(shape, at, hasShade);
      things.push(thing);
      return thing;
    },
    fixed = (draw, at = [0, 0, 0]) => {
      const g = new Street(places);
      draw(g);
      return add(g, [standing(...at, 0, 1)]);
    };
  add(ground(-22, 22), [HOME]);
  add(skyline(-22, 22), [HOME], false);
  fixed(g => drawLot(g));
  const slow = new Street({ sign: places.slow });
  signedShop(slow, { wall: 'cafe', trim: 'cream' });
  add(slow, [standing(-8.7, 0, 0, 0, 1)]);
  for (const [s, i, paint] of [
    [6.4, 1, 'cream'],
    [10.4, 4, 'blue'],
    [-15, 2, 'white'],
    [14.6, 5, 'hall'],
  ])
    add(house(paint, i), [standing(s, 0, 0, 0, 1)]);
  for (const [s, w, high, paint] of [
    [-8.6, 8, 8.6, 'lilac'],
    [6.6, 5, 9.4, 'blue'],
    [11.6, 5.4, 7.4, 'hall'],
    [-14.8, 6, 10, 'cream'],
  ])
    add(back(paint, w, { y: -2 }, high), [standing(s, 0, 0, 0, 1)]);
  add(
    lamp(),
    [-4.35, 4.35, 12.9, -12.9].map(s => standing(s, KERB - 0.25, 0, 0, 1)),
  );
  add(
    tree(),
    [
      [-5.4, 9.8],
      [8.6, 10.6],
      [-11, 12.6],
      [13, 12.8],
      [5.1, 14.6],
    ].map(([s, y], i) => standing(s, y, 0.05, i, 1, ink(i % 2 ? 'leaf' : 'leaf2'))),
  );
  const clouds = add(cloud(), [], false);
  moves.push(t =>
    clouds.put(
      (shop
        ? [
            [-7, 13],
            [3, 15.5],
            [11, 12.4],
          ]
        : []
      ).map(([s, z], i) => standing(s + Math.sin(t * 0.1 + i), -14, z, 0, 1.3, ink('cloud'))),
    ),
  );
  const cars = add(car(), []);
  moves.push((t, isStanding) =>
    cars.put(
      isStanding || shop
        ? []
        : [
            [0, 'sun'],
            [17, 'blue'],
          ].map(([k, coat]) => standing(-24 + ((k + t * 2.6) % 48), 6.3, ROAD_TOP, Math.PI, 0.92, ink(coat))),
    ),
  );
  const rent = fixed(drawRent);
  let rooms = [];
  if (!shop) {
    const passing = add(passer(), []);
    moves.push(t => {
      passing.put(
        [0, 1, 2].map(i => {
          const s = -16 + ((i * 11 + t * 0.8) % 32);
          return standing(s, 2.3 + i * 0.25, 0.1 + Math.abs(Math.sin(t * 6 + i)) * 0.06, Math.PI / 2, PERSON_HIGH, ink(['sun', 'pink', 'blue'][i]));
        }),
      );
    });
    return { things, moves, rooms, people: () => [], speaker: null };
  }
  const [l, r] = openOf(shop.look),
    at = doorOf(shop.look),
    into = -shop.look.door;
  rooms = [[-r - EDGE_OF_ROOM, -l + EDGE_OF_ROOM]];
  moves.push(t => rent.put(t > 0.45 ? [NOWHERE] : [standing(0, 0, -6 * out(part(t, 0.05, 0.45)), 0, 1)]));
  for (const { draw, from, to, fall, at: where = [0, 0, 0], grows, size = 1 } of housePartsOf(shop, 'opening')) {
    const g = new Street(places);
    draw(g);
    const thing = add(g, []);
    moves.push(t => {
      const x = part(t, from, to),
        [s, y, z] = where;
      thing.put([
        x === 0
          ? NOWHERE
          : grows
            ? standing(s, y, z, (1 - x) * 4, size * Math.max(0.01, back2(x)))
            : fall
              ? standing(s, y, z + fall * (1 - out(x)) ** 1.5, 0, 1)
              : standing(s, y, z, 0, 1, 0, Math.max(0.01, back2(x))),
      ]);
    });
  }
  const d = shop.look.door,
    people = [];
  people.push(t => {
    // the keeper comes out of the door, turns to the visitor and shows the shop
    const x = part(t, 1.5, 2.3),
      k = smooth(part(t, 2.1, 2.5));
    if (!x) return [];
    const far = 1.42 * x;
    return posed(
      shop.look.person,
      HERO_HIGH,
      {
        s: at + into * far,
        y: FRONT + 0.3 + 0.55 * x,
        z: LOT_TOP,
        turn: ((into * Math.PI) / 2) * (1 - k),
        mood: 'glad',
        arms: 'show',
        side: d,
        armed: k,
        walked: far,
        pace: x < 1 ? 1 : 0,
      },
      t,
    );
  });
  /* The lead comes to see it and speaks, showing half a face, between the keeper and the visitor. */
  const from = -9 * d,
    stop = { s: -1.5 * d, y: 4.3 };
  people.push(t => {
    const x = part(t, 0.35, 2.35),
      k = smooth(part(x, 0.86, 1)),
      said = t - SPEAKS;
    if (!x) return [];
    return posed(
      lead,
      lead.tall ?? HERO_HIGH,
      {
        s: from + (stop.s - from) * out(x),
        y: stop.y + 0.5 * (1 - x),
        z: ROAD_TOP,
        turn: turnedTo((d * Math.PI) / 2, 1.05 * d, k),
        side: d,
        mood: 'glad',
        armed: 0,
        head: [-0.3 * k * d, 0.04 * k],
        walked: Math.abs(from - stop.s) * out(x),
        pace: Math.min(1.4, 1.6 * (1 - x)),
        talk: said > 0 && said < SPEAKS_FOR ? Math.abs(Math.sin(said * 13)) * (0.45 + noise(Math.floor(said * 5)) * 0.55) : null,
      },
      t,
    );
  });
  const more = add(passer(), []),
    crowd = [
      [2.3 * d, 6.9, Math.PI, 'pink'],
      [-1.5 * d, 7.1, Math.PI, 'leaf'],
      [3.4 * d, 7.1, Math.PI + 0.3 * d, 'white'],
    ];
  moves.push(t =>
    more.put(
      crowd.map(([s, y, turn, coat], i) => {
        const x = part(t, 0.9 + i * 0.1, 2.7),
          side = s < 0 ? -1 : 1,
          from = side * 11;
        return standing(
          from + (s - from) * out(x),
          y,
          0.1 + Math.abs(Math.sin(x * 20)) * 0.08 * (x < 1),
          x < 1 ? (Math.PI / 2) * -side : turn,
          PERSON_HIGH,
          ink(coat),
        );
      }),
    ),
  );
  return { things, moves, rooms, people: t => people.flatMap(one => one(t)), speaker: { ...stop, z: HERO_HIGH + 0.12, away: d } };
}
const FAR_AWAY = 9999,
  EDGE_OF_ROOM = 0.01,
  shiningOn = ({ rooms }) => ({
    light: lightAt(0),
    lamps: [-4.35, 4.35, 12.9, -12.9, FAR_AWAY, FAR_AWAY].flatMap(s => [-s, KERB - 0.25, 2.2]),
    boards: Array(NEAR_BOARDS).fill([FAR_AWAY, FAR_AWAY, FAR_AWAY, 0]).flat(),
    rooms: [...rooms, ...Array(NEAR_ROOMS - rooms.length).fill([FAR_AWAY, FAR_AWAY])].flat(),
  });
/* The camera: `u` pixels to one unit, and where in the window the middle of the pavement's edge comes to lie. */
const EYE = 24,
  NEAREST = 3,
  FARTHEST = 300,
  PITCH_OF_LOT = 0.13,
  LOOKS_AT = 3.6;
function matrixOf({ u, x, y, yaw }, w, h) {
  const to = [0, 0, LOOKS_AT],
    eye = [EYE * Math.cos(PITCH_OF_LOT) * Math.sin(yaw), EYE * Math.cos(PITCH_OF_LOT), LOOKS_AT + EYE * Math.sin(PITCH_OF_LOT)],
    v = y - LOOKS_AT * u;
  return multiply(
    new Float32Array([
      (2 * u * EYE) / w,
      0,
      0,
      0,
      0,
      (2 * u * EYE) / h,
      0,
      0,
      1 - (2 * x) / w,
      (2 * v) / h - 1,
      (FARTHEST + NEAREST) / (NEAREST - FARTHEST),
      -1,
      0,
      0,
      (2 * FARTHEST * NEAREST) / (NEAREST - FARTHEST),
      0,
    ]),
    lookAt(eye, to),
  );
}

/*
 * The card's painter: the same model, light and colours without WebGL, so that everybody gets the same card.
 * Three passes over triangles: what the sun sees, what the eye sees, then the light of each dot. It rests between rows,
 * and the street goes on moving.
 */
const SUN_MAP = 1024,
  FINER = 2,
  WORK_MS = 9,
  TONES = 4095; // dots of the picture are drawn FINER x FINER and mixed
const rest = () => new Promise(go => setTimeout(go));
function trianglesOf(things, parts) {
  const count =
      things.reduce((sum, { mesh, places }) => sum + (mesh.length / 10) * (places.length / 7), 0) +
      parts.reduce((sum, { thing }) => sum + thing.mesh.length / 10, 0),
    at = new Float32Array(count * 3),
    normal = new Float32Array(count * 3),
    uv = new Float32Array(count * 2),
    paint = new Uint8Array(count),
    lit = new Float32Array(count),
    shades = new Uint8Array(count);
  let k = 0;
  for (const { mesh, places, hasShade } of things)
    for (let p = 0; p < places.length; p += 7) {
      const [X, Y, Z, turn, size, coat, tall] = places.subarray(p, p + 7),
        c = Math.cos(turn),
        s = Math.sin(turn);
      if (Z < -40) continue;
      for (let i = 0; i < mesh.length; i += 10, k++) {
        const x = mesh[i] * size,
          y = mesh[i + 1] * size;
        at[k * 3] = x * c - y * s + X;
        at[k * 3 + 1] = x * s + y * c + Y;
        at[k * 3 + 2] = mesh[i + 2] * size * tall + Z;
        const a = mesh[i + 3],
          b = mesh[i + 4];
        normal[k * 3] = a * c - b * s;
        normal[k * 3 + 1] = a * s + b * c;
        normal[k * 3 + 2] = mesh[i + 5];
        paint[k] = mesh[i + 6] < 0 ? coat : mesh[i + 6];
        lit[k] = mesh[i + 7];
        uv[k * 2] = mesh[i + 8];
        uv[k * 2 + 1] = mesh[i + 9];
        shades[k] = hasShade;
      }
    }
  for (const {
    thing: { mesh, hasShade },
    pose: m,
    coat = 0,
  } of parts)
    for (let i = 0; i < mesh.length; i += 10, k++) {
      const x = mesh[i],
        y = mesh[i + 1],
        z = mesh[i + 2],
        a = mesh[i + 3],
        b = mesh[i + 4],
        c = mesh[i + 5];
      for (let r = 0; r < 3; r++) {
        at[k * 3 + r] = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r];
        normal[k * 3 + r] = m[r] * a + m[4 + r] * b + m[8 + r] * c;
      }
      paint[k] = mesh[i + 6] < 0 ? coat : mesh[i + 6];
      shades[k] = hasShade;
    }
  return { count: k, at, normal, uv, paint, lit, shades };
}
async function raster({ count, at, shades }, m, w, h, only, breathe) {
  // the nearest triangle at each dot; a triangle that passes the eye is cut there
  const depth = new Float32Array(w * h).fill(Infinity),
    which = new Int32Array(w * h).fill(-1),
    corner = new Float32Array(12);
  const draw = (a, b, c, id) => {
    // corners: x, y, depth on the picture
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!area) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)),
      x1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5)),
      y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)),
      y1 = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
    const e0x = (b[1] - c[1]) / area,
      e0y = (c[0] - b[0]) / area,
      e1x = (c[1] - a[1]) / area,
      e1y = (a[0] - c[0]) / area,
      zx = e0x * (a[2] - c[2]) + e1x * (b[2] - c[2]);
    for (let y = y0; y <= y1; y++) {
      let l0 = e0x * (x0 + 0.5 - c[0]) + e0y * (y + 0.5 - c[1]),
        l1 = e1x * (x0 + 0.5 - c[0]) + e1y * (y + 0.5 - c[1]),
        z = c[2] + l0 * (a[2] - c[2]) + l1 * (b[2] - c[2]);
      for (let x = x0, i = y * w + x0; x <= x1; x++, i++, l0 += e0x, l1 += e1x, z += zx)
        if (l0 >= 0 && l1 >= 0 && l0 + l1 <= 1 && z < depth[i]) {
          depth[i] = z;
          which[i] = id;
        }
    }
  };
  const seen = ([X, Y, Z, W]) => [((X / W + 1) / 2) * w, ((1 - Y / W) / 2) * h, Z / W];
  for (let i = 0; i < count; i += 3) {
    if (only && !shades[i]) continue;
    if (i % 3000 === 0) await breathe();
    let near = 0;
    for (let v = 0; v < 3; v++) {
      const x = at[(i + v) * 3],
        y = at[(i + v) * 3 + 1],
        z = at[(i + v) * 3 + 2];
      for (let r = 0; r < 4; r++) corner[v * 4 + r] = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r];
      if (corner[v * 4 + 2] < -corner[v * 4 + 3]) near++;
    }
    if (near === 3) continue;
    const p = [0, 4, 8].map(v => Array.from(corner.subarray(v, v + 4)));
    if (!near) {
      draw(...p.map(seen), i);
      continue;
    }
    const kept = p
      .flatMap((a, v) => {
        const b = p[(v + 1) % 3],
          da = a[2] + a[3],
          db = b[2] + b[3],
          cross = da * db < 0 ? [a.map((n, r) => n + ((b[r] - n) * da) / (da - db))] : [];
        return da >= 0 ? [a, ...cross] : cross;
      })
      .map(seen);
    for (let v = 2; v < kept.length; v++) draw(kept[0], kept[v - 1], kept[v], i);
  }
  return { depth, which };
}
const linear = value => value ** 2.2,
  skyOf = () => ['--sky', '--sky-low'].map(name => rgb(name));
/* Draws a scene into `pen`, `w` x `h` dots. */
async function paintScene(pen, scene, sheet, view, w, h) {
  let since = performance.now();
  const breathe = async () => {
    if (performance.now() - since > WORK_MS) {
      await rest();
      since = performance.now();
    }
  };
  const palette = readPalette(),
    paints = palette.paints.map(linear),
    W = w * FINER,
    H = h * FINER,
    m = matrixOf(view, w, h),
    light = lightAt(0),
    model = trianglesOf(scene.things, scene.people(BUILT)),
    { at, normal, uv, paint, lit } = model,
    letters = sheet.getContext('2d').getImageData(0, 0, SHEET, SHEET).data;
  const sunny = await raster(model, light, SUN_MAP, SUN_MAP, true, breathe),
    { which } = await raster(model, m, W, H, false, breathe),
    [high, low] = skyOf(),
    image = pen.createImageData(w, h),
    tones = Float64Array.from({ length: 256 }, (_, i) => linear(i / 255)),
    DOOR = ink(OWN_ACCENT),
    [ART, GLASS, LAMP, FAR_OFF] = ['art', 'glass', 'lamp', 'far'].map(ink),
    { night, sun, sky } = palette,
    room = scene.rooms[0] ?? [FAR_AWAY, FAR_AWAY],
    dot = [0, 0, 0];
  const p = new Float64Array(9),
    out = new Uint8ClampedArray(TONES + 1).map((_, i) => (i / TONES) ** (1 / 2.2) * 255 + 0.5),
    own = new Float64Array(3),
    [r0, r1] = room,
    amber = [1, 0.86, 0.62],
    warm = [0.3, 0.27, 0.24],
    fall = [1, 0.7, 0.34],
    glow = [1.1, 0.73, 0.26],
    bulb = [1.4, 1.15, 0.63];
  let last = -1,
    a = 0,
    b = 0,
    c = 0;
  const back = (v, k) => {
    const X = at[k],
      Y = at[k + 1],
      Z = at[k + 2],
      q = 1 / (m[3] * X + m[7] * Y + m[11] * Z + m[15]);
    p[v] = (((m[0] * X + m[4] * Y + m[8] * Z + m[12]) * q + 1) / 2) * W;
    p[v + 1] = ((1 - (m[1] * X + m[5] * Y + m[9] * Z + m[13]) * q) / 2) * H;
    p[v + 2] = q;
  };
  const isSunny = (x, y, z) => (x < 0 || y < 0 || x >= SUN_MAP || y >= SUN_MAP || sunny.depth[(y | 0) * SUN_MAP + (x | 0)] >= z ? 0.25 : 0);
  const shine = (id, u, v) => {
    // the light of the triangle `id` at a place of the picture, into `dot`
    if (id !== last) {
      last = id;
      a = id * 3;
      b = a + 3;
      c = a + 6;
      back(0, a);
      back(3, b);
      back(6, c);
    }
    let l0 = ((p[3] - u) * (p[7] - v) - (p[4] - v) * (p[6] - u)) * p[2],
      l1 = ((p[6] - u) * (p[1] - v) - (p[7] - v) * (p[0] - u)) * p[5];
    const l2 = ((p[0] - u) * (p[4] - v) - (p[1] - v) * (p[3] - u)) * p[8],
      all = l0 + l1 + l2;
    l0 /= all;
    l1 /= all;
    const l = 1 - l0 - l1;
    const X = at[a] * l0 + at[b] * l1 + at[c] * l,
      Y = at[a + 1] * l0 + at[b + 1] * l1 + at[c + 1] * l,
      Z = at[a + 2] * l0 + at[b + 2] * l1 + at[c + 2] * l;
    let nx = normal[a] * l0 + normal[b] * l1 + normal[c] * l,
      ny = normal[a + 1] * l0 + normal[b + 1] * l1 + normal[c + 1] * l,
      nz = normal[a + 2] * l0 + normal[b + 2] * l1 + normal[c + 2] * l;
    const long = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    nx *= long;
    ny *= long;
    nz *= long;
    let from = paint[id] * 3,
      isArt = paint[id] === ART,
      k = 0;
    if (isArt) {
      k =
        (Math.min(SHEET - 1, Math.max(0, ((uv[id * 2 + 1] * l0 + uv[id * 2 + 3] * l1 + uv[id * 2 + 5] * l) * SHEET) | 0)) * SHEET +
          Math.min(SHEET - 1, Math.max(0, ((uv[id * 2] * l0 + uv[id * 2 + 2] * l1 + uv[id * 2 + 4] * l) * SHEET) | 0))) *
        4;
      if (letters[k + 3] < 128) {
        isArt = false;
        from = DOOR * 3;
      }
    } // round the 福 lies the door
    for (let n = 0; n < 3; n++) own[n] = isArt ? tones[letters[k + n]] : paints[from + n];
    const color = from / 3;
    if (color === GLASS && !isArt && night > 0.5) {
      for (let n = 0; n < 3; n++) dot[n] = lit[id] > 0.5 ? glow[n] : own[n] * 0.35;
      return;
    }
    if (color === LAMP && night > 0.5) {
      for (let n = 0; n < 3; n++) dot[n] = bulb[n];
      return;
    }
    if (X > r0 && X < r1 && Y > ROOM.back - 0.01 && Y < ROOM.front - 0.07 && Z > FLOOR - 0.01 && Z < ROOM.top + 0.01) {
      const bright = (nz < -0.5 ? 0.6 : 0.92 + 0.2 * nz) * (1 + 0.5 * night);
      for (let n = 0; n < 3; n++) dot[n] = isArt ? own[n] : own[n] * amber[n] * bright;
    } else {
      const slope = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
      let open = 1;
      if (slope && color !== FAR_OFF) {
        const x = ((light[0] * X + light[4] * Y + light[8] * Z + light[12] + 1) / 2) * SUN_MAP,
          y = ((1 - light[1] * X - light[5] * Y - light[9] * Z - light[13]) / 2) * SUN_MAP,
          z = light[2] * X + light[6] * Y + light[10] * Z + light[14] - 0.003 - 0.008 * (1 - slope);
        open = isSunny(x - 0.6, y - 0.2, z) + isSunny(x + 0.2, y - 0.6, z) + isSunny(x + 0.6, y + 0.2, z) + isSunny(x - 0.2, y + 0.6, z);
      }
      const e = Math.min(1, Math.max(0, (Z + (nz > 0.9 ? 1.4 : 0)) / 1.4)),
        dim = 0.66 * (0.74 + 0.26 * e * e * (3 - 2 * e)),
        k = nz * 0.5 + 0.5,
        sunshine = slope * open * (0.8 - 0.5 * night),
        far = X - Math.max(r0, Math.min(r1, X)),
        spill =
          night > 0.5 && Y > ROOM.front
            ? (0.9 * Math.max(0, 0.5 + ny * 0.3)) / (1 + 0.5 * (far * far + (Y - ROOM.front) ** 2 + Math.max(0, Z - ROOM.top) ** 2))
            : 0;
      for (let n = 0; n < 3; n++) dot[n] = own[n] * ((warm[n] * (1 - k) + sky[n] * k) * dim + sun[n] * sunshine + fall[n] * spill);
    }
    if (color === GLASS) for (let n = 0; n < 3; n++) dot[n] = dot[n] * 0.84 + 0.16;
    if (isArt) for (let n = 0; n < 3; n++) dot[n] = Math.max(dot[n], own[n] * (0.75 - 0.13 * night));
  };
  for (let y = 0; y < h; y++) {
    if (y % 8 === 0) await breathe();
    const top = y * FINER * W,
      up = Math.min(1, y / h / 0.62),
      air = [0, 1, 2].map(n => (high[n] + (low[n] - high[n]) * up) * 255);
    for (let x = 0; x < w; x++) {
      const u = x * FINER,
        i0 = which[top + u],
        i1 = which[top + u + 1],
        i2 = which[top + W + u],
        i3 = which[top + W + u + 1],
        i = (y * w + x) * 4;
      image.data[i + 3] = 255;
      if (i0 === i1 && i0 === i2 && i0 === i3 && !(i0 >= 0 && paint[i0] === ART)) {
        if (i0 < 0) {
          for (let n = 0; n < 3; n++) image.data[i + n] = air[n];
          continue;
        }
        shine(i0, u + 1, y * FINER + 1);
        for (let n = 0; n < 3; n++) image.data[i + n] = out[(Math.min(1, dot[n]) * TONES) | 0];
        continue;
      } // nothing ends inside most dots: one look is enough
      let red = 0,
        green = 0,
        blue = 0;
      for (let k = 0; k < 4; k++) {
        const id = k === 0 ? i0 : k === 1 ? i1 : k === 2 ? i2 : i3;
        if (id < 0) {
          red += air[0];
          green += air[1];
          blue += air[2];
          continue;
        }
        shine(id, u + (k & 1) + 0.5, y * FINER + (k >> 1) + 0.5);
        red += out[(Math.min(1, dot[0]) * TONES) | 0];
        green += out[(Math.min(1, dot[1]) * TONES) | 0];
        blue += out[(Math.min(1, dot[2]) * TONES) | 0];
      }
      image.data[i] = red / 4;
      image.data[i + 1] = green / 4;
      image.data[i + 2] = blue / 4;
    }
  }
  pen.putImageData(image, 0, 0);
}

/* ---------- The cards: 3 : 4, as an <img> that a long press keeps ---------- */
const CARD = [1080, 1440],
  VIEW_TALL = 1120,
  KEPT = 0.9; // pixels; the quality of the JPEG
const CARD_SIDE = 64,
  LINE_LETTER = 42,
  TOWN_LETTER = 34,
  FOOT_LETTER = 26; // pixels
/* How many wide letters have room in the line under the name, and between the town's name and what stands at the right of the foot. */
const LINE_ROOM = Math.floor((CARD[0] - CARD_SIDE * 2) / LINE_LETTER),
  FOOT_ROOM = Math.floor((CARD[0] - (CARD_SIDE + lengthOf(copy.town) * TOWN_LETTER + FOOT_LETTER) * 2) / FOOT_LETTER);
const asPicture = pen => pen.canvas.toDataURL('image/jpeg', KEPT);
function cardFoot(pen, face, ink2, y, middle) {
  pen.fillStyle = ink2;
  pen.font = `900 ${TOWN_LETTER}px ${face}`;
  pen.textAlign = 'left';
  pen.fillText(copy.town, CARD_SIDE, y);
  pen.textAlign = 'right';
  pen.font = `500 ${FOOT_LETTER}px ${face}`;
  pen.fillText(copy.madeWith, CARD[0] - CARD_SIDE, y);
  if (middle) {
    pen.textAlign = 'center';
    pen.fillText(middle, CARD[0] / 2, y);
  }
  pen.textAlign = 'center';
}
async function shopCard(shop, sheet, lead) {
  const pen = penOf(...CARD),
    scene = sceneOf(shop, lead),
    [w, h] = CARD,
    face = pageFace(),
    now = new Date(),
    tall = topOf(shop.look) + (shop.look.roof === 1 ? 2.85 : shop.look.roof === 2 ? 3.1 : 2.25),
    u = Math.min(112, (VIEW_TALL - 60) / (tall + 2.2));
  for (const move of scene.moves) move(BUILT, true);
  await paintScene(pen, scene, sheet, { u, x: w / 2, y: VIEW_TALL - 2.2 * u, yaw: 0.13 * shop.look.door }, w, VIEW_TALL);
  pen.fillStyle = '#fffaf0';
  pen.beginPath();
  pen.roundRect(0, VIEW_TALL - 40, w, h, [40, 40, 0, 0]);
  pen.fill();
  pen.fillStyle = '#1d2b4f';
  write(pen, rowsOf(shop.name), 64, VIEW_TALL - 16, w - 128, 176, FACE, 104);
  pen.font = `900 ${LINE_LETTER}px ${face}`;
  pen.fillStyle = '#4a5674';
  pen.fillText(shop.line, w / 2, VIEW_TALL + 206);
  cardFoot(pen, face, '#6b7690', h - 46, fill(shop.made, { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }));
  return asPicture(pen);
}
const loaded = async src => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
};
const SCENE_TALL = 760,
  PRINT = { x: 826, y: 832, wide: 430, tall: 300, tilt: 0.055, edge: 14 }; // the act's moment fills the top; the work lies half on it like a print, whole, no larger than `wide` and `tall`
function covering(pen, img, x, y, w, h) {
  const k = Math.max(w / img.width, h / img.height);
  pen.drawImage(img, (img.width - w / k) / 2, (img.height - h / k) * 0.3, w / k, h / k, x, y, w, h);
}
/* The big screen of an act that made a number, as `.made .sum` in stage.css lays it out, at twice its size. */
const SUM_SCREEN = { wide: 1248, tall: 644, side: 32, number: { y: 101, tall: 354, letters: 316 }, line: { y: 456, tall: 68, letters: 60 } };
function sumScreen({ text, line, is_loss }, face) {
  const { wide, tall, side, number, line: under } = SUM_SCREEN,
    pen = penOf(wide, tall);
  pen.fillStyle = '#fbfaf5';
  pen.fillRect(0, 0, wide, tall);
  pen.fillStyle = is_loss ? '#d8402f' : '#1d2b4f';
  write(pen, [text], side, number.y, wide - side * 2, number.tall, face, number.letters);
  pen.fillStyle = '#1d2b4f';
  write(pen, [line], side, under.y, wide - side * 2, under.tall, face, under.letters);
  return pen.canvas;
}
/* What the act made: a picture, a number, or in half a shop nothing yet. */
async function workOf({ picture, sum }, face) {
  if (picture) return loaded(picture);
  return sum ? sumScreen(sum, face) : null;
}
async function actCard({ question, answer }, { scene, picture, sum }) {
  const pen = penOf(...CARD),
    [w, h] = CARD,
    face = pageFace(),
    [moment, work] = await Promise.all([scene ? loaded(scene) : null, workOf({ picture, sum }, face)]),
    [top, print] = scene ? [moment, work] : [work, null]; // an act without a moment of its own shows its work there
  pen.fillStyle = '#2456c7';
  pen.fillRect(0, 0, w, h);
  if (top) covering(pen, top, 0, 0, w, SCENE_TALL);
  if (print) {
    const { x, y, tilt, edge } = PRINT,
      k = Math.min(PRINT.wide / print.width, PRINT.tall / print.height),
      wide = print.width * k,
      tall = print.height * k;
    pen.save();
    pen.translate(x, y);
    pen.rotate(tilt);
    pen.shadowColor = 'rgb(10 16 38 / .45)';
    pen.shadowBlur = 34;
    pen.shadowOffsetY = 12;
    pen.fillStyle = '#ffffff';
    pen.fillRect(-wide / 2 - edge, -tall / 2 - edge, wide + edge * 2, tall + edge * 2);
    pen.shadowColor = 'transparent';
    pen.drawImage(print, -wide / 2, -tall / 2, wide, tall);
    pen.restore();
  }
  const rows = question.split('\n');
  pen.fillStyle = '#ffffff';
  pen.textAlign = 'left';
  pen.textBaseline = 'middle';
  let size = 104;
  const font = () => {
    pen.font = `900 ${size}px ${face}`;
  };
  font();
  size = Math.floor(size * Math.min(1, 510 / Math.max(...rows.map(row => pen.measureText(row).width))));
  font();
  rows.forEach((row, i) => pen.fillText(row, 60, 930 + (i - (rows.length - 1) / 2) * size * 1.24));
  pen.fillStyle = '#ffc53d';
  pen.textAlign = 'center';
  write(pen, answer.split(/(?<=，)/), 56, 1096, w - 112, 220, face, 76);
  cardFoot(pen, face, '#dbe6ff', h - 56);
  return asPicture(pen);
}

export { BUILT, CARD, FOOT_ROOM, LINE_ROOM, SPEAKS, VIEW_TALL, actCard, asPicture, loaded, matrixOf, sceneOf, shiningOn, shopCard };
