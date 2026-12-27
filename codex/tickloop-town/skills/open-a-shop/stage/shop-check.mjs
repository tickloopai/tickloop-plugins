import format from '../format.json' with { type: 'json' };
import { FOOT_ROOM, LINE_ROOM } from './mine-card.mjs';
import { SPEECH_LETTERS, lengthOf } from './mine-words.mjs';
import { NAMES } from './names.mjs';
import { MOST_HOURS, MOST_ROWS, MOST_STROKES, MOST_THINGS, MOVE_NEEDS, ROWS, THING_NEEDS } from './needs.mjs';
import register from './people.json' with { type: 'json' };
import { blanksIn, fill } from './question.mjs';
import { Place, Refusal, findingOf } from './refusals.mjs';
import { askerOf, nameOf, shownIn } from './story.mjs';

const AI_IN_A_RECORD = 'AI';
const LEFT_OUT = '……';
const PUNCTUATION = /[…，。？！、\s]/g;
const PUNCTUATION_AT_THE_ENDS = /^[，。？！]+|[，。？！]+$/g;
const LOOKS = ['ahead', 'phone', 'down', 'up', 'reader'];
const PHONE_IN_HAND = 'phone';
const PHONE_SCREEN = 'screen';
/** Decimal seconds do not add up exactly. */
const SECONDS_ROUNDING = 1e-6;

/*
 * Who reads a shop. The town's own shops are official: no sample, no rehearsed talk, a Case and no Shared Link. A folder on
 * somebody's disk may be either kind of shop, or a sample. A maker's shop is kept as an Artifact on the deployment at
 * `origin`: its talks and works lie there, its records stay with the maker, and its files come one after another.
 */
export const OFFICIAL = { kind: 'official' };
export const FOLDER = { kind: 'folder' };
const madeAt = origin => ({ kind: 'maker', origin });

function refuse(where, code, ...facts) {
  throw new Refusal(findingOf(where, code, ...facts));
}
function refuseUnless(isGood, where, code, ...facts) {
  if (!isGood) refuse(where, code, ...facts);
}
/** What a whole shop has: half a shop, which is read with a list for `missing`, is told what it lacks. */
function askFor(isThere, missing, where, code, ...facts) {
  if (isThere) return;
  if (!missing) refuse(where, code, ...facts);
  missing.push(findingOf(where, code, ...facts));
}

// What a field may hold: each takes the value and where it stands, and refuses what does not fit.
const text = ({ least = 1, most = Infinity } = {}) => (value, where) => {
  refuseUnless(typeof value === 'string', where, 'not_text');
  const letters = [...value].length;
  refuseUnless(letters >= least && letters <= most, where, 'wrong_text_length', letters, least, most);
};
const like = (pattern, code) => (value, where) => refuseUnless(typeof value === 'string' && pattern.test(value), where, code, value);
const oneOf = names => (value, where) => refuseUnless(names.includes(value), where, 'unknown_name', value, names);
const number = (value, where) => refuseUnless(typeof value === 'number', where, 'not_a_number');
/** A length, a size or a time: nothing of it is nothing to see. */
const measure = (value, where) => {
  number(value, where);
  refuseUnless(value > 0, where, 'not_above_zero', value);
};
const flag = (value, where) => refuseUnless(typeof value === 'boolean', where, 'not_true_or_false');
const list = (item, { least = 0, most = Infinity } = {}) => (value, where) => {
  refuseUnless(Array.isArray(value), where, 'not_a_list');
  refuseUnless(value.length >= least && value.length <= most, where, 'wrong_list_length', value.length, least, most);
  value.forEach((one, i) => item(one, where.at(i)));
};
const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
/** An object whose names the shop chooses; `isName` refuses one that will not do. */
const map = (item, { isName, most = Infinity } = {}) => (value, where) => {
  refuseUnless(isObject(value), where, 'not_an_object');
  const entries = Object.entries(value);
  refuseUnless(entries.length <= most, where, 'wrong_list_length', entries.length, 0, most);
  for (const [name, one] of entries) {
    isName?.(name, where);
    item(one, where.at(name));
  }
};
const fields = (needed, optional = {}) => {
  const known = { ...needed, ...optional };
  return (value, where) => {
    refuseUnless(isObject(value), where, 'not_an_object');
    for (const name of Object.keys(needed)) refuseUnless(Object.hasOwn(value, name), where.on(name), 'no_field', name);
    for (const [name, one] of Object.entries(value)) {
      refuseUnless(Object.hasOwn(known, name), where.on(name), 'unknown_field', name, Object.keys(known));
      known[name](one, where.at(name));
    }
  };
};
const textOr = other => (value, where) => (typeof value === 'string' ? text() : other)(value, where);

const id = like(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'not_an_id');
/** An act's is the name of its files too, the longest of which ends in `-tall`. */
const actId = (value, where) => {
  id(value, where);
  text({ most: format.act_id_letters })(value, where);
};
/** What somebody is called stands over their words in letters of .56 the size (`data-caller` in stage.css), so 25 are as wide as the 14 of a line. */
const personName = text({ most: format.person_name_letters });
const picture = like(/^(works|screens)\/[a-z0-9-]+\.webp$/, 'not_a_picture_path');
const paint = oneOf(NAMES.paints);
const place = numbers => list(number, { least: numbers, most: numbers });
/** A deployment on the machine of a developer has no certificate. */
const SITE = String.raw`(https://[\w.-]+|http://(127\.0\.0\.1|localhost))(:\d+)?`;
/** A work by the link its owner copies (`/s/<code>`), by its share link with the key, by its own address, or as a shared talk keeps it. */
const WORK = new RegExp(String.raw`^${SITE}/(s/\w+|artifacts/[0-9A-Za-z]{22}(\?sk=[\w-]+)?|artifacts/f/\w+/[0-9A-Za-z]{22})$`);

