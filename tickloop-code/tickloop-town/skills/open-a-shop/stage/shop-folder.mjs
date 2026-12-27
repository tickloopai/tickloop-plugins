import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { sizeOfWebp } from './picture-size.mjs';

/** The files of the shop in `directory`, as `readShop` takes them (shop-check.mjs). */
export function shopFolder(directory) {
  return {
    folder: basename(directory),
    has: path => existsSync(join(directory, path)),
    textOf: path => readFileSync(join(directory, path), 'utf8'),
    sizeOf: path => sizeOfWebp(readFileSync(join(directory, path))),
  };
}
