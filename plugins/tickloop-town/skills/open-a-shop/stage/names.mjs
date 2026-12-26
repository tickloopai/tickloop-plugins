import { ARMS, BUILDS, HATS, HELD, MOODS, STYLES } from './actors.mjs';
import { BUILDINGS, DRESSING, KINDS, SIGNS } from './buildings.mjs';
import { HOURS } from './hours.mjs';
import words from './mine.json' with { type: 'json' };
import { MUSIC, ROOMS } from './music.mjs';
import { PAINT } from './paint.mjs';
import { CUES, SPEAKERS, MOODS as SPOKEN_MOODS } from './score.mjs';
import { PLACES } from './sound.mjs';
import { DOES, SHOWS, THINGS } from './stage.mjs';

const NOTHING = 'nothing';

/** The names a shop may use, each read from the table the stage plays it by: what is not here cannot be played. */
export const NAMES = {
  /** The states of each kind of house, with the words it cannot do without there. */
  buildings: Object.fromEntries(
    Object.entries(BUILDINGS).map(([building, states]) => [
      building,
      Object.fromEntries(Object.entries(states).map(([state, { needs = [], inside, hasSign }]) => [state, { words: needs, has_inside: !!inside, has_sign: !!hasSign }])),
    ]),
  ),
  /** The words that stand on the signs beside and above a house that has them. */
  signs: SIGNS,
  paints: PAINT,
  /** The kinds of pictures and lettering; a name in `art`, `words` or `pictures` begins with one. */
  art: Object.keys(KINDS),
  sounds: Object.keys(PLACES),
  /** What a shop may have under its acts, and where a beat may be. */
  music: Object.keys(MUSIC),
  rooms: Object.keys(ROOMS),
  hours: Object.keys(HOURS),
  styles: STYLES,
  builds: Object.keys(BUILDS),
  /** Who has a voice of their own without bringing one. */
  voices: Object.keys(SPEAKERS),
  moods: Object.keys(MOODS),
  /** The moods somebody can speak in; a face knows more. */
  spoken_moods: Object.keys(SPOKEN_MOODS),
  arms: Object.keys(ARMS),
  holds: [NOTHING, ...Object.keys(HELD)],
  wears: [NOTHING, ...Object.keys(HATS)],
  gestures: Object.keys(DOES),
  props: Object.keys(THINGS),
  dressing: Object.keys(DRESSING),
  moves: Object.keys(SHOWS),
  cues: Object.keys(CUES),
  trades: words.trades.map(({ id }) => id),
};