const PERSON = fields(
  { tall: number, coat: paint, hair: paint, style: oneOf(NAMES.styles), build: oneOf(NAMES.builds) },
  { name: personName, scarf: paint, tie: paint, glasses: flag, moustache: flag, voice: fields({ pitch: number, pace: number, mouth: number, range: number, breath: number }) },
);
const BLANKS = map(text({ most: format.blank_letters }));
const IN_TWO_ROWS = like(/^[^\n]+\n[^\n]+$/, 'not_in_two_rows');
const COUPLET_LETTERS = 7;
/** The two sides of a door, and what stands over it. */
const COUPLET = (value, where) => {
  list(text(), { least: 3, most: 3 })(value, where);
  value.slice(0, 2).forEach((side, i) => refuseUnless([...side].length === COUPLET_LETTERS, where.on(i), 'not_a_couplet_side', side, COUPLET_LETTERS));
};
/** What the visitor's building says where the act asks about something else than a shop; what is left out speaks of a shop (`copy` in mine.json). */
const WORDS = fields({}, { title: text(), board: IN_TWO_ROWS, says: text(), sample: text(), again: text(), line: text(), made: text(), couplet: COUPLET });
const MINE = fields(
  { line: text(), hints: BLANKS, choices: list(BLANKS, { least: 3, most: 4 }), pick: text(), then: text(), sign: text(), go: text(), question: IN_TWO_ROWS, answer: text() },
  { trade: oneOf(NAMES.trades), about: text(), shop: oneOf(Object.keys(NAMES.buildings.shop)), mention: text(), words: WORDS },
);
const LOOK = fields({ building: oneOf(Object.keys(NAMES.buildings)), wall: paint, trim: paint });
const ENTRY = fields(
  { id: actId, title: text({ most: format.title_letters }), state: text(), mine: MINE },
  {
    summary: text(format.summary_letters), work: like(WORK, 'not_an_artifact'),
    asks: text(), says: text({ most: format.says_letters }),
    case: like(/^[0-9A-Za-z]{22}$/, 'not_a_case'), replay: like(new RegExp(String.raw`^${SITE}/s/\w+$`), 'not_a_shared_link'),
    lead: id, look: LOOK, picture, sum: fields({ text: text(), line: text() }, { is_loss: flag }), pictures: map(picture, { isName: id }), words: map(text(), { isName: id }), sound: oneOf(NAMES.sounds),
  },
);
const ACT = (value, where) => ENTRY(value, typeof value?.id === 'string' ? where.ofAct(value.id) : where);
const SHOP = fields(
  {
    format: number, id, language: oneOf(format.languages), lead: id,
    name: text({ most: format.shop_name_letters }), trade: text({ most: format.shop_trade_letters }), line: text({ most: format.shop_line_letters }),
    look: LOOK, sound: oneOf(NAMES.sounds), acts: list(ACT),
  },
  { summary: text(format.summary_letters), cover: id, people: map(PERSON, { isName: id }), backs: list(paint, { least: 5, most: 5 }), sample: flag, runs: flag, music: oneOf(NAMES.music) },
);

const STANDS = { turn: number, mood: oneOf(NAMES.moods), arms: oneOf(NAMES.arms), look: text(), holds: oneOf(NAMES.holds), wears: oneOf(NAMES.wears), sits: number };
const CAST_STEP = fields({}, { ...STANDS, after: number, over: number, jump: place(2), to: place(2), do: oneOf(NAMES.gestures), head: oneOf(NAMES.gestures) });
const HAND_OF = /^[a-z0-9-]+ (left|right)$/;
const HANDY = Object.keys(THING_NEEDS).filter(kind => THING_NEEDS[kind].may?.includes('hand')); // what can be taken and put down
const HAND = like(HAND_OF, 'not_a_hand');
const TURNS = { turn: number, nod: number, roll: number };
const PROP_STEP = fields({ do: oneOf(NAMES.moves) }, { after: number, over: number, to: place(3), by: number, tilt: number, arc: number, hand: HAND, ...TURNS });
const stepsOf = change => (Array.isArray(change) ? change : [change]);
const steps = step => (value, where) => stepsOf(value).forEach((one, i) => step(one, where.at(i)));
const AIM = { on: textOr(place(3)), high: measure, yaw: number, pitch: number, far: measure };
const FRAMING = { wide: measure, push: measure, lift: number, side: number, cut: flag, over: number, after: number, shake: number };
const SHOT_CHANGE = fields({}, { ...AIM, ...FRAMING });
const SHOT = fields(AIM, { ...FRAMING, phone: SHOT_CHANGE, yours: SHOT_CHANGE });
const SAY = (value, where) => {
  refuseUnless(Array.isArray(value) && value.length === 3, where, 'not_a_say');
  [id, text(), oneOf(NAMES.spoken_moods)].forEach((field, i) => field(value[i], where.at(i)));
};
/** How full the shop's own music is: 0 is silence. */
const FULLNESS = (value, where) => refuseUnless([0, 1, 2, 3].includes(value), where, 'not_a_fullness', value);
/** The `name` of a beat is no text to read: it goes out with the staging, and nobody is shown it. */
const BEAT = fields({ name: id }, {
  seconds: measure, shot: SHOT, then: SHOT, cue: list(oneOf(NAMES.cues)), say: SAY, quoted: flag,
  asks: textOr((value, where) => refuseUnless(value === true, where, 'not_a_question')), answer: text(), note: text(), seen: text(), mention: id,
  cast: map(steps(CAST_STEP)), props: map(steps(PROP_STEP)), mark: fields({ on: text(), part: place(4), after: number }, { light: flag }),
  hour: oneOf(NAMES.hours), tick: number, pace: number, crowd: flag, screen: oneOf(['on', 'off']), dark: number, inside: id,
  pay: number, days: number, daysAfter: number, shows: oneOf(['money', 'days']), under: oneOf(['collar', 'feet']), large: flag, small: flag, sun: measure, music: FULLNESS, room: oneOf(NAMES.rooms),
});
/** A row of a `tally`: the lettering before it, which may be none, and how many strokes. */
const row = (value, where) => {
  refuseUnless(Array.isArray(value) && value.length === 2 && (value[0] === null || typeof value[0] === 'string') && Number.isInteger(value[1]), where, 'not_a_tally_row');
  refuseUnless(value[1] <= MOST_STROKES, where, 'more_than_shows', value[1], MOST_STROKES);
};
/** The cups of one hour in a `bar`; `null` for an hour nobody counted. */
const cups = (value, where) => value === null || number(value, where);
const STAGING = fields(
  { hour: oneOf(NAMES.hours), card: fields({ beat: text(), part: number }), less: list(text(), { least: 3, most: 3 }), cast: map(fields({ at: place(2) }, { ...STANDS, gait: oneOf(['run']) })), beats: list(BEAT, { least: 1 }) },
  {
    music: FULLNESS, room: oneOf(NAMES.rooms), sun: measure, asker: id, called: map(personName), named: list(id), tick: number, pace: number, screen: oneOf(['on', 'off']), money: number, stands: id, beside: map(number),
    art: map((value, where) => (isObject(value) && 'from' in value ? fields({ from: picture }, { cut: place(4), wide: measure }) : fields({ text: text() }))(value, where), { isName: id }),
    props: map(fields({ kind: oneOf(NAMES.props), at: place(3) }, {
      what: oneOf(NAMES.dressing), art: textOr(list(text(), { least: 1 })), label: text(), wide: measure, tall: measure, size: measure, legs: number,
      frame: paint, paint, shown: flag, hour: number, shares: list(number), pick: number, many: measure, seed: number,
      ...TURNS, hand: HAND, lit: flag,
      rows: list(row, { most: MOST_ROWS }), hours: list(cups, { most: MOST_HOURS }), none: text(),
    }), { isName: id, most: MOST_THINGS }),
  },
);
/** The writer's proof, which may hold more than the check reads. */
const RECORD = (value, where) => {
  refuseUnless(isObject(value), where, 'not_an_object');
  refuseUnless(Array.isArray(value.turns) && value.turns.length > 0, where.on('turns'), 'no_turns');
  value.turns.forEach((turn, i) => refuseUnless(typeof turn.who === 'string' && typeof turn.text === 'string', where.at('turns').at(i), 'not_a_turn'));
};

