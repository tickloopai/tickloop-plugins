// Turns a photograph of a work, PNG, JPEG or WebP, into the WebP a shop holds: node photo.mjs <picture> <picture.webp> [<widest>]
// It is made no wider than `widest` pixels (1280), and never larger than it was.
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fitted, ink, read, save } from './picture.mjs';

const WIDEST = 1280, BYTES = 4;
const [from, to, widest = WIDEST] = process.argv.slice(2);
if (!to?.endsWith('.webp')) throw new Error('node photo.mjs <picture> <picture.webp> [<widest>]');
const file = readFileSync(from);

/** Width and height as a JPEG writes them, in the first frame header. */
function sizeOfJpeg() {
  for (let at = 2; at < file.length; at += 2 + file.readUInt16BE(at + 2)) {
    const marker = file[at + 1], isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) return [file.readUInt16BE(at + 7), file.readUInt16BE(at + 5)];
  }
  throw new Error(`${from}: a JPEG without a size`);
}
function opened() {
  if (file.toString('latin1', 8, 12) === 'WEBP') return read(from);
  const isPng = file.toString('latin1', 1, 4) === 'PNG', isJpeg = file.readUInt16BE(0) === 0xffd8;
  if (!isPng && !isJpeg) throw new Error(`${from} is neither PNG nor JPEG nor WebP`);
  const [w, h] = isPng ? [file.readUInt32BE(16), file.readUInt32BE(20)] : sizeOfJpeg();
  const empty = { w, h, data: new Uint8Array(w * h * BYTES) };
  return ink(empty, `<image width="${w}" height="${h}" href="data:image/${isPng ? 'png' : 'jpeg'};base64,${file.toString('base64')}"/>`);
}
const picture = opened(), w = Math.min(+widest, picture.w), h = Math.round((picture.h * w) / picture.w);
mkdirSync(dirname(to), { recursive: true });
save(to, w === picture.w ? picture : fitted(picture, [0, 0, picture.w, picture.h], w, h));
console.log(`${to}: ${w} x ${h}`);
