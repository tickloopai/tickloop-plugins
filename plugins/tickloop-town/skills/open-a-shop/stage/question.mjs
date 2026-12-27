const BLANK = /\{(\w+)\}/g;

/** The names of the blanks in a line, each once. */
export function blanksIn(line) {
  return [...new Set([...line.matchAll(BLANK)].map(([, name]) => name))];
}

/** The line with its blanks filled. */
export function fill(line, values) {
  return line.replace(BLANK, (_, name) => values[name]);
}

/** The line with its blanks as a reader sees them, to be filled. */
export function withBlanksToFill(line) {
  return line.replace(BLANK, '＿＿');
}

/** A space between Chinese and Latin letters. */
export function spaced(text) {
  return text.replace(/([\u4e00-\u9fff])([a-z0-9])/gi, '$1 $2').replace(/([a-z0-9])([\u4e00-\u9fff])/gi, '$1 $2');
}

/** The whole question 我也试一个 fills in, with the hints in its blanks. */
export function questionOf(mine) {
  return spaced(fill(mine.line, mine.hints) + mine.then);
}