export const SHOP_FILE = 'shop.json';
const stagingFile = act => `acts/${act.id}.json`;
const recordFile = act => `records/${act.id}.json`;
/** The picture that stands for the act in lists and link previews. */
export const cardOf = act => `cards/${act.id}.webp`;
const placeOf = (files, path, act) => new Place(files.folder === undefined ? path : `${files.folder}/${path}`, act);

function jsonOf(files, path, act) {
  try {
    return JSON.parse(files.textOf(path));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Refusal(findingOf(placeOf(files, path, act), 'not_json', error.message), { cause: error });
  }
}

/** Each act with its `staging`, unless its file is not there, and with the `lead` and the `look` of the shop where it has none of its own. */
const withStagings = (files, shop) => ({
  ...shop,
  acts: shop.acts.map(act => ({ lead: shop.lead, look: shop.look, ...act, staging: files.has(stagingFile(act)) ? jsonOf(files, stagingFile(act), act.id) : undefined })),
});

/** The shop in `files` as it was once read and found right, by these rules or older ones: nothing is checked. */
export const shopIn = files => withStagings(files, jsonOf(files, SHOP_FILE));

/**
 * Reads the shop in `files`, each act with its `staging` and with the `lead` and the `look` of the shop where it has none of
 * its own, and refuses it (`Refusal`) unless all of it is right for its `reader`. Half a shop is read too when it is given a
 * list for what is `missing`: what is there has to be right all the same.
 */
export function readShop(files, { reader = FOLDER, missing } = {}) {
  const isMakers = reader.kind === 'maker', awaited = isMakers ? missing : undefined;
  const at = placeOf(files, SHOP_FILE);
  refuseUnless(files.has(SHOP_FILE), at, 'no_shop');
  const written = jsonOf(files, SHOP_FILE);
  refuseUnless(isObject(written), at, 'not_an_object');
  refuseUnless(written.format === format.version, at.on('format'), 'unknown_format', written.format, format.version);
  SHOP(written, at);
  askFor('summary' in written, missing, at.on('summary'), 'no_summary');
  askFor(written.acts.length > 0, awaited, at.on('acts'), 'no_acts');
  refuseUnless(files.folder === undefined || written.id === files.folder, at.on('id'), 'id_not_its_folder', written.id);
  refuseUnless(reader.kind !== 'official' || !written.sample, at.on('sample'), 'sample_on_the_street');
  refuseUnless(!isMakers || !written.sample, at.on('sample'), 'sample_of_a_maker');
  const ids = written.acts.map(act => act.id);
  refuseUnless(new Set(ids).size === ids.length, at.on('acts'), 'two_acts_one_id', ids);
  refuseUnless(written.cover === undefined || ids.includes(written.cover), at.on('cover'), 'no_cover_act', written.cover);
  for (const person of Object.keys(written.people ?? {})) {
    refuseUnless(!Object.hasOwn(register, person), at.on('people').on(person), 'person_of_the_register', person);
  }
  refuseUnless(isKnown(written, written.lead), at.on('lead'), 'unknown_person', written.lead);
  for (const act of written.acts) askFor(files.has(stagingFile(act)), awaited, at.ofAct(act.id), 'no_staging', stagingFile(act));
  const shop = withStagings(files, written);
  for (const act of shop.acts) {
    if (act.staging !== undefined) STAGING(act.staging, placeOf(files, stagingFile(act), act.id));
    oneOf(Object.keys(NAMES.buildings[act.look.building]))(act.state, entryOf(at, act).at('state'));
  }
  for (const act of shop.acts) {
    const entry = entryOf(at, act), file = placeOf(files, stagingFile(act), act.id);
    checkEntry(shop, act, files, entry, file, { reader, missing, awaited });
    if (act.staging === undefined) continue;
    checkStaging(shop, act, files, file, missing);
    if (act.asks === undefined) continue;
    checkOwnQuotes(act, entry, file);
    if (isMakers) continue;
    const isThere = files.has(recordFile(act));
    askFor(isThere, missing, at.ofAct(act.id), 'no_record', recordFile(act));
    if (isThere) checkRecord(act, jsonOf(files, recordFile(act), act.id), placeOf(files, recordFile(act), act.id), file, reader);
  }
  checkPeople(shop, at, missing);
  return shop;
}

