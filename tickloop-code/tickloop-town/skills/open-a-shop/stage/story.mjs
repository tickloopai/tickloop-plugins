import register from './people.json' with { type: 'json' };

const own = (people, person) => (people && Object.hasOwn(people, person) ? people[person] : undefined);

/** The name the story and the stage use for a person in an act; `undefined` when nobody gave one. */
export function nameOf(shop, act, person) {
  return own(act.staging?.called, person) ?? own(shop.people, person)?.name ?? own(register, person)?.name;
}

/** Everybody who stands or speaks in a staged act, each once. */
export function playersOf({ staging: { cast, beats } }) {
  return [...new Set([...Object.keys(cast), ...beats.flatMap(({ say, mention }) => [say?.[0] ?? [], mention ?? []].flat())])];
}

/** Everybody whose name an act shows, each once: its lead, and once it is staged whoever stands or speaks in it. */
export function shownIn(act) {
  return [...new Set([act.lead, ...(act.staging ? playersOf(act) : [])])];
}

/** Who asks Tickloop in an act on a talk. */
export function askerOf(act) {
  return act.staging.asker ?? act.lead;
}

/**
 * The story of an act as text, made from its beats. What somebody `says` is invented; what somebody `asks` Tickloop and
 * what it `answers` stand in the record; the narrator `tells` the rest. A `mention` is left out: it speaks of the
 * visitor's own shop.
 */
export function storyOf(shop, act) {
  return act.staging.beats.flatMap(beat => {
    const lines = [];
    if (beat.seen) lines.push({ kind: 'tells', words: beat.seen });
    if (beat.note) lines.push({ kind: 'tells', words: beat.note });
    if (beat.say) lines.push({ kind: 'says', who: nameOf(shop, act, beat.say[0]), words: beat.say[1] });
    if (beat.asks) lines.push({ kind: 'asks', who: nameOf(shop, act, askerOf(act)), words: beat.asks === true ? act.says : beat.asks });
    if (beat.answer) lines.push({ kind: 'answers', words: beat.answer });
    return lines;
  });
}
