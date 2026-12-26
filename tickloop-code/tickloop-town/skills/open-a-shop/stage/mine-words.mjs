import words from './mine.json' with { type: 'json' };
import { OWN_ACCENT } from './paint.mjs';
import { fill, spaced } from './question.mjs';

const { trades, other, copy } = words;

/* ---------- What was written ---------- */
const SIGN_ROOM = 20,
  WORDS_ROOM = 40,
  BLANK_ROOM = 16; // in wide letters; a Latin one counts half
const MOST_POINTS = 44; // of a name in the first words: with these all of them stay within 120 letters, whatever was written
const SPEECH_LETTERS = 14,
  ROW_ROOM = 8;
const graphemes = text => [...new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(text)].map(({ segment }) => segment);
const roomOf = letter => (/^[\u0020-\u024f]$/.test(letter) ? 0.5 : 1),
  lengthOf = text => graphemes(text).reduce((sum, letter) => sum + roomOf(letter), 0);
function cut(text, room, points = Infinity) {
  if (lengthOf(text) <= room && [...text].length <= points) return text;
  let left = room - 1,
    kept = '';
  for (const letter of graphemes(text)) {
    left -= roomOf(letter);
    if (left < 0 || [...kept, ...letter].length >= points) break;
    kept += letter;
  }
  return `${kept.trimEnd()}…`;
}
/* Control and direction marks, halves of letters and towers of accents go; a joined emoji stays whole. */
const clean = text =>
  text
    .toWellFormed()
    .replace(/\ufffd/g, '')
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/(?!\u200d)\p{Cf}|\p{Co}/gu, '')
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();
const plain = text => text.toLowerCase().replaceAll('\ufe0f', '');
const KEYS = trades
  .flatMap(trade =>
    trade.keys.split(' ').map(key => ({ trade, key, word: plain(key.replace('^', '')), isFirst: key.startsWith('^'), isLatin: /^[a-zé]+$/i.test(key) })),
  )
  .sort((a, b) => b.word.length - a.word.length);
/*
 * What is said before the name goes. A name may itself begin with a measure word or with 开, so a measure goes only where
 * it is not the first letter of a common word, and 开 alone only before the name of a trade (开花店), one of two letters
 * or more: of what else begins with it (开明书店, 开花面包店) no letter is lost.
 */
const NOT_A_MEASURE = '家(?:[具常政乡庭纺用]|教(?!育)|装(?!修)|居(?!酒)|电(?![影器]))|个(?:人(?!像)|性)|门[口窗锁诊]',
  TRADE = KEYS.filter(({ word }) => word.length > 1)
    .map(({ word }) => word)
    .join('|');
const MEASURE = '[家个间所门档款]',
  WANT = '(?:我们?)?(?:也|就)?(?:想要?|要|打算|准备)',
  DO = '[开办做搞弄]';
const OPENING = new RegExp(
  [
    `^(?!开门)(?:${WANT}|我们?)?(?:也|就)?(?:${DO}?一${MEASURE}|${DO}(?!${NOT_A_MEASURE})${MEASURE})(?=.)`,
    `^(?:我们?)?(?:也|就)?想?要(?!${NOT_A_MEASURE})${MEASURE}(?=.)`,
    `^${WANT}${DO}(?=.)`,
    `^开(?=${TRADE})(?=[^的]*[店馆铺厅室吧坊])`,
    "^(?:i(?:'d| would)? (?:want|like) to |let me )(?:open|start|run) (?:an? |my )?",
    '^(?:open|start|run) (?:an? |my )',
    '^(?:an?|the|my) (?=\\w)',
  ].join('|'),
  'i',
);
const nameIn = text =>
  clean(clean(text).replace(OPENING, ''))
    .replace(/[，。、！？!?,.;；：:\s]+$/, '')
    .replace(/^[，。、！？!?,.;；：:\s]+/, '');
const firstClause = name => {
  const [first] = name.split(/[，。！？；\n]|, /);
  return lengthOf(first) >= 2 ? first.trim() : name;
};
const JOINS = /加|和|兼|与|跟|带|及|顺便|也|还|白天|晚上|[+&＋/、|×]| and | with /i;
/*
 * The trades in a line, each letter counted once, the longest word first. The last names the house, as the language
 * does (宠物摄影), unless the two are joined (书店加咖啡).
 */
