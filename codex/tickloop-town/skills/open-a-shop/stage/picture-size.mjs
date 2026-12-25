import { readFileSync } from 'node:fs';

/** A WebP file says its size within its first bytes, in one of three ways. */
const HEAD_BYTES = 30;
const SIDE_BITS = 14,
  SIDE = 2 ** SIDE_BITS - 1;

/** How many pixels wide and high a WebP picture is; `undefined` when the file is none. */
export function sizeOfWebp(path) {
  const bytes = readFileSync(path),
    word = at => bytes.toString('latin1', at, at + 4);
  if (bytes.length < HEAD_BYTES || word(0) !== 'RIFF' || word(8) !== 'WEBP') return undefined;
  switch (word(12)) {
    case 'VP8 ':
      return [bytes.readUInt16LE(26) & SIDE, bytes.readUInt16LE(28) & SIDE];
    case 'VP8L': {
      const sides = bytes.readUInt32LE(21);
      return [(sides & SIDE) + 1, ((sides >>> SIDE_BITS) & SIDE) + 1];
    }
    case 'VP8X':
      return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
    default:
      return undefined;
  }
}