/** Whoever a shop brings along goes out with it, so an act of the whole shop shows them: perhaps one that is not there yet. */
function checkPeople({ acts, lead, people = {} }, at, missing) {
  if (!acts.length || acts.some(({ staging }) => !staging)) return;
  const shown = new Set([lead, ...acts.flatMap(shownIn)]);
  for (const person of Object.keys(people)) askFor(shown.has(person), missing, at.on('people').on(person), 'person_in_no_act', person);
}

/**
 * Reads a maker's shop, or half of it, as the service at `origin` keeps it: `texts` by their paths, and the `pictures`, of
 * each its width and height, by theirs. What is there has to be right; what it still lacks is put into `missing`.
 */
export function readMakersShop({ texts, pictures }, { origin, missing }) {
  const count = Object.keys(pictures).length;
  refuseUnless(count <= format.pictures, new Place('the shop'), 'too_many_pictures', count, format.pictures);
  return readShop(keptFiles({ texts, pictures }), { reader: madeAt(origin), missing });
}

/** The files of a shop that are kept by their paths and lie in no folder. */
export const keptFiles = ({ texts, pictures }) => ({
  folder: undefined,
  has: path => Object.hasOwn(texts, path) || Object.hasOwn(pictures, path),
  textOf: path => texts[path],
  sizeOf: path => pictures[path],
});

const entryOf = (at, act) => at.ofAct(act.id, `, act ${act.id}`);
const isKnown = (shop, person) => Object.hasOwn(shop.people ?? {}, person) || Object.hasOwn(register, person);

function checkEntry(shop, act, files, at, file, { reader, missing, awaited }) {
  const { building } = act.look, house = NAMES.buildings[building][act.state];
  refuseUnless(isKnown(shop, act.lead), at.on('lead'), 'unknown_person', act.lead);
  refuseUnless(nameOf(shop, act, act.lead), at.on('lead'), 'lead_without_name', act.lead);
  for (const name of house.words) refuseUnless(act.words?.[name], at.on('words'), 'needs_words', act.state, name);
  for (const name of NAMES.signs.filter(sign => act.words?.[sign])) {
    refuseUnless(house.has_sign, at.on('words').on(name), 'no_sign', name, building, act.state);
    IN_TWO_ROWS(act.words[name], at.at('words').at(name));
  }
  for (const field of ['words', 'pictures']) for (const name of Object.keys(act[field] ?? {})) refuseUnless(isArt(name), at.on(field).on(name), 'unknown_art', name);
  for (const [name, words] of Object.entries(act.words ?? {})) if (!NAMES.signs.includes(name)) checkLettering(name, words, at.on('words').on(name));
  askFor('summary' in act, missing, at.on('summary'), 'no_summary');
  askFor('asks' in act || 'work' in act, missing, at, 'stands_on_nothing');
  askFor(act.picture || act.sum, missing, at.on('picture'), 'nothing_on_the_screen');
  refuseUnless(!act.sum || building === 'shop', at.on('sum'), 'sum_in_another_house');
  const shown = [
    ...(act.picture ? [[act.picture, at.on('picture')]] : []),
    ...Object.entries(act.pictures ?? {}).map(([name, path]) => [path, at.on('pictures').on(name)]),
    ...Object.entries(act.staging?.art ?? {}).flatMap(([name, { from }]) => (from ? [[from, file.on('art').on(name).on('from')]] : [])),
  ];
  for (const [path, where] of new Map(shown.toReversed())) askFor(files.has(path), awaited, where, 'no_picture', path);
  askFor(files.has(cardOf(act)), missing, at, 'no_card', cardOf(act));
  const [there, gone] = [true, false].map(is => Object.values(STILLS).map(pathOf => pathOf(act.id)).filter(path => files.has(path) === is));
  askFor(!there.length || !gone.length, awaited, at, 'no_second_still', there, gone);
  if (act.asks === undefined) {
    for (const name of ['says', 'case', 'replay']) refuseUnless(!(name in act), at.on(name), 'field_of_a_talk', name);
  } else {
    refuseUnless(act.says, at.on('says'), 'no_says');
    refuseUnless(!(act.case && act.replay), at.on('replay'), 'case_and_replay');
    refuseUnless(reader.kind !== 'official' || !act.replay, at.on('replay'), 'replay_on_the_street');
  }
  if (reader.kind === 'maker') {
    refuseUnless(!act.case, at.on('case'), 'case_of_a_maker');
    for (const name of ['work', 'replay']) refuseUnless(!act[name] || act[name].startsWith(`${reader.origin}/`), at.at(name), 'other_site', act[name], reader.origin);
  }
  checkMine(act.mine, at.at('mine'));
}

const kindOfArt = name => name.split('-')[0];
/** Where the first moment of an act stands as a picture, for an upright window and for one as wide as high or wider. */
export const STILLS = { tall: act => `stills/${act}-tall.webp`, wide: act => `stills/${act}-wide.webp` };
/** The two paths, or `undefined` where the act was not photographed, or only half. */
export function stillOf(files, act) {
  const still = { tall: STILLS.tall(act.id), wide: STILLS.wide(act.id) };
  return files.has(still.tall) && files.has(still.wide) ? still : undefined;
}

const isArt = name => NAMES.art.includes(kindOfArt(name));

function checkLettering(name, words, at) {
  const kind = kindOfArt(name), rows = words.split('\n').length;
  refuseUnless(Object.hasOwn(ROWS, kind), at, 'not_for_letters', name, kind);
  const { least = 1, most = Infinity } = ROWS[kind];
  refuseUnless(rows >= least && rows <= most, at, 'wrong_rows', name, rows, kind, least, most);
}

function checkCut(name, { from, cut }, files, at) {
  if (!files.has(from)) return;
  const [x, y, wide, high] = cut, size = files.sizeOf(from) ?? refuse(at, 'not_webp', name, from);
  const isInside = x >= 0 && y >= 0 && wide > 0 && high > 0 && x + wide <= size[0] && y + high <= size[1];
  refuseUnless(isInside, at.on('cut'), 'cut_outside', name, cut, from, size);
}

