// Builds a page that plays shops: node build.mjs <folder of a shop> [<folder of a shop> ...] [--to <page.html>]
// One file with everything in it: it opens from the disk, and asks no other site for anything. A half-made shop is built
// too, and what it still lacks is named; what is wrong in a shop is refused.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { escaped, pageBody } from './page.mjs';
import { readShop } from './shop-check.mjs';
import { streetOf } from './town.mjs';

const STAGE = dirname(fileURLToPath(import.meta.url));
const PRODUCT = 'https://tickloop.ai';
const PAGE = 'town.html';

const NAMES_FROM = /^import \{([^}]+)\} from '\.\/(.+?)';$/gm;
const JSON_FROM = /^import (\w+) from '\.\/(.+?)' with \{ type: 'json' \};$/gm;
const EXPORT_LIST = /^export \{([^}]+)\};$/gm;
const EXPORT = /^export (function|const) (\w+)/gm;
const variableOf = file => `$${file.replace(/\W/g, '_')}`;

/** A value as it may stand in a script of a page. */
const inScript = value => JSON.stringify(value).replaceAll('<', '\\u003c');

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
    const listed = [...text.matchAll(EXPORT_LIST)].flatMap(([, names]) => names.split(',').map(name => name.trim()).filter(Boolean));
    const exported = [...listed, ...[...text.matchAll(EXPORT)].map(([, , name]) => name)];
    const body = text
      .replace(NAMES_FROM, (_, names, from) => `const {${names.replaceAll(' as ', ': ')}} = ${variableOf(from)};`)
      .replace(JSON_FROM, (_, name, from) => `const ${name} = ${variableOf(from)};`)
      .replace(EXPORT_LIST, '')
      .replace(EXPORT, '$1 $2');
    if (/^(import|export) /m.test(body)) throw new Error(`${file}: an import or export in a form the build does not read`);
    parts.set(file, `const ${variableOf(file)} = (() => {\n${body}\nreturn { ${exported.join(', ')} };\n})();`);
  };
  add(entry);
  return [...parts.values()].join('\n');
}

/** The page that plays the shop in `directory`, and what it still lacks (`missing`). */
export function buildPage(directory) {
  const missing = [];
  const shop = readShop(directory, { missing });
  const pictureAt = (_, path) => `data:image/webp;base64,${readFileSync(join(directory, path)).toString('base64')}`;
  const street = streetOf(shop, {
    pictureAt,
    replayAt: (shop, act) => act.replay ?? (act.case && `${PRODUCT}/town/${shop.id}/${act.id}/replay`),
    cardAt(shop, act) {
      const card = `cards/${act.id}.webp`;
      return existsSync(join(directory, card)) ? pictureAt(shop, card) : undefined;
    },
  });
  const page = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaped(shop.name)} · Tickloop 小镇</title>
<style>
${readFileSync(join(STAGE, 'stage.css'), 'utf8')}</style></head>
<body class="stage">
${pageBody(street)}
<script>
${bundleOf('scene.mjs')}
${variableOf('scene.mjs')}.openTown(${inScript(street)}, { start: question => '${PRODUCT}/new?prompt=' + encodeURIComponent(question) });
</script>
</body></html>
`;
  return { page, missing };
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
  const directories = process.argv.slice(2);
  const flag = directories.indexOf('--to');
  const [, to = PAGE] = flag < 0 ? [] : directories.splice(flag, 2);
  if (directories.length !== 1) throw new Error('A page plays one shop: node build.mjs <folder of a shop> [--to <page.html>]');
  const { page, missing } = buildPage(resolve(directories[0]));
  writeFileSync(to, page);
  for (const one of missing) console.log(`still missing: ${one}`);
  console.log(`built ${basename(to)}: ${Math.ceil(Buffer.byteLength(page) / 1024)} KB`);
}
