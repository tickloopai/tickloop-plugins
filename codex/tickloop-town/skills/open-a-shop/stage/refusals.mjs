/*
 * What can be wrong with a shop, or missing in it: a code each, which never changes its meaning and by which a page says it
 * in its reader's language, and the sentence whoever makes the shop reads, which says what to do.
 */
const quoted = names => names.map(name => `"${name}"`).join(' or ');
const LETTER_FOR_LETTER = 'quote it letter for letter, with …… for what is left out';

export const SENTENCES = {
  /* The files. */
  no_shop: () => 'no file shop.json; it says who the shop is and lists its acts',
  no_staging: file => `no file ${file}; write how the act is played, beat by beat, or take the act out of shop.json`,
  no_record: file => `no file ${file}; it holds the talk the act quotes, every turn whole`,
  no_picture: file => `no picture ${file}; add the file, or name one that is there`,
  no_card: file => `no picture ${file}; it stands for the act in lists and link previews`,
  no_second_still: (there, gone) => `${there} stands without ${gone}; have both or neither`,
  too_many_pictures: (are, most) => `has ${are} pictures, and ${most} have room; take out those no act shows`,
  not_json: why => `is not JSON: ${why}`,
  not_webp: (art, file) => `the art "${art}": ${file} is no WebP picture; save it as WebP`,

  /* What a field holds. */
  not_an_object: () => 'is not an object',
  not_a_list: () => 'is not a list',
  not_text: () => 'is not text; write it in quotes',
  not_a_number: () => 'is not a number; write it without quotes',
  not_above_zero: value => `${value} is not more than 0`,
  not_true_or_false: () => 'is not true or false; write it without quotes',
  no_field: name => `has no "${name}"; add it`,
  unknown_field: (name, known) => `unknown field "${name}"; there are ${known.join(', ')}`,
  unknown_name: (value, known) => `unknown name "${value}"; there are ${known.join(', ')}`,
  wrong_text_length: (are, least, most) => `has ${are} letters, not ${least} to ${most}`,
  wrong_list_length: (are, least, most) => `has ${are} entries, not ${least} to ${most}`,
  not_an_id: value => `"${value}" is not an id of small letters, digits and dashes`,
  not_a_picture_path: value => `"${value}" is not a WebP picture in works/ or screens/; name it as "works/<name>.webp", with small letters, digits and dashes`,
  not_in_two_rows: value => `"${value}" is not in two rows; write one \\n between them`,
  not_an_artifact: value => `"${value}" is not the link of an Artifact; the person shares the work on its page and copies the link, https://…/s/<code>`,
  not_a_case: value => `"${value}" is not the id of a Case`,
  not_a_shared_link: value => `"${value}" is not the address of a Shared Link; the person shares the talk on its page and copies the link, https://…/s/<code>`,
  not_a_hand: value => `"${value}" is not the hand of somebody, such as "xiaohe left"`,
  not_a_couplet_side: (value, letters) => `"${value}" is not of ${letters} letters`,
  not_a_say: () => 'is not [who, words, mood]',
  not_a_fullness: value => `${value} is not 0, 1, 2 or 3`,
  not_a_question: () => 'is neither true nor text; true asks the "says" of the act',
  not_a_tally_row: () => 'is not [lettering or null, strokes]',

  /* The shop. */
  unknown_format: (value, known) => `format ${value} is not known here, only ${known}`,
  no_summary: () => 'has no "summary"; say in a few sentences what one reads here',
  no_acts: () => 'has no act yet; add the first one to "acts"',
  id_not_its_folder: id => `the id "${id}" is not the name of its folder; rename one of the two`,
  sample_on_the_street: () => 'a sample is never on the street',
  sample_of_a_maker: () => 'only the stage\'s own shop is a "sample"; take the field out',
  two_acts_one_id: ids => `two acts with one id: ${ids.join(', ')}; give each its own`,
  no_cover_act: cover => `no act "${cover}" for the cover; name one of "acts", or leave "cover" out for the first`,
  person_of_the_register: person => `"${person}" is somebody of the register; give your person another id`,
  person_in_no_act: person => `no act shows "${person}"; show them in one, or take them out of "people"`,
  lead_without_name: person => `"${person}" leads the act and has no name; give one as "name" in "people"`,
  unknown_person: person => `nobody is called "${person}"; name somebody of "people" or of the register`,

  /* An act in shop.json. */
  stands_on_nothing: () => 'stands on neither a talk ("asks") nor a "work"; give it one of them',
  nothing_on_the_screen: () => 'has neither a "picture" nor a "sum" for the big screen; give it one of them',
  sum_in_another_house: () => 'only a house of the kind "shop" shows a "sum"; give the act a "picture" instead',
  needs_words: (state, name) => `the state ${state} needs the words "${name}"; add them to "words"`,
  no_sign: (name, building, state) => `"${name}" is written on a sign, and the house "${building}" has none in the state ${state}; take the words out`,
  unknown_art: name => `nothing in the scene is called "${name}"; begin the name with a kind of picture or lettering, such as "poster-1"`,
  not_for_letters: (name, kind) => `"${name}" has words, and a "${kind}" shows a picture and cannot be written on; use a kind that is lettered`,
  wrong_rows: (name, are, kind, least, most) => `"${name}" has ${are} ${are === 1 ? 'row' : 'rows'}, and a "${kind}" is written in ${least} to ${most}`,
  field_of_a_talk: name => `"${name}" belongs to an act on a talk, and there is no "asks"; add the question, or take "${name}" out`,
  no_says: () => 'asks the AI and has no "says"; add the question, shortened with …… only',
  case_and_replay: () => 'has a "case" and a "replay"; it plays one; take the other out',
  replay_on_the_street: () => 'the town plays a "case", not a "replay"',
  case_of_a_maker: () => 'only the town\'s own shops play a "case"; take it out and give the Shared Link of the talk as "replay"',
  other_site: (value, origin) => `"${value}" lies on another site; link what was made or shared on ${origin}`,

  /* The visitor's own question. */
  no_blank: () => 'the line has no blank; write what the visitor fills in as {name}',
  hints_not_for_blanks: blanks => `the hints are not for the blanks ${blanks.join(', ')}; give one for each and no other`,
  choice_not_for_blanks: blanks => `is not for the blanks ${blanks.join(', ')}; fill each and no other`,
  no_blank_to_pick: (name, blanks) => `no blank "${name}" to pick by; there are ${blanks.join(', ')}`,
  unknown_blank: (name, known) => `no blank "${name}"; there are ${known.join(', ')}`,
  blank_nobody_fills: name => `has the blank "${name}", and only "made" has blanks; write it out`,
  too_wide: (are, room) => `is ${are} letters wide, and ${room} have room`,

  /* The staging of an act. */
  two_beats_one_name: () => 'two beats with one name; give each its own',
  no_card_beat: name => `no beat "${name}" for the card; name one of "beats"`,
  no_still_beat: name => `no beat "${name}" for less motion; name three of "beats"`,
  still_beat_for_some: () => 'tells the act without motion, and is there only for a visitor who has a shop; name another beat in "less"',
  no_seen: () => 'tells the act without motion and has no "seen"; say in a sentence what one sees',
  called_not_here: person => `"${person}" is in "called" and neither stands nor speaks in the act; take them out of "called"`,
  named_not_here: person => `"${person}" is "named" and does not stand here with a name; name only people of "cast", and give them a name in "called"`,
  unknown_art_kind: name => `the art "${name}" is of no known kind; begin its name with a kind the stage has, or give it a "cut"`,
  cut_outside: (name, cut, file, size) => `the art "${name}": the cut ${cut.join(', ')} reaches out of ${file}, which is ${size.join(' x ')}`,
  more_than_shows: (value, most) => `${value} is more than can be shown, which is ${most} at most`,
  needs_field: (what, choice) => `${what} needs ${quoted(choice)}`,
  no_use_for: (what, name) => `${what} has no use for "${name}"; take it out`,
  art_not_one_name: kind => `the "art" of a "${kind}" is one name`,
  art_not_a_list: kind => `the "art" of a "${kind}" is a list of names`,
  shows_no_art: name => `shows "${name}", which is no art; add it to "art", or name one that is there`,
  wrong_shares: (shares, pieces) => `has ${shares} "shares" for ${pieces} pieces of "art"; give one for each`,
  uncounted_hour: () => 'has an hour nobody counted, and no "none" to write into it',
  hangs_unseen: (name, act) => `"${name}" hangs in the house of "${act}", and no beat looks "inside" it; it belongs to the act whose house is looked into`,
  no_music: () => 'says how full the "music" is, and the shop has none; choose one in shop.json, or take this out',
  tick_beside_music: () => 'has a "tick", and the shop has a "music" of its own: one or the other',
  no_sun: () => 'moves the "sun", and the act does not say where it stands; give the act a "sun" to begin with',
  no_such_act: act => `no act "${act}" in this shop; name one of "acts" in shop.json`,
  two_mentions: () => "the visitor's shop is spoken of more than once; keep one \"mention\"",
  asker_without_talk: () => 'nobody asks the AI in an act on a work alone, and there is an "asker"; take it out',
  quote_without_talk: name => `"${name}" in an act on a work alone: there is no talk to quote; take it out`,
  nobody_asks: () => 'stands on a talk, and nobody asks the AI; give the beat of the question "asks": true',
  asker_not_here: person => `"${person}" asks the AI and does not stand here; add them to "cast", or name another "asker"`,
  asker_without_name: person => `"${person}" asks the AI and has no name; give one in "called"`,
  no_such_hand: hand => `nobody here has the hand "${hand}"; name one of "cast" and a side`,
  take_without_hand: () => 'takes something and has no "hand"; say whose, such as "xiaohe left"',
  put_without_place: () => 'puts something down and has no "to"; say where',
  not_for_a_hand: (handy, kind) => `only ${handy.join(', ')} can be taken and put down, not a ${kind}`,
  swings_without_tick: name => `the thing "${name}" swings, and the act has no "tick"; add one`,
  metronome_without_tick: () => 'looks into a room with a metronome, and the act has no "tick"; add one',
  no_first_shot: () => 'the act begins here and has no "shot"; add one',
  late_first_shot: after => `the act begins here, and its "shot" comes ${after} s later; take "after" out`,
  days_after_no_days: () => 'has "daysAfter" and no "days"; say how many there are then',
  days_after_nothing: () => 'has "daysAfter", and no beat before it has "days": there is no number to change',
  days_after_outside: (after, lasts) => `"daysAfter" ${after} is not within the ${lasts} s of the beat`,
  days_not_whole: days => `"days" ${days} is not a whole number from 0`,
  days_grow: (days, before) => `"days" ${days} is more than the ${before} before it; they only grow fewer`,
  no_money: () => 'counts the money, and the act has no "money"; say how much there is to begin with',
  no_days: () => 'shows the days, and no beat up to here has "days"; count them in this beat or before',
  not_its_move: (kind, move, given) => `only a "${kind}" can "${move}", and this is a "${given}"`,
  telephone_not_here: (move, person) => `"${move}" begins at the telephone of "${person}", who does not stand here; add them to "cast"`,
  after_its_beat: (what, after, lasts) => `${what} comes ${after} s into a beat of ${lasts} s; begin it earlier, or let the beat last longer`,

  /* A beat. */
  not_on_the_stage: person => `nobody called "${person}" stands here; add them to "cast"`,
  no_such_thing: name => `nothing is called "${name}"; add it to "props", or name one that is there`,
  look_at_nothing: (name, looks) => `nobody and nothing is called "${name}" to look at; name somebody or something that is here, or one of ${looks.join(', ')}`,
  shot_of_no_telephone: person => `shows the telephone of "${person}", who does not stand here; add them to "cast", or show somebody else`,
  shot_of_nobody: person => `nobody called "${person}" stands here to be shown; add them to "cast", or show somebody else`,
  screen_without_question: () => 'shows the screen of the telephone, and nobody asks the AI on it; show it in the beat of the question',
  no_inside: act => `the house of "${act}" has no inside; give that act another "state", or do not look into it`,
  speaker_without_name: person => `"${person}" speaks and has no name; give one in "called"`,
  name_too_long_to_call: (name, most) => `"${name}" speaks on the telephone, whose plate holds ${most} letters; give a shorter name in "called"`,
  speaker_without_voice: person => `"${person}" speaks and has no voice; give them a "voice" in "people"`,
  small_nothing: () => 'is "small" and has no "note", or is "large" as well',
  large_nothing: () => 'is "large" and has neither a "note" nor an "answer"',
  mention_by_nobody: person => `nobody called "${person}" stands here to speak of the visitor's shop; name somebody of "cast"`,
  no_seconds: () => 'has no "seconds"; say how long it lasts',
  line_too_long: (are, most) => `${are} letters in one line, not ${most}; shorten it, or let two beats say it`,
  too_short_to_read: (seconds, words) => `${seconds} s is too short to read "${words}" twice; let the beat last longer, or say less`,
  wrong_act_length: (shortest, longest, least, most) => `plays ${shortest.toFixed(1)} to ${longest.toFixed(1)} s, not ${least} to ${most}; change the "seconds" of its beats`,

  /* What an act quotes, and the talk it quotes from. */
  says_not_in_question: words => `the question does not have the words "${words}"; ${LETTER_FOR_LETTER}`,
  quoted_by_nobody: () => 'is "quoted" and nobody speaks; give the beat a "say", or take "quoted" out',
  no_turns: () => 'has no "turns"',
  not_a_turn: () => 'has no "who" and "text"',
  only_rehearsed: () => 'is a rehearsal: the talk has not been held',
  question_not_in_record: question => `nobody asks "${question}"; "asks" is a whole turn of the talk`,
  not_in_record: words => `the talk does not have the words "${words}"; ${LETTER_FOR_LETTER}`,
  not_in_answer: words => `the answer in the talk does not have the words "${words}"; ${LETTER_FOR_LETTER}`,
};