/** Whether `one` has every field its kind or its move needs, and none that is not read there. */
function checkNeeds(one, known, { needs = [], may = [] }, at, what) {
  for (const need of needs) {
    const choice = [need].flat();
    refuseUnless(choice.some(name => name in one), at.on(choice[0]), 'needs_field', what, choice);
  }
  const read = [...known, ...needs.flat(), ...may];
  for (const name of Object.keys(one)) refuseUnless(read.includes(name), at.on(name), 'no_use_for', what, name);
}

function checkThing(name, prop, drawn, at) {
  const { kind, art } = prop, needs = THING_NEEDS[kind], { pieces } = needs;
  checkNeeds(prop, ['kind', 'at', 'shown'], needs, at, `a "${kind}"`);
  for (const [field, most] of Object.entries(needs.most ?? {})) refuseUnless(prop[field] <= most, at.on(field), 'more_than_shows', prop[field], most);
  if (art !== undefined) {
    refuseUnless(Array.isArray(art) === !!pieces, at.on('art'), pieces ? 'art_not_a_list' : 'art_not_one_name', kind);
    if (pieces) list(text(), pieces)(art, at.on('art', ', "art"'));
  }
  const shown = { art: art ?? [], label: prop.label ?? [], none: prop.none ?? [], rows: (prop.rows ?? []).flatMap(([lettering]) => lettering ?? []) };
  for (const [field, wanted] of Object.entries(shown)) for (const one of [wanted].flat()) refuseUnless(Object.hasOwn(drawn, one), at.on(field), 'shows_no_art', one);
  if (prop.shares) refuseUnless(prop.shares.length === art.length, at.on('shares'), 'wrong_shares', prop.shares.length, art.length);
  refuseUnless(!prop.hours?.includes(null) || prop.none, at.on('none'), 'uncounted_hour');
}

/** The longest day a card can bear. */
const LONGEST_DATE = { year: 2000, month: 12, day: 31 };
/** Only the date has blanks, and what stands in one row neither shrinks nor breaks. */
function checkWords(words, at) {
  for (const [name, said] of Object.entries(words)) {
    const [blank] = name === 'made' ? [] : blanksIn([said].flat().join('\n'));
    refuseUnless(blank === undefined, at.at(name), 'blank_nobody_fills', blank);
  }
  const { says = '', line = '', made = '' } = words, parts = Object.keys(LONGEST_DATE);
  for (const blank of blanksIn(made)) refuseUnless(parts.includes(blank), at.at('made'), 'unknown_blank', blank, parts);
  for (const [name, said, room] of [['says', says, SPEECH_LETTERS], ['line', line, LINE_ROOM], ['made', fill(made, LONGEST_DATE), FOOT_ROOM]])
    refuseUnless(lengthOf(said) <= room, at.at(name), 'too_wide', lengthOf(said), room);
}

function checkMine(mine, at) {
  const blanks = blanksIn(mine.line), isWhole = given => blanks.length === Object.keys(given).length && blanks.every(name => Object.hasOwn(given, name));
  refuseUnless(blanks.length > 0, at.on('line'), 'no_blank');
  refuseUnless(isWhole(mine.hints), at.on('hints'), 'hints_not_for_blanks', blanks);
  mine.choices.forEach((choice, i) => refuseUnless(isWhole(choice), at.at('choices').at(i), 'choice_not_for_blanks', blanks));
  refuseUnless(blanks.includes(mine.pick), at.on('pick'), 'no_blank_to_pick', mine.pick, blanks);
  for (const [name, known] of [['sign', blanks], ['about', blanks], ['mention', ['name']]]) {
    for (const blank of blanksIn(mine[name] ?? '')) refuseUnless(known.includes(blank), at.at(name), 'unknown_blank', blank, known);
  }
  checkWords(mine.words ?? {}, at.at('words'));
}

function checkStaging(shop, act, files, file, missing) {
  const { staging } = act, { beats, cast, props = {}, art = {} } = staging;
  const names = beats.map(beat => beat.name), beatAt = beat => file.on('beats').on(beats.indexOf(beat), `, beat ${beat.name}`);
  const moments = [[staging, file], ...beats.map(beat => [beat, beatAt(beat)])];
  refuseUnless(new Set(names).size === names.length, file.on('beats'), 'two_beats_one_name');
  refuseUnless(names.includes(staging.card.beat), file.on('card').on('beat'), 'no_card_beat', staging.card.beat);
  for (const name of staging.less) {
    const beat = beats.find(one => one.name === name) ?? refuse(file.on('less'), 'no_still_beat', name);
    refuseUnless(!beat.mention, beatAt(beat), 'still_beat_for_some');
    askFor(beat.seen, missing, beatAt(beat).on('seen'), 'no_seen');
  }
  for (const person of Object.keys(cast)) refuseUnless(isKnown(shop, person), file.on('cast').on(person), 'unknown_person', person);
  for (const person of staging.named ?? []) refuseUnless(Object.hasOwn(cast, person) && nameOf(shop, act, person), file.on('named'), 'named_not_here', person);
  for (const [name, piece] of Object.entries(art)) {
    const at = file.on('art').on(name);
    refuseUnless(piece.cut || isArt(name), at, 'unknown_art_kind', name);
    if (piece.text) checkLettering(name, piece.text, at);
    if (piece.cut) checkCut(name, piece, files, at);
  }
  const drawn = { ...art, ...act.words, ...act.pictures };
  for (const [name, prop] of Object.entries(props)) checkThing(name, prop, drawn, file.on('props').on(name, `, the thing "${name}"`));
  checkWall(shop, act, file);
  checkTicking(staging, file);
  for (const [one, at] of moments) refuseUnless(!one.music || shop.music, at.on('music'), 'no_music');
  for (const beat of beats) refuseUnless(beat.sun === undefined || staging.sun !== undefined, beatAt(beat).on('sun'), 'no_sun');
  for (const [one, at] of shop.music ? moments : []) refuseUnless(one.tick === undefined, at.on('tick'), 'tick_beside_music');
  checkOpening(beats, beatAt);
  checkCounts(staging, beatAt);
  checkHands(staging, file, beatAt);
  const houses = [
    ...(staging.stands ? [[staging.stands, file.on('stands')]] : []),
    ...Object.keys(staging.beside ?? {}).map(house => [house, file.on('beside').on(house)]),
    ...beats.flatMap(beat => (beat.inside ? [[beat.inside, beatAt(beat).on('inside')]] : [])),
  ];
  for (const [house, where] of houses) refuseUnless(shop.acts.some(one => one.id === house), where, 'no_such_act', house);
  refuseUnless(beats.filter(beat => beat.mention).length <= 1, file.on('beats'), 'two_mentions');
  if (act.asks === undefined) {
    refuseUnless(!staging.asker, file.on('asker'), 'asker_without_talk');
    for (const beat of beats) for (const name of ['asks', 'answer', 'quoted']) refuseUnless(!(name in beat), beatAt(beat).on(name), 'quote_without_talk', name);
  } else {
    refuseUnless(beats.some(beat => beat.asks), file.on('beats'), 'nobody_asks');
    const asker = askerOf(act);
    refuseUnless(Object.hasOwn(cast, asker), file.on('asker'), 'asker_not_here', asker);
    refuseUnless(nameOf(shop, act, asker), file.on('asker'), 'asker_without_name', asker);
  }
  for (const beat of beats) checkBeat(shop, act, beat, beatAt(beat));
  // After the beats: where a speaker is misspelt, that is what is wrong.
  for (const person of Object.keys(staging.called ?? {})) refuseUnless(shownIn(act).includes(person), file.on('called').on(person), 'called_not_here', person);
  checkLength(beats, file);
}