function tradesIn(name) {
  let left = plain(name);
  const found = [];
  for (const { trade, word, isFirst, isLatin } of KEYS) {
    const at = isLatin ? left.search(new RegExp(`(?<![a-zé])${word}(?![a-zé])`)) : isFirst ? (left.startsWith(word) ? 0 : -1) : left.lastIndexOf(word);
    if (at < 0) continue;
    found.push({ trade, word, at, isFirst });
    left = left.slice(0, at) + '\0'.repeat(word.length) + left.slice(at + word.length);
  }
  found.sort((a, b) => a.at - b.at);
  if (!found.length) return { trade: other, word: '' };
  const isJoined = found.length > 1 && JOINS.test(plain(name).slice(found[0].at + found[0].word.length, found.at(-1).at)),
    main = isJoined || found[0].isFirst ? found[0] : found.at(-1),
    second = found.find(({ trade }) => trade !== main.trade)?.trade;
  return { trade: main.trade, word: main.word, second, isJoined: isJoined && !!second, isWhole: found.length > 1 && !left.replaceAll('\0', '').trim() }; // whole: nothing but the names of trades
}

/* ---------- The first words, as the visitor would write them ---------- */
const ENDS_AS_PLACE =
  /(店|馆|铺子?|坊|屋|吧|厅|室|社|所|行|院|园|公司|中心|站|摊子?|楼|堂|房|厂|超市|民宿|咖啡|咖|频道|账号|公众号|播客|节目|电台|课|(?<![上下加值])班|学校|地方|农场|果园|菜园|shop|store|caf[eé]|bar|studio|restaurant|bakery|gym|hotel|school|club|channel|podcast|clinic|salon|house|room|lab|agency|class|company|inn|pub)$/i;
const FOR_SOMEONE = /^([给为].{1,8}?)开的(.+)$/;
const IS_A_DEED = /^(帮|修|教|给|替|专门|只|陪|代|送|收|租|让|洗|讲|拍|画|写|带|做)|卖/;
const hasLetters = name => /[\p{L}\p{N}]/u.test(name);
const measureOf = clause =>
  Object.entries(words.measures)
    .filter(([end]) => clause.endsWith(end))
    .sort(([x], [y]) => y.length - x.length)[0]?.[1];
/* Whether 开一家… can be said of it: not of a channel, a class or a deed. */
function isAShop(name) {
  const clause = firstClause(name);
  return ['一家', '一间'].includes(measureOf(clause) ?? tradesIn(name).trade.a ?? '一家') && (ENDS_AS_PLACE.test(clause) || !IS_A_DEED.test(clause));
}
function openingOf(name, { trade, word, isJoined, isWhole }) {
  const clause = firstClause(name),
    act = trade.do ?? '开',
    a = trade.a ?? '一家',
    noun = trade.nounBy?.[word] ?? trade.noun,
    isPlace = ENDS_AS_PLACE.test(clause);
  const gift = name.match(FOR_SOMEONE);
  if (gift && isPlace) return `我想${gift[1]}${openingOf(gift[2], { trade, word, isJoined, isWhole }).slice('我想'.length)}`;
  const measure = measureOf(clause) ?? a;
  if (plain(clause) === word && !isPlace) return `我想${act}${a}${noun}${name.slice(clause.length)}。`;
  if (IS_A_DEED.test(clause) && !isPlace) return `我想${act}${a}${isJoined ? other.noun : noun}，${name}。`;
  const isActSaidTwice = act === '开' && clause.startsWith(act); // 开一家开… cannot be said
  if (isWhole && !isPlace && !trade.a) return `我想${act}${a}${name}${other.noun}。`;
  return (isPlace || isJoined) && !isActSaidTwice ? `我想${act}${measure}${name}。` : `我想${act}${a}${noun}，名字叫「${name}」。`;
}
function lotWords(name, found) {
  if (!name) return `${words.empty.open}${words.empty.ask}`;
  if (!hasLetters(name) && found.trade === other) return `${fill(words.signOnly.open, { name: cut(name, BLANK_ROOM, MOST_POINTS) })}${words.signOnly.ask}`;
  return spaced(`${openingOf(cut(name, WORDS_ROOM, MOST_POINTS), found)}${found.trade.ask}`);
}

/*
 * The shop: everything about it follows from the line, so the same words always build the same house
 */
