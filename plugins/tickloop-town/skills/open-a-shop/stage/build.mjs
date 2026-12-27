// Builds a page that plays a shop: node build.mjs <folder of a shop> [--to <page.html>]
// One file with everything in it: it opens from the disk, and asks no other site for anything. A half-made shop is built
// too, and what it still lacks is named; what is wrong in a shop is refused.
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Script } from 'node:vm';
import { escaped, pageBody } from './page.mjs';
import './scene.mjs'; // not used here: Node then refuses, with file and line, a name that a module of the page asks for or exports and that is not there
import { readShop } from './shop-check.mjs';
import { shopFolder } from './shop-folder.mjs';
import { streetOf } from './town.mjs';

const STAGE = dirname(fileURLToPath(import.meta.url));
const PRODUCT = 'https://tickloop.ai';
const PAGE = 'town.html';

const NAMES_FROM = /^import \{([^}]+)\} from '\.\/(.+?)';$/gm;
const JSON_FROM = /^import (\w+) from '\.\/(.+?)' with \{ type: 'json' \};$/gm;
const EXPORT_LIST = /^export \{([^}]+)\};$/gm;
const EXPORT = /^export (function|const) (\w+)/gm;
const RENAMED = /(\w+)\s+as\s+(\w+)/g;
const variableOf = file => `$${file.replace(/\W/g, '_')}`;

/** A value as it may stand in a script of a page. */
const inScript = value => JSON.stringify(value).replaceAll('<', '\\u003c');

/** `script` as it is, once it parses: a browser shows a page whose script does not without a word, and nothing on it plays. */
function parsed(script, filename, lineOffset = 0) {
  try {
    new Script(script, { filename, lineOffset });
  } catch (error) {
    throw new Error(`The page would not play.\n${error.stack}`, { cause: error });
  }
  return script;
}

/** One script out of the module `entry` and all it imports: each becomes a function that answers what it exports. */
export function bundleOf(entry) {
  const parts = new Map();
  const add = file => {
    if (parts.has(file)) return;
    const text = readFileSync(join(STAGE, file), 'utf8');
    if (file.endsWith('.json')) {
      parts.set(file, `const ${variableOf(file)} = ${inScript(JSON.parse(text))};`);
      return;
    }
    for (const [, , from] of [...text.matchAll(NAMES_FROM), ...text.matchAll(JSON_FROM)]) add(from);
    const listed = [...text.matchAll(EXPORT_LIST)].map(([, names]) => `...{${names.replace(RENAMED, '$2: $1')}}`);
    const exported = [...listed, ...[...text.matchAll(EXPORT)].map(([, , name]) => name)];
    const body = text
      .replace(NAMES_FROM, (_, names, from) => `const {${names.replace(RENAMED, '$1: $2')}} = ${variableOf(from)};`)
      .replace(JSON_FROM, (_, name, from) => `const ${name} = ${variableOf(from)};`)
      .replace(EXPORT_LIST, list => list.replace(/.+/g, '')) // its lines stay, so that a place named is the one in the file
      .replace(EXPORT, '$1 $2');
    const unread = body.search(/^(import|export)\b/m);
    if (unread >= 0) throw new Error(`${file}:${body.slice(0, unread).split('\n').length}: an import or export in a form the build does not read`);
    // The wrapper takes one line before the module's first.
    parts.set(file, parsed(`const ${variableOf(file)} = (() => {\n${body}\nreturn { ${exported.join(', ')} };\n})();`, file, -1));
  };
  add(entry);
  return [...parts.values()].join('\n');
}

/** The page that plays the shop in `directory`, and what it still lacks (`missing`). */
export function buildPage(directory) {
  const missing = [];
  const shop = readShop(shopFolder(directory), { missing });
  const pictureAt = (_, path) => `data:image/webp;base64,${readFileSync(join(directory, path)).toString('base64')}`;
  const street = streetOf(shop, {
    pictureAt,
    replayAt: (shop, act) => act.replay ?? (act.case && `${PRODUCT}/town/${shop.id}/${act.id}/replay`),
    cardAt(shop, act) {
      const card = `cards/${act.id}.webp`;
      return existsSync(join(directory, card)) ? pictureAt(shop, card) : undefined;
    },
  });
  // Each module has been parsed; the whole shows whether two of them got the same variable, as `a-b.mjs` and `a_b.mjs` would.
  const script = parsed(
    `${bundleOf('scene.mjs')}
${variableOf('scene.mjs')}.openTown(${inScript(street)}, { start: question => '${PRODUCT}/new?prompt=' + encodeURIComponent(question) });`,
    'the script of the page',
  );
  const page = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaped(shop.name)} · Tickloop 小镇</title>
<style>
${readFileSync(join(STAGE, 'stage.css'), 'utf8')}</style></head>
<body class="stage">
${pageBody(street)}
<script>
${script}
</script>
</body></html>
`;
  return { page, missing };
}

const [, started] = process.argv;
// Node names a module by its real path, whatever link it was started through.
if (started && existsSync(started) && import.meta.url === pathToFileURL(realpathSync(started)).href) {
  const directories = process.argv.slice(2);
  const flag = directories.indexOf('--to');
  const [, to = PAGE] = flag < 0 ? [] : directories.splice(flag, 2);
  if (directories.length !== 1) throw new Error('A page plays one shop: node build.mjs <folder of a shop> [--to <page.html>]');
  const { page, missing } = buildPage(resolve(directories[0]));
  writeFileSync(to, page);
  for (const { sentence } of missing) console.log(`still missing: ${sentence}`);
  console.log(`built ${basename(to)}: ${Math.ceil(Buffer.byteLength(page) / 1024)} KB`);
}