/** What hangs on the wall of a room stands in the act whose room it is, so an act has to look into that one: perhaps one that is not there yet. */
function checkWall({ acts }, { id, pictures, staging: { art, props = {} } }, file) {
  if (acts.some(({ staging }) => !staging || staging.beats.some(({ inside }) => inside === id))) return;
  const onThings = Object.values(props).flatMap(prop => prop.art ?? []);
  for (const name of Object.keys({ ...art, ...pictures }))
    refuseUnless(kindOfArt(name) !== 'wall' || onThings.includes(name), file.on(art && Object.hasOwn(art, name) ? 'art' : 'pictures').on(name), 'hangs_unseen', name, id);
}

/* What is taken is put into the hand of somebody who is here. */
function checkHands({ beats, cast, props = {} }, file, beatAt) {
  const isHand = name => HAND_OF.test(name) && Object.hasOwn(cast, name.split(' ')[0]);
  const read = (kind, { do: does, hand, to }, at) => {
    refuseUnless(hand === undefined || isHand(hand), at.on('hand'), 'no_such_hand', hand);
    refuseUnless(does !== 'take' || hand, at.on('hand'), 'take_without_hand');
    refuseUnless(does !== 'put' || to, at.on('to'), 'put_without_place');
    refuseUnless(!['take', 'put'].includes(does) || HANDY.includes(kind), at.on('do'), 'not_for_a_hand', HANDY, kind);
  };
  for (const [name, prop] of Object.entries(props)) read(prop.kind, prop, file.at('props').at(name));
  for (const beat of beats)
    for (const [name, change] of Object.entries(beat.props ?? {})) if (Object.hasOwn(props, name)) for (const step of stepsOf(change)) read(props[name].kind, step, beatAt(beat).at('props').at(name));
}

/** The metronome beats from the first moment on, or what swings with it has no place at all. */
function checkTicking({ tick, beats, props = {} }, file) {
  if (tick !== undefined || beats[0].tick !== undefined) return;
  for (const [name, { kind }] of Object.entries(props)) refuseUnless(!THING_NEEDS[kind].isSwinging, file.on('tick'), 'swings_without_tick', name);
  refuseUnless(!beats.some(beat => beat.inside), file.on('tick'), 'metronome_without_tick');
}

/** The first picture is there from the first moment; a beat that is there for some visitors only leaves it to the next one too. */
function checkOpening(beats, beatAt) {
  for (const beat of beats.slice(0, beats.findIndex(({ mention }) => !mention) + 1)) {
    refuseUnless(beat.shot, beatAt(beat).on('shot'), 'no_first_shot');
    refuseUnless(!beat.shot.after, beatAt(beat).on('shot').on('after'), 'late_first_shot', beat.shot.after);
  }
}

/** What stands in the corner has a number to begin with; the days are whole and only grow fewer. */
function checkCounts({ money, beats }, beatAt) {
  let days;
  for (const beat of beats) {
    const at = beatAt(beat);
    if (beat.daysAfter !== undefined) {
      refuseUnless(beat.days !== undefined, at.on('days'), 'days_after_no_days');
      refuseUnless(days !== undefined, at.on('daysAfter'), 'days_after_nothing');
      refuseUnless(beat.daysAfter >= 0 && beat.daysAfter < secondsOf(beat), at.on('daysAfter'), 'days_after_outside', beat.daysAfter, secondsOf(beat));
    }
    if (beat.days !== undefined) {
      refuseUnless(Number.isInteger(beat.days) && beat.days >= 0, at.on('days'), 'days_not_whole', beat.days);
      refuseUnless(days === undefined || beat.days <= days, at.on('days'), 'days_grow', beat.days, days);
    }
    days = beat.days ?? days;
    refuseUnless(money !== undefined || (beat.pay === undefined && beat.shows !== 'money'), at.on(beat.pay === undefined ? 'shows' : 'pay'), 'no_money');
    refuseUnless(days !== undefined || beat.shows !== 'days', at.on('shows'), 'no_days');
  }
}

