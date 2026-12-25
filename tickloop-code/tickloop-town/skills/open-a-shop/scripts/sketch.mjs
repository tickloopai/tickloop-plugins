// A sheet of every beat of an act, without a browser: node sketch.mjs <folder of a shop> <act> <picture> [phone|wide|card] [--only <beat,beat>] [--at .8]
// card: the one picture the act names in its `card`, without words; it belongs into the shop as cards/<act>.webp
import { BAR } from '../stage/buildings.mjs';
import { clausesOf } from '../stage/clauses.mjs';
import { eyeOf, HUD_HIGH, kindOf, PLAY_BAR } from '../stage/place.mjs';
import { metronomeAt } from '../stage/stage.mjs';
import { move, shopNear } from '../stage/street.mjs';
import { box, Canvas, fitted, ink, line, save, sheet } from './draw.mjs';
import { lengthOf, lettered } from './paper.mjs';
import { option, shopIn, standing } from './shop.mjs';

const words = process.argv.slice(2), only = option(words, '--only')?.split(','), part = +(option(words, '--at') ?? 0.8), [folder, id, to, shape = 'phone'] = words;
/** Pixels: the window, how many beats side by side, how wide each, the letters of a line, of `large` words and of a question on the whole picture, and how far down large words stand. */
const SHAPES = { phone: { W: 390, H: 800, across: 6, wide: 300, letters: 22, large: 46, question: 35, down: 0.62 }, wide: { W: 1280, H: 756, across: 4, wide: 560, letters: 27, large: 66, question: 58, down: 0.66 }, card: { W: 1290, H: 850 } };
const CARD = [210, 90, 1080, 760]; // the part of its window that is kept: what the page's own keys would cover is left out
const NOTE_UP = 76, NEAR = 20, FIRST_MOMENT = 15; // pixels; units: nearer than this no big screens and no cars; seconds the street has been alive
if (!to || !SHAPES[shape]) throw new Error('node sketch.mjs <folder of a shop> <act> <picture> [phone|wide|card] [--only <beat,beat>] [--at .8]');

const { shop, street } = shopIn(folder), at = shop.acts.findIndex(act => act.id === id), { W, H, across, wide, letters, large, question, down } = SHAPES[shape], isCard = shape === 'card';
if (at < 0) throw new Error(`no act "${id}" in ${shop.id}; there are ${shop.acts.map(act => act.id).join(', ')}`);
const { plan, built } = standing(street), lot = street.lots[at], { act } = lot, shopInView = shopNear(lot), stage = built.stages[lot.id], works = (await lettered(built.sheet))();

