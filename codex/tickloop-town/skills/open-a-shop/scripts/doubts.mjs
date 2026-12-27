// What the stage's own check.mjs does not ask: node doubts.mjs <folder of a shop> [<act> ...] [--to-share]
// look: judge it with your own eyes. --to-share: a rehearsal, a talk without its link, or anything a whole shop has and this one lacks, is a FAIL.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { KINDS, LETTERING } from '../stage/buildings.mjs';
import { eyeOf, HUD_HIGH, kindOf, PLAY_BAR } from '../stage/place.mjs';
import { lookAt } from '../stage/painter.mjs';
import { lengthOf } from './paper.mjs';
import { shopIn, standing } from './shop.mjs';

const words = process.argv.slice(2), isToShare = words.includes('--to-share'), [folder, ...asked] = words.filter(word => word !== '--to-share');
if (!folder) throw new Error('node doubts.mjs <folder of a shop> [<act> ...] [--to-share]');

const GOES = ['hide', 'flip-away', 'blown', 'swept'];
const WINDOWS = [[390, 800], [1280, 756]], LATE = 0.75; // pixels; the part of a beat at which it is looked at
const FILLED = { row: 0.92, width: 0.88 }; // of a row and of the width, by letters at most, as street.mjs has it
const SMALL_LETTERS = 15, SHOWN_QUESTION = 50, AT_ONCE = 0.05, OPENS_WITHIN = 3; // pixels; letters on the telephone; seconds; seconds
const NEAREST = 0.4; // units before the eye
const HALF_A_BODY = 0.42, COVERED = 0.2, SPOTS = [0.1, 0.3, 0.5, 0.7, 0.9]; // units; the part of a panel that may be hidden; where on a panel it is asked
let faults = 0, doubts = 0;
const stepsOf = change => [change].flat();
const fail = what => { faults += 1; console.log(`FAIL ${what}`); }, look = what => { doubts += 1; console.log(`look ${what}`); };