function checkMove(name, step, { kind }, act, at) {
  const where = at.on('props').on(name, `, the thing "${name}"`), needs = MOVE_NEEDS[step.do];
  checkNeeds(step, ['do', 'after', 'over'], needs, where, `"${step.do}"`);
  refuseUnless(!needs.only || needs.only === kind, where.on('do'), 'not_its_move', needs.only, step.do, kind);
  if (needs.isFromTelephone) refuseUnless(hasTelephone(act), where.on('do'), 'telephone_not_here', step.do, askerOf(act));
}
/** Whose telephone it is stands on the stage; it can be shown without a question too. */
const hasTelephone = act => Object.hasOwn(act.staging.cast, askerOf(act));

/** Nothing begins when its beat is over; what begins at its very end plays into the next. */
function checkTimes(beat, at) {
  const { cast = {}, props = {}, shot, then, mark, dark } = beat, lasts = secondsOf(beat);
  const all = [
    ...Object.entries({ cast, props }).flatMap(([field, changes]) =>
      Object.entries(changes).flatMap(([name, change]) => stepsOf(change).map(({ after }) => [`a step of "${name}"`, after, at.on(field).on(name)])),
    ),
    ['the "shot"', shot?.after, at.on('shot')], ['"then"', then?.after, at.on('then')], ['the "mark"', mark?.after, at.on('mark')], ['the "dark"', dark, at.on('dark')],
  ];
  for (const [what, after = 0, where] of all) refuseUnless(after <= lasts + SECONDS_ROUNDING, where, 'after_its_beat', what, after, lasts);
}