const seedOf = text => {
  let h = 2166136261;
  for (const c of text) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const diceOf = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hex = (hue, full, light) => {
  const f = n => {
    const k = (n + hue / 30) % 12,
      a = full * Math.min(light, 1 - light);
    return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};
const HERO_HIGH = 1.95; // units, as the heroine of the acts
const HAIR_OF_KEEPER = ['dark', 'trunk', 'grey'],
  COATS_OF_KEEPER = ['sun', 'pink', 'blue', 'leaf', 'white', 'brick'];
/*
 * Colours that go together, each hue, fullness, light: wall, trim, accent. The name moves them a little, so that no two
 * houses have the same.
 */
const COLOURS = [
  [
    [40, 0.75, 0.82],
    [160, 0.35, 0.28],
    [155, 0.45, 0.38],
  ],
  [
    [14, 0.55, 0.62],
    [38, 0.8, 0.92],
    [190, 0.45, 0.4],
  ],
  [
    [158, 0.42, 0.25],
    [40, 0.7, 0.9],
    [28, 0.85, 0.6],
  ],
  [
    [204, 0.6, 0.74],
    [204, 0.4, 0.96],
    [8, 0.8, 0.64],
  ],
  [
    [44, 0.85, 0.7],
    [20, 0.4, 0.3],
    [6, 0.7, 0.58],
  ],
  [
    [348, 0.6, 0.8],
    [345, 0.3, 0.3],
    [350, 0.6, 0.5],
  ],
  [
    [222, 0.42, 0.3],
    [42, 0.8, 0.88],
    [44, 0.95, 0.62],
  ],
  [
    [160, 0.4, 0.74],
    [160, 0.5, 0.95],
    [18, 0.8, 0.62],
  ],
  [
    [262, 0.45, 0.78],
    [262, 0.3, 0.3],
    [40, 0.9, 0.62],
  ],
  [
    [8, 0.5, 0.45],
    [36, 0.7, 0.9],
    [170, 0.35, 0.36],
  ],
  [
    [22, 0.4, 0.28],
    [36, 0.6, 0.88],
    [352, 0.65, 0.66],
  ],
  [
    [184, 0.42, 0.42],
    [45, 0.7, 0.92],
    [45, 0.92, 0.62],
  ],
  [
    [320, 0.3, 0.34],
    [30, 0.6, 0.9],
    [28, 0.85, 0.64],
  ],
  [
    [72, 0.3, 0.62],
    [70, 0.4, 0.94],
    [14, 0.65, 0.52],
  ],
];
const HUE_MOVES = 18,
  LIGHT_MOVES = 0.06;
function lookOf(name) {
  const dice = diceOf(seedOf(name)),
    pick = all => all[Math.floor(dice() * all.length)],
    turn = (dice() - 0.5) * HUE_MOVES,
    [wall, trim, accent] = pick(COLOURS).map(([hue, full, light]) => hex((hue + turn + 360) % 360, full, light + (dice() - 0.5) * LIGHT_MOVES));
  return {
    wall,
    trim,
    accent,
    sign: pick(['wall', 'cream', 'dark', 'accent']),
    edge: pick([0, 1, 2]),
    door: pick([-1, 1]),
    awning: pick([0, 1, 2]),
    storey: pick([0, 1, 1]),
    roof: pick([0, 1, 2, 3]),
    panes: pick([3, 4, 5]),
    person: {
      tall: HERO_HIGH,
      coat: pick(COATS_OF_KEEPER),
      hair: pick(HAIR_OF_KEEPER),
      style: pick(['short', 'bun', 'curls', 'ponytail']),
      build: pick(['plain', 'flared', 'round']),
      glasses: dice() < 0.3,
      scarf: OWN_ACCENT,
    },
  }; // as in people.json
}
/*
 * The shop a visitor gets who wrote `values` into the line of `act`, the `mine` of an act or the empty lot
 * (`words.lot`).
 */
function shopOf(act, values) {
  const known = Object.fromEntries(Object.keys(act.hints).map(key => [key, nameIn(values[key] ?? '')])),
    isLot = act === words.lot,
    given = Object.fromEntries(Object.entries(act.hints).map(([key, hint]) => [key, known[key] || hint]));
  const name = isLot ? known.shop : fill(act.sign, given),
    found = act.trade ? { trade: trades.find(trade => trade.id === act.trade) } : tradesIn(fill(act.about ?? act.sign, isLot ? known : given)),
    isEmpty = !name;
  const sign = cut(firstClause(name || words.empty.name), SIGN_ROOM),
    blanks = Object.fromEntries(Object.entries(given).map(([key, value]) => [key, cut(value, BLANK_ROOM, BLANK_ROOM)]));
  const { trade, second } = found,
    [who, said] = isEmpty ? words.empty.says : trade.says;
  return {
    values: known,
    name: sign,
    trade,
    second,
    who,
    said: act.words?.says ?? said,
    line: act.words?.line ?? (isEmpty ? words.empty.line : trade.line),
    couplet: act.words?.couplet ?? trade.couplet,
    made: act.words?.made ?? copy.made,
    look: lookOf(name || words.empty.name),
    message: isLot ? lotWords(name, found) : spaced(`${fill(act.line, blanks)}${act.then}`),
  };
}

export { HERO_HIGH, ROW_ROOM, SPEECH_LETTERS, copy, cut, graphemes, isAShop, lengthOf, roomOf, shopOf };
