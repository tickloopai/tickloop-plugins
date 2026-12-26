import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import format from '../format.json' with { type: 'json' };
import { FOOT_ROOM, LINE_ROOM } from './mine-card.mjs';
import { SPEECH_LETTERS, lengthOf } from './mine-words.mjs';
import { NAMES } from './names.mjs';
import { MOVE_NEEDS, ROWS, THING_NEEDS } from './needs.mjs';
import register from './people.json' with { type: 'json' };
import { sizeOfWebp } from './picture-size.mjs';
import { blanksIn, fill } from './question.mjs';
import { askerOf, nameOf } from './story.mjs';

const AI_IN_A_RECORD = 'AI';
const LEFT_OUT = '……';
const PUNCTUATION = /[…，。？！、\s]/g;
const PUNCTUATION_AT_THE_ENDS = /^[，。？！]+|[，。？！]+$/g;
const LOOKS = ['ahead', 'phone', 'down', 'up', 'reader'];
const PHONE_IN_HAND = 'phone';
const PHONE_SCREEN = 'screen';
/** Decimal seconds do not add up exactly. */
const SECONDS_ROUNDING = 1e-6;

function refuse(where, why) {
  throw new Error(`${where}: ${why}`);
}
function refuseUnless(isGood, where, why) {
  if (!isGood) refuse(where, why);
}
/** What a whole shop has: half a shop, which is read with a list for `missing`, is told what it lacks. */
function askFor(isThere, where, why, missing) {
  if (isThere) return;
  if (!missing) refuse(where, why);
  missing.push(`${where}: ${why}`);
}

// What a field may hold: each takes the value and where it stands, and refuses what does not fit.
const text = ({ least = 1, most = Infinity } = {}) => (value, where) => {
  refuseUnless(typeof value === 'string', where, 'is not text');
  const letters = [...value].length;
  refuseUnless(letters >= least && letters <= most, where, `has ${letters} letters, not ${least} to ${most}`);
};
const like = (pattern, what) => (value, where) => refuseUnless(typeof value === 'string' && pattern.test(value), where, `"${value}" is not ${what}`);
const oneOf = names => (value, where) => refuseUnless(names.includes(value), where, `unknown name "${value}"; there are ${names.join(', ')}`);
const number = (value, where) => refuseUnless(typeof value === 'number', where, 'is not a number');
/** A length, a size or a time: nothing of it is nothing to see. */
const measure = (value, where) => {
  number(value, where);
  refuseUnless(value > 0, where, `${value} is not more than 0`);
};
const flag = (value, where) => refuseUnless(typeof value === 'boolean', where, 'is not true or false');
const list = (item, { least = 0, most = Infinity } = {}) => (value, where) => {
  refuseUnless(Array.isArray(value), where, 'is not a list');
  refuseUnless(value.length >= least && value.length <= most, where, `has ${value.length} entries, not ${least} to ${most}`);
  value.forEach((one, i) => item(one, `${where}[${i}]`));
};
const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
const map = item => (value, where) => {
  refuseUnless(isObject(value), where, 'is not an object');
  for (const [name, one] of Object.entries(value)) item(one, `${where}.${name}`);
};
const fields = (needed, optional = {}) => (value, where) => {
  refuseUnless(isObject(value), where, 'is not an object');
  for (const name of Object.keys(needed)) refuseUnless(name in value, where, `has no "${name}"`);
  for (const [name, one] of Object.entries(value)) {
    const field = Object.hasOwn(needed, name) ? needed[name] : Object.hasOwn(optional, name) ? optional[name] : refuse(where, `unknown field "${name}"`);
    field(one, `${where}.${name}`);
  }
};
const textOr = other => (value, where) => (typeof value === 'string' ? text() : other)(value, where);

const id = like(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'an id of small letters, digits and dashes');
const picture = like(/^(works|screens)\/[a-z0-9-]+\.webp$/, 'a WebP picture in works/ or screens/');
const paint = oneOf(NAMES.paints);
const place = numbers => list(number, { least: numbers, most: numbers });