const STAYS = /[，。？！、：；」）…]/; // begins no row
/** A rounded plate with words, its middle at x and its top at y, whole within the window. */
function plate(text, x, y, size, back, front, limit = W - 24) {
  return plateOf(rowsOf([...text], Math.max(1, Math.floor((limit - 28) / size))), x, y, size, back, front);
}
/** Rows of at most `each` letters, broken only between the pieces. */
function rowsOf(pieces, each) {
  const rows = [''];
  for (const piece of pieces) lengthOf(rows.at(-1) + piece) > each && rows.at(-1) && !STAYS.test(piece[0]) ? rows.push(piece) : (rows[rows.length - 1] += piece);
  return rows;
}
function plateOf(rows, x, y, size, back, front) {
  const broad = Math.max(...rows.map(lengthOf)) * size + 28, high = rows.length * size * 1.35 + 18, left = Math.min(W - 12 - broad, Math.max(12, x - broad / 2));
  return box(left, y, broad, high, back, 16) + rows.map((row, i) => line(row, left + 14, y + 9 + i * size * 1.35, size, front)).join('');
}
/** The telephone's screen as the whole picture: the question to the right, broken between its clauses, a long clause between its words. */
function askedLarge(words) {
  const each = Math.floor((Math.min(1080, W * 0.84) - 28) / question), clauses = clausesOf(words).flatMap(clause => (lengthOf(clause.join('')) > each ? clause : [clause.join('')]));
  const rows = rowsOf(clauses, each);
  return box(0, 0, W, H, '#f4f6fb') + plateOf(rows, W, (H - rows.length * question * 1.35) / 2, question, '#2f5fd0', '#ffffff');
}
/** What the page lays over the picture. */
function overlay(beat, t, canvas) {
  const asked = stage.asksAt(t), bar = PLAY_BAR[kindOf(W, H)], shade = 'rgba(18,26,54,.28)', pieces = [box(0, 0, W, HUD_HIGH - 6, shade), box(0, H - bar + 8, W, bar - 8, shade)]; // where the page's own keys lie
  if (asked?.isWhole) return askedLarge(asked.words) + pieces.join('');
  const corners = ({ s, y, z, w }, tall) => [canvas.onScreen([-(s - w / 2), y, z + tall]), canvas.onScreen([-(s + w / 2), y, z])];
  const mark = stage.markAt(t), caption = beat.answer ?? beat.note;
  if (mark?.k > 0) {
    const [[l, top], [r, low]] = corners(mark.at, mark.tall), [x, y, w, h] = mark.part;
    const part = `M${l + (r - l) * x} ${top + (low - top) * y}h${(r - l) * w}v${(low - top) * h}h${(l - r) * w}z`;
    if (!mark.isLight) pieces.push(`<path d="M${l} ${top}H${r}V${low}H${l}z${part}" fill="rgba(18,26,54,.66)" fill-rule="evenodd"/>`);
    pieces.push(`<path d="${part}" fill="none" stroke="#ffc53d" stroke-width="5"/>`);
  }
  if (asked) {
    const [[l, top], [r, low]] = corners(asked.at, asked.tall), broad = r - l;
    pieces.push(box(l, top, broad, low - top, '#f4f6fb'), plate(asked.words, (l + r) / 2, top + broad * 0.26, broad * 0.095, '#2f5fd0', '#ffffff', broad * 0.86));
  }
  if (beat.say) {
    const [who, text] = beat.say, head = stage.headOf(who, t);
    if (head) {
      const [x, y] = canvas.onScreen([-head[0], head[1], head[2]]), high = letters * 1.35 + 20;
      const top = Math.max(HUD_HIGH, beat.under ? y + high * 3 : y - high - 14), name = stage.labelOf(who, beat);
      pieces.push(plate(text, x, top, letters, '#ffffff', '#1d2b4f'));
      if (name) pieces.push(plate(name, x, top - letters * 1.2, letters * 0.7, '#2456c7', '#ffffff'));
    } else pieces.push(plate(`${stage.calledOf(who)}：${text}`, W * 0.62, HUD_HIGH + 4, letters, '#2a2447', '#ffffff'));
  }
  if (caption && beat.large) {
    const rows = rowsOf([...caption], Math.floor((W - 90) / large));
    pieces.push(plateOf(rows, W / 2, H * down - (rows.length * large * 1.35) / 2, large, '#ffffff', '#1d2b4f'));
  } else if (caption) {
    const rows = Math.ceil((lengthOf(caption) * letters) / (W - 52));
    pieces.push(plate(caption, W / 2, H - NOTE_UP - letters * 1.35 * rows - 18, letters, '#ffffff', '#1d2b4f'));
  }
  return pieces.join('');
}
function drawn(beat, share) {
  const t = beat.start + beat.seconds * share, view = stage.view(t, W, H), { inside } = beat, isNear = view.far < NEAR, isDark = beat.dark !== undefined && t - beat.start >= beat.dark, eye = eyeOf(view);
  const canvas = new Canvas(W, H, stage.hourAt(t), { rooms: isDark ? [] : built.rooms.map(([, left, right]) => [left, right]) });
  canvas.camera(view);
  move(built, plan.name[kindOf(W, H)], FIRST_MOMENT + t, FIRST_MOMENT + t, { isNear, isUpright: W < H, isClose: isNear && !beat.crowd, looksOut: Math.cos(view.yaw) < 0, hasAct: !beat.crowd, inside, shop: shopInView });
  for (const thing of built.things) canvas.drawThing(thing, works);
  const before = street.lots.slice(0, at).filter(({ id }) => id !== inside && (!(id in built.shops) || id === shopInView)).flatMap(({ id }) => built.stages[id]?.scenery(built.stages[id].lasts, true) ?? []);
  const metronome = inside ? metronomeAt(built.insides[inside].s + BAR.metronome, BAR.y + 0.32, BAR.high + 0.07, 0.62, stage.swingAt(t)) : [];
  for (const { thing, pose, coat } of [...before, ...metronome, ...stage.parts(t, FIRST_MOMENT + t, eye, true, [])]) canvas.draw(thing.mesh, pose, works, coat);
  return isCard ? fitted(canvas.picture(), CARD, CARD[2], CARD[3]) : ink(canvas.picture(), overlay(beat, t, canvas));
}

if (isCard) {
  save(to, drawn(stage.beats.find(({ name }) => name === act.card.beat), act.card.part));
  console.log(`${to}: the card of ${id}`);
} else {
  const beats = stage.beats.filter(({ name }) => !only || only.includes(name));
  if (!beats.length) throw new Error(`no beat ${only.join(', ')}; there are ${stage.beats.map(({ name }) => name).join(', ')}`);
  save(to, sheet(beats.map(beat => drawn(beat, part)), { across: Math.min(across, beats.length), wide, names: beats.map(({ name, seconds }) => `${name} ${seconds}s`), title: 'a sketch: no shadows' }));
  console.log(`${to}: ${beats.length} beats, the act lasts ${stage.lasts.toFixed(1)} s`);
}