/** Where points of the street, [s, y, z], lie in a view. */
function eyeFor(view) {
  const m = lookAt(eyeOf(view), view.to), { far, u, x, y } = view;
  return ([s, py, pz]) => {
    const row = r => m[r] * -s + m[4 + r] * py + m[8 + r] * pz + m[12 + r], deep = -row(2);
    return deep < NEAREST ? [-1, -1] : [x + (row(0) * u * far) / deep, y - (row(1) * u * far) / deep];
  };
}
/** What the pictures of an act may lack, on an upright and on a wide window. */
function seen({ id, staging }, stage, middle) {
  const { props = {}, cast, art = {} } = staging, opens = stage.beats.find(beat => beat.say || beat.note)?.start ?? Infinity;
  if (opens > OPENS_WITHIN) look(`${id}: nothing is said in the first three seconds`);
  /** Whether a thing is on the stage when a beat begins. */
  const isStanding = (name, until) => stage.beats.slice(0, stage.beats.indexOf(until)).reduce((is, beat) => (beat.props?.[name] ? !stepsOf(beat.props[name]).some(step => GOES.includes(step.do)) : is), props[name].shown !== false);
  for (const beat of stage.beats) {
    if (beat.asks && [...beat.asks].length > SHOWN_QUESTION) look(`${id}, beat ${beat.name}: ${[...beat.asks].length} letters do not fit the telephone; shorten the question with ……`);
    if (beat.shot?.on === 'screen') continue; // the question is all there is to see
    for (const [W, H] of WINDOWS) {
      const window = kindOf(W, H), where = `${id}, beat ${beat.name} (${window})`, t = beat.start + beat.seconds * LATE, view = stage.view(t, W, H), at = eyeFor(view);
      const isSeen = point => (([x, y]) => x > 0 && x < W && y > HUD_HIGH && y < H - PLAY_BAR[window])(at(point));
      const heads = Object.keys(cast).filter(name => isSeen(stage.headOf(name, t)));
      const comes = Object.entries(beat.props ?? {}).filter(([, change]) => !stepsOf(change).some(step => GOES.includes(step.do) || step.over <= AT_ONCE)).map(([name]) => name);
      const middleOf = name => {
        const [s, y, z] = stepsOf(beat.props?.[name] ?? []).findLast(step => step.to)?.to ?? props[name].at, { tall, wide = 0.5 } = props[name];
        return [middle + s, y, z + (tall ?? wide * 0.3) / 2];
      };
      const shown = comes.filter(name => isSeen(middleOf(name)));
      if (beat.say?.[0] in cast && !heads.includes(beat.say[0])) look(`${where}: ${stage.calledOf(beat.say[0])} speaks and is not in the picture`);
      const unseen = comes.filter(name => !shown.includes(name) && !isStanding(name, beat)); // what stood there already goes
      if (unseen.length) look(`${where}: ${unseen.map(name => `"${name}"`).join(', ')} ${unseen.length > 1 ? 'come and are' : 'comes and is'} not in the picture`);
      for (const name of shown.filter(one => props[one].kind === 'panel')) {
        const [s, y, z] = middleOf(name), { wide } = props[name], high = (wide * KINDS[props[name].art.split('-')[0]]?.[1]) / KINDS[props[name].art.split('-')[0]]?.[0] || wide * 0.3;
        for (const who of heads) {
          const [hs, hy, top] = stage.headOf(who, t);
          if (hy <= y) continue;
          const [[left, up], [right, low]] = [at([hs - HALF_A_BODY, hy, top]), at([hs + HALF_A_BODY, hy, 0])];
          const spots = SPOTS.flatMap(i => SPOTS.map(j => at([s + (i - 0.5) * wide, y, z + (j - 0.5) * high])));
          const hidden = spots.filter(([x, y]) => x > left && x < right && y > up && y < low).length / spots.length;
          if (hidden > COVERED) look(`${where}: ${stage.calledOf(who)} stands before "${name}" and hides some ${Math.round(hidden * 100)} per cent of it`);
        }
      }
      if (!beat.asks && !heads.length && !Object.keys(props).some(name => isSeen(middleOf(name)))) look(`${where}: nobody and nothing of the act is in the picture`);
      for (const name of shown)
        for (const words of [props[name].art, props[name].label].flat().filter(one => art[one]?.text)) {
          const kind = words.split('-')[0], [wide, tall] = KINDS[kind], rows = art[words].text.split('\n'), longest = Math.max(...rows.map(lengthOf));
          const high = (Math.min(LETTERING[kind]?.[2] ?? 80, (tall / rows.length) * FILLED.row, (wide * FILLED.width) / longest) * (props[name].wide ?? 1) * view.u) / wide;
          if (high < SMALL_LETTERS) look(`${where}: the letters of "${name}" are ${high.toFixed(0)} pixels high`);
        }
    }
  }
}

const directory = resolve(folder), { shop, street, missing } = shopIn(folder), acts = shop.acts.filter(({ id }) => !asked.length || asked.includes(id));
for (const id of asked) if (!shop.acts.some(act => act.id === id)) throw new Error(`no act "${id}" in ${shop.id}`);
for (const act of acts) {
  if (act.asks === undefined) continue;
  const isRehearsal = missing.some(one => one.code === 'no_record' && one.act === act.id) || JSON.parse(readFileSync(join(directory, `records/${act.id}.json`), 'utf8')).rehearsal;
  if (isRehearsal) (isToShare ? fail : look)(`${act.id}: a rehearsal: the talk was never held, and nobody else may see the act`);
  else if (!act.replay && !act.case) (isToShare ? fail : look)(`${act.id}: the talk has no "replay" yet: the person shares it and gives you the link`);
}
if (isToShare) for (const { sentence } of missing) fail(`still missing: ${sentence}`);
const { plan, built } = standing(street);
for (const act of acts) {
  const lot = `${shop.id}/${act.id}`, stands = `${shop.id}/${act.staging.stands ?? act.id}`;
  seen(act, built.stages[lot], plan.lots[street.lots.findIndex(({ id }) => id === stands)].s);
}
console.log(`${acts.length} ${acts.length === 1 ? 'act' : 'acts'}: ${faults} faults, ${doubts} to look at`);
process.exitCode = faults ? 1 : 0;