const PERSON = fields(
  { tall: number, coat: paint, hair: paint, style: oneOf(NAMES.styles), build: oneOf(NAMES.builds) },
  { name: text(), scarf: paint, tie: paint, glasses: flag, moustache: flag, voice: fields({ pitch: number, pace: number, mouth: number, range: number, breath: number }) },
);
const BLANKS = map(text({ most: format.blank_letters }));
const IN_TWO_ROWS = like(/^[^\n]+\n[^\n]+$/, 'in two rows');
const COUPLET_LETTERS = 7;
/** The two sides of a door, and what stands over it. */
const COUPLET = (value, where) => {
  list(text(), { least: 3, most: 3 })(value, where);
  for (const side of value.slice(0, 2)) refuseUnless([...side].length === COUPLET_LETTERS, where, `"${side}" is not of ${COUPLET_LETTERS} letters`);
};
/** What the visitor's building says where the act asks about something else than a shop; what is left out speaks of a shop (`copy` in mine.json). */
const WORDS = fields({}, { title: text(), board: IN_TWO_ROWS, says: text(), sample: text(), again: text(), line: text(), made: text(), couplet: COUPLET });
const MINE = fields(
  { line: text(), hints: BLANKS, choices: list(BLANKS, { least: 3, most: 4 }), pick: text(), then: text(), sign: text(), go: text(), question: IN_TWO_ROWS, answer: text() },
  { trade: oneOf(NAMES.trades), about: text(), shop: oneOf(Object.keys(NAMES.buildings.shop)), mention: text(), words: WORDS },
);
const LOOK = fields({ building: oneOf(Object.keys(NAMES.buildings)), wall: paint, trim: paint });
const ACT = fields(
  { id, title: text({ most: format.title_letters }), state: text(), mine: MINE },
  {
    summary: text(format.summary_letters), work: like(/^https:\/\/[\w.-]+\/artifacts\/(f\/\w+\/)?[0-9A-Za-z]{22}$/, 'the address of an Artifact'),
    asks: text(), says: text({ most: format.says_letters }),
    case: like(/^[0-9A-Za-z]{22}$/, 'the id of a Case'), replay: like(/^https:\/\/[\w.-]+\/s\/\w+$/, 'the address of a Shared Link'),
    lead: id, look: LOOK, picture, sum: fields({ text: text(), line: text() }, { is_loss: flag }), pictures: map(picture), words: map(text()), sound: oneOf(NAMES.sounds),
  },
);
const SHOP = fields(
  {
    format: number, id, language: oneOf(format.languages), name: text(), trade: text(), line: text(), lead: id,
    look: LOOK, sound: oneOf(NAMES.sounds), acts: list(ACT, { least: 1 }),
  },
  { summary: text(format.summary_letters), cover: id, people: map(PERSON), backs: list(paint, { least: 5, most: 5 }), sample: flag, runs: flag, music: oneOf(NAMES.music) },
);

const STANDS = { turn: number, mood: oneOf(NAMES.moods), arms: oneOf(NAMES.arms), look: text(), holds: oneOf(NAMES.holds), wears: oneOf(NAMES.wears), sits: number };
const CAST_STEP = fields({}, { ...STANDS, after: number, over: number, jump: place(2), to: place(2), do: oneOf(NAMES.gestures), head: oneOf(NAMES.gestures) });
const HAND_OF = /^[a-z0-9-]+ (left|right)$/;
const HANDY = Object.keys(THING_NEEDS).filter(kind => THING_NEEDS[kind].may?.includes('hand')); // what can be taken and put down
const HAND = like(HAND_OF, 'the hand of somebody, such as "xiaohe left"');
const TURNS = { turn: number, nod: number, roll: number };
const PROP_STEP = fields({ do: oneOf(NAMES.moves) }, { after: number, over: number, to: place(3), by: number, tilt: number, arc: number, hand: HAND, ...TURNS });
const stepsOf = change => (Array.isArray(change) ? change : [change]);
const steps = step => (value, where) => stepsOf(value).forEach((one, i) => step(one, `${where}[${i}]`));
const AIM = { on: textOr(place(3)), high: measure, yaw: number, pitch: number, far: measure };
const FRAMING = { wide: measure, push: measure, lift: number, side: number, cut: flag, over: number, after: number, shake: number };
const SHOT_CHANGE = fields({}, { ...AIM, ...FRAMING });
const SHOT = fields(AIM, { ...FRAMING, phone: SHOT_CHANGE, yours: SHOT_CHANGE });
const SAY = (value, where) => {
  refuseUnless(Array.isArray(value) && value.length === 3, where, 'is not [who, words, mood]');
  [id, text(), oneOf(NAMES.spoken_moods)].forEach((field, i) => field(value[i], `${where}[${i}]`));
};
/** How full the shop's own music is: 0 is silence. */
const FULLNESS = (value, where) => refuseUnless([0, 1, 2, 3].includes(value), where, `${value} is not 0, 1, 2 or 3`);
const BEAT = fields({ name: text() }, {
  seconds: measure, shot: SHOT, then: SHOT, cue: list(oneOf(NAMES.cues)), say: SAY, quoted: flag,
  asks: textOr((value, where) => refuseUnless(value === true, where, 'is neither true nor text')), answer: text(), note: text(), seen: text(), mention: id,
  cast: map(steps(CAST_STEP)), props: map(steps(PROP_STEP)), mark: fields({ on: text(), part: place(4), after: number }, { light: flag }),
  hour: oneOf(NAMES.hours), tick: number, pace: number, crowd: flag, screen: oneOf(['on', 'off']), dark: number, inside: id,
  pay: number, days: number, daysAfter: number, shows: oneOf(['money', 'days']), under: oneOf(['collar', 'feet']), large: flag, small: flag, sun: measure, music: FULLNESS, room: oneOf(NAMES.rooms),
});
/** A row of a `tally`: the lettering before it, which may be none, and how many strokes. */
const row = (value, where) => refuseUnless(Array.isArray(value) && value.length === 2 && (value[0] === null || typeof value[0] === 'string') && Number.isInteger(value[1]), where, 'is not [lettering or null, strokes]');
/** The cups of one hour in a `bar`; `null` for an hour nobody counted. */
const cups = (value, where) => value === null || number(value, where);
const STAGING = fields(
  { hour: oneOf(NAMES.hours), card: fields({ beat: text(), part: number }), less: list(text(), { least: 3, most: 3 }), cast: map(fields({ at: place(2) }, { ...STANDS, gait: oneOf(['run']) })), beats: list(BEAT, { least: 1 }) },
  {
    music: FULLNESS, room: oneOf(NAMES.rooms), sun: measure, asker: id, called: map(text()), named: list(id), tick: number, pace: number, screen: oneOf(['on', 'off']), money: number, stands: id, beside: map(number),
    art: map((value, where) => (isObject(value) && 'from' in value ? fields({ from: picture }, { cut: place(4), wide: measure }) : fields({ text: text() }))(value, where)),
    props: map(fields({ kind: oneOf(NAMES.props), at: place(3) }, {
      what: oneOf(NAMES.dressing), art: textOr(list(text(), { least: 1 })), label: text(), wide: measure, tall: measure, size: measure, legs: number,
      frame: paint, paint, shown: flag, hour: number, shares: list(number), pick: number, many: measure, seed: number,
      ...TURNS, hand: HAND, lit: flag,
      rows: list(row), hours: list(cups), none: text(),
    })),
  },
);
/** The writer's proof, which may hold more than the check reads. */
const RECORD = (value, where) => {
  refuseUnless(Array.isArray(value.turns) && value.turns.length > 0, where, 'has no "turns"');
  value.turns.forEach((turn, i) => refuseUnless(typeof turn.who === 'string' && typeof turn.text === 'string', `${where}.turns[${i}]`, 'has no "who" and "text"'));
};