/**
 * Where something of a shop stands: in the words a sentence begins with, and for whoever goes by the code as the id of the
 * act and the field, which in an act is a field of its entry in shop.json or of its own file.
 */
export class Place {
  constructor(words, act, field = '') {
    Object.assign(this, { words, act, field });
  }
  /** What stands in it, a field by its name or an entry by its number. */
  at(name) {
    return this.on(name, typeof name === 'number' ? `[${name}]` : `.${name}`);
  }
  /** What stands in it where the sentence says so in other `words`, or says no more. */
  on(name, words = '') {
    const step = typeof name === 'number' ? `[${name}]` : `${this.field && '.'}${name}`;
    return new Place(this.words + words, this.act, this.field + step);
  }
  /** The same place, known to be the act `act`, whose fields are counted from here. */
  ofAct(act, words = '') {
    return new Place(this.words + words, act);
  }
}

/** What is wrong at a place, or missing there: plain data. */
export function findingOf(place, code, ...facts) {
  const { words, act, field } = place;
  return { code, ...(act !== undefined && { act }), ...(field && { field }), sentence: `${words}: ${SENTENCES[code](...facts)}` };
}

/** A shop that is wrong; `finding` says what of it. */
export class Refusal extends Error {
  constructor(finding, options) {
    super(finding.sentence, options);
    this.finding = finding;
  }
}
