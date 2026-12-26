/** A line of a beat: who, what they say, in which mood. */
export type Say = [who: string, words: string, mood: string]

/** What the story as text reads of a beat; the stage reads the rest. */
export interface Beat {
  name: string
  say?: Say
  /** `true`: the words are the act's `says`. */
  asks?: string | true
  answer?: string
  note?: string
  seen?: string
}

export interface Staging {
  asker?: string
  called?: Record<string, string>
  beats: Beat[]
}

/** The visitor's own question; the blanks stand in `line` as `{name}`. */
export interface Mine {
  line: string
  hints: Record<string, string>
  then: string
  /** What the visitor's building says where the act asks about something else than a shop. */
  words?: { title?: string; board?: string; says?: string; sample?: string; again?: string; line?: string; made?: string; couplet?: string[] }
}

/** The kind of a house and its two paints, by the names of the stage. */
export interface Look {
  building: string
  wall: string
  trim: string
}

export interface Act {
  id: string
  /** Who plays the main part, and the house it plays in: the act's own, or else the shop's. */
  lead: string
  look: Look
  title: string
  summary: string
  /** The address of what was made; missing in an act on a talk alone. */
  work?: string
  /** The act stands on a talk; without it, on a work alone. */
  asks?: string
  says?: string
  /** The public id of the Case the town plays; missing until it was set on production. */
  case?: string
  mine: Mine
  staging: Staging
}

export interface Shop {
  id: string
  language: string
  name: string
  trade: string
  line: string
  summary: string
  /** The act whose card is the shop's preview; missing: the first. */
  cover?: string
  lead: string
  look: Look
  people?: Record<string, { name?: string }>
  acts: Act[]
}

/**
 * The shop in `directory`, checked whole; throws with the place and the reason when anything of it is wrong. An
 * `isOfficial` shop is one the town shows: no sample, no rehearsed talk, no Shared Link.
 * Half a shop is read when a list for what is `missing` is given.
 */
export function readShop(directory: string, options?: { isOfficial?: boolean; missing?: string[] }): Shop

/** The two paths of the picture of an act's first moment, or their addresses. */
export interface Still {
  /** For an upright window. */
  tall: string
  wide: string
}
/** The first moment of `act` in the shop in `directory`; `undefined` where it was not photographed. */
export function stillOf(directory: string, act: Act): Still | undefined