/**
 * Reads the shop in `directory`, each act with its `staging` and with the `lead` and the `look` of the shop where it has
 * none of its own, and refuses it with the place and the reason unless all of it is right. An `isOfficial` shop is one
 * the town shows: no sample, no rehearsed talk, no Shared Link. Half a shop is read too when it is given a list for what
 * is `missing`: what is there has to be right all the same.
 */
export function readShop(directory, { isOfficial = false, missing } = {}) {
  const shop = readJson(directory, 'shop.json'), at = `${basename(directory)}/shop.json`;
  refuseUnless(shop.format === format.version, at, `format ${shop.format} is not known here, only ${format.version}`);
  SHOP(shop, at);
  askFor('summary' in shop, at, 'has no "summary"', missing);
  refuseUnless(shop.id === basename(directory), at, `the id "${shop.id}" is not the name of its folder`);
  refuseUnless(!isOfficial || !shop.sample, at, 'a sample is never on the street');
  const ids = shop.acts.map(act => act.id);
  refuseUnless(new Set(ids).size === ids.length, at, `two acts with one id: ${ids.join(', ')}`);
  refuseUnless(shop.cover === undefined || ids.includes(shop.cover), at, `no act "${shop.cover}" for the cover`);
  for (const person of Object.keys(shop.people ?? {})) {
    id(person, `${at}.people`);
    refuseUnless(!Object.hasOwn(register, person), at, `"${person}" is somebody of the register`);
  }
  refuseUnless(isKnown(shop, shop.lead), at, `nobody is called "${shop.lead}"`);
  const acts = shop.acts.map(act => {
    const file = `acts/${act.id}.json`, staging = readJson(directory, file);
    STAGING(staging, `${shop.id}/${file}`);
    return { lead: shop.lead, look: shop.look, ...act, staging };
  });
  const whole = { ...shop, acts };
  for (const act of acts) {
    checkEntry(whole, act, directory, `${at}, act ${act.id}`, { isOfficial, missing });
    checkStaging(whole, act, directory, `${shop.id}/acts/${act.id}.json`, missing);
    const record = `records/${act.id}.json`;
    if (act.asks !== undefined && (!missing || hasFile(directory, record, at, missing))) checkQuotes(act, readJson(directory, record), `${shop.id}/records/${act.id}.json`, `${shop.id}/acts/${act.id}.json`, isOfficial);
  }
  return whole;
}