function checkBeat(shop, act, beat, at) {
  const { cast, props = {} } = act.staging, stands = name => Object.hasOwn(cast, name);
  for (const name of Object.keys(beat.cast ?? {})) refuseUnless(stands(name), at.on('cast').on(name), 'not_on_the_stage', name);
  for (const [name, where] of [...Object.keys(beat.props ?? {}).map(name => [name, at.on('props').on(name)]), ...(beat.mark ? [[beat.mark.on, at.on('mark').on('on')]] : [])])
    refuseUnless(Object.hasOwn(props, name), where, 'no_such_thing', name);
  for (const [name, change] of Object.entries(beat.props ?? {})) for (const step of stepsOf(change)) checkMove(name, step, props[name], act, at);
  for (const step of [...Object.values(cast), ...Object.values(beat.cast ?? {}).flatMap(stepsOf)]) {
    refuseUnless(step.look === undefined || LOOKS.includes(step.look) || stands(step.look) || Object.hasOwn(props, step.look), at.on('cast'), 'look_at_nothing', step.look, LOOKS);
  }
  for (const shot of [beat.shot, beat.shot?.phone, beat.shot?.yours, beat.then]) {
    const isWholeScreen = shot === beat.shot && shot?.on === PHONE_SCREEN, where = at.on(shot === beat.then ? 'then' : 'shot');
    refuseUnless(shot?.on !== PHONE_IN_HAND || hasTelephone(act), where, 'shot_of_no_telephone', askerOf(act));
    refuseUnless(typeof shot?.on !== 'string' || shot.on === PHONE_IN_HAND || isWholeScreen || stands(shot.on), where, 'shot_of_nobody', shot?.on);
  }
  refuseUnless(beat.shot?.on !== PHONE_SCREEN || beat.asks, at.on('shot'), 'screen_without_question');
  if (beat.inside) {
    const { look, state } = shop.acts.find(one => one.id === beat.inside);
    refuseUnless(NAMES.buildings[look.building][state].has_inside, at.on('inside'), 'no_inside', beat.inside);
  }
  for (const [speaker, where] of [...(beat.say ? [[beat.say[0], at.on('say')]] : []), ...(beat.mention ? [[beat.mention, at.on('mention')]] : [])]) {
    const name = nameOf(shop, act, speaker);
    refuseUnless(name, where, 'speaker_without_name', speaker);
    // Somebody on the telephone may have nothing but the name in `called`: the stage lends a voice.
    refuseUnless(stands(speaker) || [...name].length <= format.telephone_letters, where, 'name_too_long_to_call', name, format.telephone_letters);
    refuseUnless(!isKnown(shop, speaker) || shop.people?.[speaker]?.voice || NAMES.voices.includes(speaker), where, 'speaker_without_voice', speaker);
  }
  refuseUnless(!beat.small || (beat.note && !beat.large), at.on('small'), 'small_nothing');
  refuseUnless(!beat.large || beat.note || beat.answer, at.on('large'), 'large_nothing');
  refuseUnless(!beat.mention || stands(beat.mention), at.on('mention'), 'mention_by_nobody', beat.mention);
  refuseUnless(beat.seconds !== undefined || beat.mention, at.on('seconds'), 'no_seconds');
  checkTimes(beat, at);
  if (beat.say) {
    const letters = lettersOf(beat.say[1]);
    refuseUnless(letters <= format.line_letters, at.on('say'), 'line_too_long', letters, format.line_letters);
  }
  for (const words of [...(beat.say ? [beat.say[1]] : []), ...(beat.answer ? [beat.answer] : [])]) {
    refuseUnless(beat.seconds + SECONDS_ROUNDING >= readingSeconds(lettersOf(words)), at.on('seconds'), 'too_short_to_read', beat.seconds, words);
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
  refuseUnless(shortest + SECONDS_ROUNDING >= least && longest <= most + SECONDS_ROUNDING, file.on('beats'), 'wrong_act_length', shortest, longest, least, most);
}

/** The pieces of `words`, which may leave something out. */
const piecesOf = words => words.split(LEFT_OUT).map(one => one.replace(PUNCTUATION_AT_THE_ENDS, ''));
/** The first piece of `words` that `source` does not have; `undefined` where it has them all. */
const rewordedIn = (words, source) => piecesOf(words).find(piece => !source.includes(piece));

/** What an act quotes, as far as the shop itself shows whether it is right. */
function checkOwnQuotes(act, at, file) {
  const reworded = rewordedIn(act.says, act.asks);
  refuseUnless(reworded === undefined, at.on('says', ', "says"'), 'says_not_in_question', reworded);
  act.staging.beats.forEach((beat, i) => refuseUnless(!beat.quoted || beat.say, file.on('beats').on(i, `, beat ${beat.name}`).on('quoted'), 'quoted_by_nobody'));
}

function checkRecord(act, record, at, file, reader) {
  RECORD(record, at);
  refuseUnless(reader.kind !== 'official' || !record.rehearsal, at.on('rehearsal'), 'only_rehearsed');
  const wrong = quotedOf(act, record.turns, at, file).find(isReworded);
  if (wrong) throw new Refusal(findingOf(wrong.at, wrong.code, wrong.reworded));
}

/**
 * What an act quotes, in the order of the act, held against the `turns` of its talk: where it stands, its `words`, the
 * `source` in the talk they come from and, where that has them otherwise, `reworded`, the first words it does not have.
 */
function quotedOf(act, turns, asksAt, file) {
  const asked = turns.filter(turn => turn.who !== AI_IN_A_RECORD).map(turn => turn.text), question = asked.join('\n');
  const answered = turns.filter(turn => turn.who === AI_IN_A_RECORD).map(turn => turn.text).join('\n');
  const isWholeTurn = asked.includes(act.asks);
  return [
    {
      at: asksAt, code: 'question_not_in_record', words: act.asks,
      source: isWholeTurn ? act.asks : (asked.find(turn => turn.includes(act.asks)) ?? question),
      reworded: isWholeTurn ? undefined : act.asks,
    },
    ...(act.staging?.beats ?? []).flatMap((beat, i) => {
      const beatAt = file.on('beats').on(i, `, beat ${beat.name}`);
      const quoted = (field, words, source, code) => ({ at: beatAt.on(field), code, words, source, reworded: rewordedIn(words, source) });
      return [
        ...(typeof beat.asks === 'string' ? [quoted('asks', beat.asks, question, 'not_in_record')] : []),
        ...(beat.quoted ? [quoted('say', beat.say[1], question, 'not_in_record')] : []),
        ...(beat.answer ? [quoted('answer', beat.answer, answered, 'not_in_answer')] : []),
      ];
    }),
  ];
}
const isReworded = ({ reworded }) => reworded !== undefined;

/** What the act `id` of the shop in `files` quotes, held against the `turns` of the talk it stands on, as a record has them. */
function quotedIn(files, id, turns) {
  const act = shopIn(files).acts.find(one => one.id === id);
  return quotedOf(act, turns, entryOf(placeOf(files, SHOP_FILE), act).on('asks'), placeOf(files, stagingFile(act), act.id));
}

/**
 * Every difference between what the act `id` of the shop in `files` quotes and the `turns` of the talk it stands on, each
 * with what `stands` in the talk instead, where something like it does.
 */
export function differencesIn(files, id, turns) {
  return quotedIn(files, id, turns).filter(isReworded)
    .map(({ at, code, reworded, source }) => ({ ...findingOf(at, code, reworded), stands: standingFor(reworded, source) }));
}

/** What the talk has around each quote of the act `id` that it has as the act does, by the `field` the quote stands in. */
export function passagesIn(files, id, turns) {
  return quotedIn(files, id, turns).filter(quote => !isReworded(quote))
    .map(({ at, words, source }) => ({ act: at.act, field: at.field, words: passageAround(words, source) }));
}

/**
 * The places of `source` that have the pieces of `words`, in the order they stand there, each with some letters on either
 * side: what `words` leaves out can be read as far as that, and what this leaves out in turn is marked the same.
 */
function passageAround(words, source) {
  const shown = piecesOf(words)
    .map(piece => ({ from: source.indexOf(piece), length: piece.length }))
    .map(({ from, length }) => [Math.max(from - SHOWN_AROUND, 0), Math.min(from + length + SHOWN_AROUND, source.length)])
    .sort(([one], [other]) => one - other)
    .reduce((joined, [from, to]) => {
      const last = joined.at(-1);
      if (last && from <= last[1]) last[1] = Math.max(last[1], to);
      else joined.push([from, to]);
      return joined;
    }, []);
  const text = shown.map(([from, to]) => source.slice(from, to)).join(LEFT_OUT);
  return (shown[0][0] > 0 ? LEFT_OUT : '') + text + (shown.at(-1)[1] < source.length ? LEFT_OUT : '');
}

/** So many letters have to agree before a place in a talk counts as the one that was meant. */
const LEAST_ALIKE = 2;
/** So many letters are shown on either side of a part of a turn that was given for the whole. */
const SHOWN_AROUND = 40;
/**
 * What `source` has where `words` were meant: the piece as long as they are that begins or ends as they do, whichever
 * agrees longer, within its line. `undefined` where nothing begins or ends so. Words that are all there were meant to be
 * a whole turn: then more of it is shown.
 */
function standingFor(words, source) {
  const at = source.indexOf(words);
  if (at >= 0) {
    const [before, after] = [source.slice(Math.max(at - SHOWN_AROUND, 0), at), source.slice(at, at + words.length + SHOWN_AROUND)];
    return (at > SHOWN_AROUND ? LEFT_OUT : '') + before + after + (at + after.length < source.length ? LEFT_OUT : '');
  }
  const begins = longestIn(source, words.length, length => words.slice(0, length));
  const ends = longestIn(source, words.length, length => words.slice(words.length - length));
  if (Math.max(begins, ends) < LEAST_ALIKE) return undefined;
  if (begins >= ends) {
    const from = source.indexOf(words.slice(0, begins));
    return source.slice(from, Math.min(from + words.length, endOfLine(source, from + begins)));
  }
  const to = source.indexOf(words.slice(words.length - ends)) + ends;
  return source.slice(Math.max(to - words.length, startOfLine(source, to - ends)), to);
}
const startOfLine = (source, to) => source.slice(0, to).lastIndexOf('\n') + 1;
function endOfLine(source, from) {
  const end = source.indexOf('\n', from);
  return end < 0 ? source.length : end;
}
/** The length of the longest piece that `source` has, where every shorter one is a part of the longer. */
function longestIn(source, most, pieceOf) {
  let least = 0;
  while (least < most) {
    const middle = Math.ceil((least + most) / 2);
    if (source.includes(pieceOf(middle))) least = middle;
    else most = middle - 1;
  }
  return least;
}
