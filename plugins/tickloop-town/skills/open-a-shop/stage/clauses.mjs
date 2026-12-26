/*
 * Where a question that fills the whole picture may break: between its clauses, and in a clause that is too long for one
 * line between its words.
 */

const CLAUSES = /.+?(?:(?:[，。？！、；]|……)+|$)/gs;
/** A number stays with what it counts. */
const QUANTITY = /(?:\d+|[一两二三四五六七八九十几哪那这每]) ?(?:个月|小时|[个家张页件条号点天周年杯次位间])/g;
/** Never at the beginning of a line; 了三 of 听了三个 comes as one word. */
const PARTICLE = /^(?:[的了吧吗呢]$|了[\d一两二三四五六七八九十几])/;
/** Never at the end of a line: 不一样 comes as two words. */
const BEFORE_ITS_WORD = /^[不没]$/;
const STOPS_AT_THE_END = /[，。？！、；…]*$/;
const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });

function wordsOf(clause) {
  const counted = [...clause.matchAll(QUANTITY)].map(({ index, 0: { length } }) => [index, index + length]),
    lastLetter = clause.search(STOPS_AT_THE_END) - 1,
    words = [];
  let at = 0,
    isHeld = false;
  for (const { segment } of segmenter.segment(clause)) {
    // 看得清 and 要用上 end in a word of one letter, which would stand on a line alone.
    const isBound = isHeld || PARTICLE.test(segment) || at === lastLetter || counted.some(([from, to]) => at > from && at < to);
    if (words.length && isBound) words.push(words.pop() + segment);
    else words.push(segment);
    // 新开的 comes as three words.
    if (segment === '的' && words.at(-1).length === 2 && words.at(-2)?.length === 1) words.push(words.splice(-2).join(''));
    isHeld = BEFORE_ITS_WORD.test(segment);
    at += segment.length;
  }
  return words;
}

/** The clauses of a question, each as its words; joined, they are the question again. */
export const clausesOf = question => question.match(CLAUSES).map(wordsOf);