/** Whether half a shop has a file; without it, that it is missing is noted. */
function hasFile(directory, file, where, missing) {
  const isThere = existsSync(join(directory, file));
  askFor(isThere, where, `no file ${file}`, missing);
  return isThere;
}

function readJson(directory, file) {
  const path = join(directory, file);
  refuseUnless(existsSync(path), basename(directory), `no file ${file}`);
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${path}: ${error.message}`, { cause: error });
  }
}

const isKnown = (shop, person) => Object.hasOwn(shop.people ?? {}, person) || Object.hasOwn(register, person);

function checkEntry(shop, act, directory, at, { isOfficial, missing }) {
  const { building } = act.look, states = NAMES.buildings[building];
  refuseUnless(isKnown(shop, act.lead), at, `nobody is called "${act.lead}"`);
  oneOf(Object.keys(states))(act.state, `${at}.state`);
  for (const name of states[act.state].words) refuseUnless(act.words?.[name], at, `the state ${act.state} needs the words "${name}"`);
  for (const name of NAMES.signs.filter(sign => act.words?.[sign])) {
    refuseUnless(states[act.state].has_sign, at, `"${name}" is written on a sign, and the house "${building}" has none in the state ${act.state}`);
    IN_TWO_ROWS(act.words[name], `${at}.words.${name}`);
  }
  for (const name of Object.keys({ ...act.words, ...act.pictures })) refuseUnless(isArt(name), at, `nothing in the scene is called "${name}"`);
  for (const [name, words] of Object.entries(act.words ?? {})) if (!NAMES.signs.includes(name)) checkLettering(name, words, at);
  askFor('summary' in act, at, 'has no "summary"', missing);
  askFor('asks' in act || 'work' in act, at, 'stands on neither a talk ("asks") nor a "work"', missing);
  askFor(act.picture || act.sum, at, 'has neither a "picture" nor a "sum" for the big screen', missing);
  refuseUnless(!act.sum || building === 'shop', at, 'only a house of the kind "shop" shows a "sum"');
  const cutOut = Object.values(act.staging.art ?? {}).flatMap(art => art.from ?? []);
  for (const file of [act.picture ?? [], ...Object.values(act.pictures ?? {}), ...cutOut].flat()) refuseUnless(existsSync(join(directory, file)), at, `no picture ${file}`);
  const card = `cards/${act.id}.webp`;
  askFor(existsSync(join(directory, card)), at, `no picture ${card}`, missing);
  const [there, gone] = [true, false].map(is => Object.values(STILLS).map(pathOf => pathOf(act.id)).filter(path => existsSync(join(directory, path)) === is));
  refuseUnless(!there.length || !gone.length, at, `${there} stands without ${gone}`);
  if (act.asks === undefined) {
    for (const name of ['says', 'case', 'replay']) refuseUnless(!(name in act), at, `"${name}" belongs to an act on a talk, and there is no "asks"`);
  } else {
    refuseUnless(act.says, at, 'asks the AI and has no "says"');
    refuseUnless(!(act.case && act.replay), at, 'has a "case" and a "replay"; it plays one');
    refuseUnless(!isOfficial || !act.replay, at, 'the town plays a "case", not a "replay"');
  }
  checkMine(act.mine, `${at}.mine`);
}

const kindOfArt = name => name.split('-')[0];
/** Where the first moment of an act stands as a picture, for an upright window and for one as wide as high or wider. */
export const STILLS = { tall: act => `stills/${act}-tall.webp`, wide: act => `stills/${act}-wide.webp` };
/** The two paths, or `undefined` where the act was not photographed. `readShop` has seen that both are there or none. */
export function stillOf(directory, act) {
  const still = { tall: STILLS.tall(act.id), wide: STILLS.wide(act.id) };
  return existsSync(join(directory, still.tall)) ? still : undefined;
}

const isArt = name => NAMES.art.includes(kindOfArt(name));

function checkLettering(name, words, at) {
  const kind = kindOfArt(name), rows = words.split('\n').length;
  refuseUnless(Object.hasOwn(ROWS, kind), at, `"${name}" has words, and a "${kind}" shows a picture and cannot be written on`);
  const { least = 1, most = Infinity } = ROWS[kind];
  refuseUnless(rows >= least && rows <= most, at, `"${name}" has ${rows} ${rows === 1 ? 'row' : 'rows'}, and a "${kind}" is written in ${least} to ${most}`);
}

function checkCut(name, { from, cut: [x, y, wide, high] }, directory, at) {
  const size = sizeOfWebp(join(directory, from)) ?? refuse(at, `the art "${name}": ${from} is no WebP picture`);
  const isInside = x >= 0 && y >= 0 && wide > 0 && high > 0 && x + wide <= size[0] && y + high <= size[1];
  refuseUnless(isInside, at, `the art "${name}": the cut ${[x, y, wide, high].join(', ')} reaches out of ${from}, which is ${size.join(' x ')}`);
}

/** Whether `one` has every field its kind or its move needs, and none that is not read there. */
function checkNeeds(one, known, { needs = [], may = [] }, at, what) {
  for (const need of needs) {
    const choice = [need].flat();
    refuseUnless(choice.some(name => name in one), at, `${what} needs ${choice.map(name => `"${name}"`).join(' or ')}`);
  }
  const read = [...known, ...needs.flat(), ...may];
  for (const name of Object.keys(one)) refuseUnless(read.includes(name), at, `${what} has no use for "${name}"`);
}

function checkThing(name, prop, drawn, file) {
  const { kind, art } = prop, at = `${file}, the thing "${name}"`, needs = THING_NEEDS[kind], { pieces } = needs;
  checkNeeds(prop, ['kind', 'at', 'shown'], needs, at, `a "${kind}"`);
  if (art !== undefined) {
    refuseUnless(Array.isArray(art) === !!pieces, at, `the "art" of a "${kind}" is ${pieces ? 'a list of names' : 'one name'}`);
    if (pieces) list(text(), pieces)(art, `${at}, "art"`);
  }
  for (const wanted of [art ?? [], prop.label ?? [], prop.none ?? [], (prop.rows ?? []).flatMap(([lettering]) => lettering ?? [])].flat()) refuseUnless(Object.hasOwn(drawn, wanted), at, `shows "${wanted}", which is no art`);
  if (prop.shares) refuseUnless(prop.shares.length === art.length, at, `has ${prop.shares.length} "shares" for ${art.length} pieces of "art"`);
  refuseUnless(!prop.hours?.includes(null) || prop.none, at, 'has an hour nobody counted, and no "none" to write into it');
}

/** The longest day a card can bear. */
const LONGEST_DATE = { year: 2000, month: 12, day: 31 };
/** Only the date has blanks, and what stands in one row neither shrinks nor breaks. */
function checkWords(words, at) {
  for (const [name, said] of Object.entries(words)) {
    const [blank] = name === 'made' ? [] : blanksIn([said].flat().join('\n'));
    refuseUnless(blank === undefined, `${at}.${name}`, `has the blank "${blank}", and only "made" has blanks`);
  }
  const { says = '', line = '', made = '' } = words;
  for (const blank of blanksIn(made)) refuseUnless(Object.hasOwn(LONGEST_DATE, blank), `${at}.made`, `no blank "${blank}"`);
  for (const [name, said, room] of [['says', says, SPEECH_LETTERS], ['line', line, LINE_ROOM], ['made', fill(made, LONGEST_DATE), FOOT_ROOM]])
    refuseUnless(lengthOf(said) <= room, `${at}.${name}`, `is ${lengthOf(said)} letters wide, and ${room} have room`);
}

function checkMine(mine, at) {
  const blanks = blanksIn(mine.line), isWhole = given => blanks.length === Object.keys(given).length && blanks.every(name => Object.hasOwn(given, name));
  refuseUnless(blanks.length > 0, at, 'the line has no blank');
  refuseUnless(isWhole(mine.hints), at, `the hints are not for the blanks ${blanks.join(', ')}`);
  mine.choices.forEach((choice, i) => refuseUnless(isWhole(choice), `${at}.choices[${i}]`, `is not for the blanks ${blanks.join(', ')}`));
  refuseUnless(blanks.includes(mine.pick), at, `no blank "${mine.pick}" to pick by`);
  for (const [name, known] of [['sign', blanks], ['about', blanks], ['mention', ['name']]]) {
    for (const blank of blanksIn(mine[name] ?? '')) refuseUnless(known.includes(blank), `${at}.${name}`, `no blank "${blank}"`);
  }
  checkWords(mine.words ?? {}, `${at}.words`);
}

function checkStaging(shop, act, directory, file, missing) {
  const { staging } = act, { beats, cast, props = {}, art = {} } = staging;
  const names = beats.map(beat => beat.name), beatAt = beat => `${file}, beat ${beat.name}`;
  refuseUnless(new Set(names).size === names.length, file, 'two beats with one name');
  refuseUnless(names.includes(staging.card.beat), file, `no beat "${staging.card.beat}" for the card`);
  for (const name of staging.less) {
    const beat = beats.find(one => one.name === name) ?? refuse(file, `no beat "${name}" for less motion`);
    refuseUnless(!beat.mention, beatAt(beat), 'tells the act without motion, and is there only for a visitor who has a shop');
    askFor(beat.seen, beatAt(beat), 'tells the act without motion and has no "seen"', missing);
  }
  for (const person of Object.keys(cast)) refuseUnless(isKnown(shop, person), file, `nobody is called "${person}"`);
  for (const person of staging.named ?? []) refuseUnless(Object.hasOwn(cast, person) && nameOf(shop, act, person), file, `"${person}" is "named" and does not stand here with a name`);
  for (const [name, piece] of Object.entries(art)) {
    refuseUnless(piece.cut || isArt(name), file, `the art "${name}" is of no known kind`);
    if (piece.text) checkLettering(name, piece.text, file);
    if (piece.cut) checkCut(name, piece, directory, file);
  }
  const drawn = { ...art, ...act.words, ...act.pictures };
  for (const [name, prop] of Object.entries(props)) checkThing(name, prop, drawn, file);
  checkWall(shop, act, file);
  checkTicking(staging, file);
  for (const [one, at] of [[staging, file], ...beats.map(beat => [beat, beatAt(beat)])]) refuseUnless(!one.music || shop.music, at, 'says how full the "music" is, and the shop has none');
  for (const beat of beats) refuseUnless(beat.sun === undefined || staging.sun !== undefined, beatAt(beat), 'moves the "sun", and the act does not say where it stands');
  for (const [one, at] of shop.music ? [[staging, file], ...beats.map(beat => [beat, beatAt(beat)])] : []) refuseUnless(one.tick === undefined, at, 'has a "tick", and the shop has a "music" of its own: one or the other');
  checkOpening(beats, beatAt);
  checkCounts(staging, beatAt);
  checkHands(staging, file);
  const houses = [...(staging.stands ? [staging.stands] : []), ...Object.keys(staging.beside ?? {}), ...beats.flatMap(beat => beat.inside ?? [])];
  for (const house of houses) refuseUnless(shop.acts.some(one => one.id === house), file, `no act "${house}" in this shop`);
  refuseUnless(beats.filter(beat => beat.mention).length <= 1, file, "the visitor's shop is spoken of more than once");
  if (act.asks === undefined) {
    refuseUnless(!staging.asker, file, 'nobody asks the AI in an act on a work alone, and there is an "asker"');
    for (const beat of beats) for (const name of ['asks', 'answer', 'quoted']) refuseUnless(!(name in beat), beatAt(beat), `"${name}" in an act on a work alone: there is no talk to quote`);
  } else {
    refuseUnless(beats.some(beat => beat.asks), file, 'stands on a talk, and nobody asks the AI');
    const asker = askerOf(act);
    refuseUnless(Object.hasOwn(cast, asker), file, `"${asker}" asks the AI and does not stand here`);
    refuseUnless(nameOf(shop, act, asker), file, `"${asker}" asks the AI and has no name`);
  }
  for (const beat of beats) checkBeat(shop, act, beat, beatAt(beat));
  checkLength(beats, file);
}

/** What hangs on the wall of a room stands in the act whose room it is, so an act has to look into that one. */
function checkWall({ acts }, { id, pictures, staging: { art, props = {} } }, file) {
  if (acts.some(({ staging }) => staging.beats.some(({ inside }) => inside === id))) return;
  const onThings = Object.values(props).flatMap(prop => prop.art ?? []);
  for (const name of Object.keys({ ...art, ...pictures }))
    refuseUnless(kindOfArt(name) !== 'wall' || onThings.includes(name), file, `"${name}" hangs in the house of "${id}", and no beat looks "inside" it; it belongs to the act whose house is looked into`);
}

/* What is taken is put into the hand of somebody who is here. */
function checkHands({ beats, cast, props = {} }, file) {
  const isHand = name => HAND_OF.test(name) && Object.hasOwn(cast, name.split(' ')[0]);
  const read = (kind, { do: does, hand, to }, at) => {
    refuseUnless(hand === undefined || isHand(hand), at, `nobody here has the hand "${hand}"`);
    refuseUnless(does !== 'take' || hand, at, 'takes something and has no "hand"');
    refuseUnless(does !== 'put' || to, at, 'puts something down and has no "to"');
    refuseUnless(!['take', 'put'].includes(does) || HANDY.includes(kind), at, `only ${HANDY.join(', ')} can be taken and put down, not a ${kind}`);
  };
  for (const [name, prop] of Object.entries(props)) read(prop.kind, prop, `${file}.props.${name}`);
  for (const beat of beats) for (const [name, change] of Object.entries(beat.props ?? {})) if (Object.hasOwn(props, name)) for (const step of stepsOf(change)) read(props[name].kind, step, `${file}, beat ${beat.name}.props.${name}`);
}

/** The metronome beats from the first moment on, or what swings with it has no place at all. */
function checkTicking({ tick, beats, props = {} }, file) {
  if (tick !== undefined || beats[0].tick !== undefined) return;
  for (const [name, { kind }] of Object.entries(props)) refuseUnless(!THING_NEEDS[kind].isSwinging, file, `the thing "${name}" swings, and the act has no "tick"`);
  refuseUnless(!beats.some(beat => beat.inside), file, 'looks into a room with a metronome, and the act has no "tick"');
}

/** The first picture is there from the first moment; a beat that is there for some visitors only leaves it to the next one too. */
function checkOpening(beats, beatAt) {
  for (const beat of beats.slice(0, beats.findIndex(({ mention }) => !mention) + 1)) {
    refuseUnless(beat.shot, beatAt(beat), 'the act begins here and has no "shot"');
    refuseUnless(!beat.shot.after, beatAt(beat), `the act begins here, and its "shot" comes ${beat.shot.after} s later`);
  }
}

/** What stands in the corner has a number to begin with; the days are whole and only grow fewer. */
function checkCounts({ money, beats }, beatAt) {
  let days;
  for (const beat of beats) {
    if (beat.daysAfter !== undefined) {
      refuseUnless(beat.days !== undefined, beatAt(beat), 'has "daysAfter" and no "days"');
      refuseUnless(days !== undefined, beatAt(beat), 'has "daysAfter", and no beat before it has "days": there is no number to change');
      refuseUnless(beat.daysAfter >= 0 && beat.daysAfter < secondsOf(beat), beatAt(beat), `"daysAfter" ${beat.daysAfter} is not within the ${secondsOf(beat)} s of the beat`);
    }
    if (beat.days !== undefined) {
      refuseUnless(Number.isInteger(beat.days) && beat.days >= 0, beatAt(beat), `"days" ${beat.days} is not a whole number from 0`);
      refuseUnless(days === undefined || beat.days <= days, beatAt(beat), `"days" ${beat.days} is more than the ${days} before it`);
    }
    days = beat.days ?? days;
    refuseUnless(money !== undefined || (beat.pay === undefined && beat.shows !== 'money'), beatAt(beat), 'counts the money, and the act has no "money"');
    refuseUnless(days !== undefined || beat.shows !== 'days', beatAt(beat), 'shows the days, and no beat up to here has "days"');
  }
}

function checkMove(name, step, { kind }, act, at) {
  const where = `${at}, the thing "${name}"`, needs = MOVE_NEEDS[step.do];
  checkNeeds(step, ['do', 'after', 'over'], needs, where, `"${step.do}"`);
  refuseUnless(!needs.only || needs.only === kind, where, `only a "${needs.only}" can "${step.do}", and this is a "${kind}"`);
  if (needs.isFromTelephone) refuseUnless(hasTelephone(act), where, `"${step.do}" begins at the telephone of "${askerOf(act)}", who does not stand here`);
}
/** Whose telephone it is stands on the stage; it can be shown without a question too. */
const hasTelephone = act => Object.hasOwn(act.staging.cast, askerOf(act));

/** Nothing begins when its beat is over; what begins at its very end plays into the next. */
function checkTimes(beat, at) {
  const { cast = {}, props = {}, shot, then, mark, dark } = beat, lasts = secondsOf(beat);
  const all = [
    ...[...Object.entries(cast), ...Object.entries(props)].flatMap(([name, change]) => stepsOf(change).map(({ after }) => [`a step of "${name}"`, after])),
    ['the "shot"', shot?.after], ['"then"', then?.after], ['the "mark"', mark?.after], ['the "dark"', dark],
  ];
  for (const [what, after = 0] of all) refuseUnless(after <= lasts + SECONDS_ROUNDING, at, `${what} comes ${after} s into a beat of ${lasts} s`);
}

function checkBeat(shop, act, beat, at) {
  const { cast, props = {} } = act.staging, stands = name => Object.hasOwn(cast, name);
  for (const name of Object.keys(beat.cast ?? {})) refuseUnless(stands(name), at, `nobody called "${name}" stands here`);
  for (const name of [...Object.keys(beat.props ?? {}), ...(beat.mark ? [beat.mark.on] : [])]) refuseUnless(Object.hasOwn(props, name), at, `nothing is called "${name}"`);
  for (const [name, change] of Object.entries(beat.props ?? {})) for (const step of stepsOf(change)) checkMove(name, step, props[name], act, at);
  for (const step of [...Object.values(cast), ...Object.values(beat.cast ?? {}).flatMap(stepsOf)]) {
    refuseUnless(step.look === undefined || LOOKS.includes(step.look) || stands(step.look) || Object.hasOwn(props, step.look), at, `nobody and nothing is called "${step.look}" to look at`);
  }
  for (const shot of [beat.shot, beat.shot?.phone, beat.shot?.yours, beat.then]) {
    const isWholeScreen = shot === beat.shot && shot?.on === PHONE_SCREEN;
    refuseUnless(shot?.on !== PHONE_IN_HAND || hasTelephone(act), at, `shows the telephone of "${askerOf(act)}", who does not stand here`);
    refuseUnless(typeof shot?.on !== 'string' || shot.on === PHONE_IN_HAND || isWholeScreen || stands(shot.on), at, `nobody called "${shot?.on}" stands here to be shown`);
  }
  refuseUnless(beat.shot?.on !== PHONE_SCREEN || beat.asks, at, 'shows the screen of the telephone, and nobody asks the AI on it');
  if (beat.inside) {
    const { look, state } = shop.acts.find(one => one.id === beat.inside);
    refuseUnless(NAMES.buildings[look.building][state].has_inside, at, `the house of "${beat.inside}" has no inside`);
  }
  for (const speaker of [...(beat.say ? [beat.say[0]] : []), ...(beat.mention ? [beat.mention] : [])]) {
    refuseUnless(nameOf(shop, act, speaker), at, `"${speaker}" speaks and has no name`);
    // Somebody on the telephone may have nothing but the name in `called`: the stage lends a voice.
    refuseUnless(stands(speaker) || [...nameOf(shop, act, speaker)].length <= format.telephone_letters, at, `"${nameOf(shop, act, speaker)}" speaks on the telephone, whose plate holds ${format.telephone_letters} letters`);
    refuseUnless(!isKnown(shop, speaker) || shop.people?.[speaker]?.voice || NAMES.voices.includes(speaker), at, `"${speaker}" speaks and has no voice`);
  }
  refuseUnless(!beat.small || (beat.note && !beat.large), at, 'is "small" and has no "note", or is "large" as well');
  refuseUnless(!beat.large || beat.note || beat.answer, at, 'is "large" and has neither a "note" nor an "answer"');
  refuseUnless(!beat.mention || stands(beat.mention), at, `nobody called "${beat.mention}" stands here to speak of the visitor's shop`);
  refuseUnless(beat.seconds !== undefined || beat.mention, at, 'has no "seconds"');
  checkTimes(beat, at);
  if (beat.say) {
    const letters = lettersOf(beat.say[1]);
    refuseUnless(letters <= format.line_letters, at, `${letters} letters in one line, not ${format.line_letters}`);
  }
  for (const words of [...(beat.say ? [beat.say[1]] : []), ...(beat.answer ? [beat.answer] : [])]) {
    refuseUnless(beat.seconds + SECONDS_ROUNDING >= readingSeconds(lettersOf(words)), at, `${beat.seconds} s is too short to read "${words}" twice`);
  }
}

