// What a shop may name and how large it is, read out of the stage as it is today: node values.mjs [people|things|houses|light|sound]
import format from '../format.json' with { type: 'json' };
import { BUILDS } from '../stage/actors.mjs';
import { BUILDINGS, FRONT, KERB, KINDS, ROOM } from '../stage/buildings.mjs';
import { NAMES } from '../stage/names.mjs';
import { MOVE_NEEDS, ROWS, THING_NEEDS } from '../stage/needs.mjs';
import register from '../stage/people.json' with { type: 'json' };
import { LAB } from '../stage/props-lab.mjs';
import { SHOWS } from '../stage/stage.mjs';
import { HOURS } from '../stage/hours.mjs';
import { readPalette } from '../stage/painter.mjs';
import './paper.mjs';

const list = all => all.join(', '), size = kind => `${kind} ${KINDS[kind].join('x')}`, hex = rgb => `#${rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
const { paints } = readPalette(), { least, letter } = format.read_seconds, forWords = NAMES.art.filter(kind => ROWS[kind]);
/** A usual size for what needs one; the stage says only that it does. */
const USUAL = { panel: { wide: 1.2 }, bar: { wide: 0.9, tall: 1.6 }, cup: { tall: 0.3 }, hat: { size: 1.2 }, metronome: { tall: 0.4 }, shutter: { wide: 2.6, tall: 1.7 }, sugar: { tall: 0.11 }, pocket: { tall: 0.3 }, doodle: { tall: 0.5 }, tests: { tall: 0.5 } };
const fieldsOf = ({ needs = [], may = [], only, pieces }) => [needs.length && `needs ${list(needs.map(one => [one].flat().join(' or ')))}`, may.length && `may have ${list(may)}`, only && `only for ${only}`, pieces && `"art" is a list of ${pieces.least}${pieces.most ? '' : ' or more'}`].filter(Boolean).join('; ');
const PARTS = {
  people: () => `mood      ${list(NAMES.moods)}
arms      ${list(NAMES.arms)}
holds     ${list(NAMES.holds)}
wears     ${list(NAMES.wears)}
do, head  ${list(NAMES.gestures)}
look      ahead, down, up, phone, reader, or the name of somebody or something on the stage
style     ${list(NAMES.styles)} (hair)
build     ${list(Object.keys(BUILDS))}
in the register   ${Object.entries(register).map(([id, { name }]) => `${id} ${name}`).join(', ')}`,
  things: () => `kind      ${list(NAMES.props.filter(kind => !(kind in LAB)))}
          made for one act, and hard to use elsewhere: ${list(Object.keys(LAB))}
fields    besides "kind", "at" and "shown"; no others:
${Object.entries(THING_NEEDS).map(([kind, fields]) => `  ${kind.padEnd(10)} ${fieldsOf(fields) || 'none'}${USUAL[kind] ? `; usually ${JSON.stringify(USUAL[kind])}` : ''}`).join('\n')}
what      ${list(NAMES.dressing)} (of a dressing)
do        ${NAMES.moves.map(name => `${name} ${SHOWS[name].lasts} s${fieldsOf(MOVE_NEEDS[name]) && ` (${fieldsOf(MOVE_NEEDS[name])})`}`).join(', ')}
art       a name begins with its kind; words ("text", a row for each \\n, two or three of them on ${list(Object.keys(ROWS).filter(kind => ROWS[kind].least))}) only on: ${forWords.map(size).join(', ')}
          only for pictures ("from"): ${NAMES.art.filter(kind => !forWords.includes(kind) && !NAMES.signs.includes(kind)).map(size).join(', ')}
          a piece cut out of a work ("from" with "cut") may have any name
          ${list(NAMES.signs)}: the signs of a house that has them, in "words" of the act: a name and a trade, a row each`,
  houses: () => `${Object.entries(BUILDINGS).map(([building, states]) => `${building}\n${Object.entries(states).map(([state, { wide, room }]) => {
    const { words, has_inside, has_sign } = NAMES.buildings[building][state];
    return `  ${state.padEnd(8)} lot ${wide} wide${room ? `, room open from s ${room[0]} to ${room[1]}` : ''}${has_inside ? ', has an inside' : ''}${has_sign ? `, has signs (${list(NAMES.signs)})` : ''}${words.length ? `, needs the words ${list(words)}` : ''}`;
  }).join('\n')}`).join('\n')}
room      y ${ROOM.back} (its back wall) to ${ROOM.front} (its sill), floor at z ${ROOM.floor}, ceiling at ${ROOM.top}
street    fronts at y ${FRONT}, pavement to y ${KERB}, then the road
paints    ${NAMES.paints.map((name, i) => `${name} ${hex(paints.slice(i * 3, i * 3 + 3))}`).join(', ')}
trade     ${list(NAMES.trades)} (of "mine")`,
  light: () => NAMES.hours.map(hour => `${hour.padEnd(9)} sky ${HOURS[hour].sky} to ${HOURS[hour].low}, night ${HOURS[hour].night}`).join('\n'),
  sound: () => `cue       ${list(NAMES.cues)}
voices    ${list(NAMES.voices)}; anybody else brings "voice"
moods     ${list(NAMES.spoken_moods)} (the third of "say")
sound     ${list(NAMES.sounds)} (of a shop or an act)
music     ${list(NAMES.music)} (of a shop); how full it is, 0 to 3, is the "music" of an act and of a beat
room      ${list(NAMES.rooms)} (of an act and of a beat)
a line    ${least} s + ${letter} s a letter, at least; ${format.line_letters} letters take ${(least + letter * format.line_letters).toFixed(1)} s`,
};
const [only] = process.argv.slice(2);
if (only && !PARTS[only]) throw new Error(`there are ${list(Object.keys(PARTS))}`);
console.log((only ? [only] : Object.keys(PARTS)).map(name => `== ${name}\n${PARTS[name]()}`).join('\n\n'));