const lettersOf = words => [...words.replace(PUNCTUATION, '')].length;
const readingSeconds = letters => format.read_seconds.least + format.read_seconds.letter * letters;
/** How long a beat lasts at most: the visitor's shop is spoken of in a line of at most the usual length. */
const secondsOf = beat => (beat.mention ? readingSeconds(format.line_letters) : beat.seconds);

/** The visitor's shop is only spoken of once there is one. */
function checkLength(beats, file) {
  const { least, most } = format.act_seconds;
  const shortest = beats.reduce((sum, beat) => sum + (beat.mention ? 0 : beat.seconds), 0);
  const longest = beats.reduce((sum, beat) => sum + secondsOf(beat), 0);
  refuseUnless(shortest + SECONDS_ROUNDING >= least && longest <= most + SECONDS_ROUNDING, file, `plays ${shortest.toFixed(1)} to ${longest.toFixed(1)} s, not ${least} to ${most}`);
}

function checkQuotes(act, record, recordFile, file, isOfficial) {
  RECORD(record, recordFile);
  refuseUnless(!isOfficial || !record.rehearsal, recordFile, 'is a rehearsal: the talk has not been held');
  const asked = record.turns.filter(turn => turn.who !== AI_IN_A_RECORD).map(turn => turn.text);
  const answered = record.turns.filter(turn => turn.who === AI_IN_A_RECORD).map(turn => turn.text).join('\n');
  const refuseReworded = (words, source, where, whose) => {
    for (const piece of words.split(LEFT_OUT).map(one => one.replace(PUNCTUATION_AT_THE_ENDS, '')).filter(Boolean)) refuseUnless(source.includes(piece), where, `${whose} does not have the words "${piece}"`);
  };
  refuseUnless(asked.includes(act.asks), recordFile, `nobody asks "${act.asks}"`);
  refuseReworded(act.says, act.asks, `${file}, "says"`, 'the question');
  for (const beat of act.staging.beats) {
    const at = `${file}, beat ${beat.name}`;
    if (typeof beat.asks === 'string') refuseReworded(beat.asks, asked.join('\n'), at, 'the record');
    if (beat.quoted) refuseReworded(beat.say?.[1] ?? refuse(at, 'is "quoted" and nobody speaks'), asked.join('\n'), at, 'the record');
    if (beat.answer) refuseReworded(beat.answer, answered, at, 'the answer in the record');
  }
}
