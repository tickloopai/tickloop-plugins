import type { Finding } from './refusals.mjs'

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

/** What the files of a shop are to whoever reads it; `shopFolder` (shop-folder.mjs) reads them from a disk. */
export interface ShopFiles {
  /** The name of the folder they lie in, which is the shop's id too; `undefined` where they lie in none. */
  folder: string | undefined
  has(path: string): boolean
  textOf(path: string): string
  /** The width and the height of a picture, in pixels; `undefined` when the file is no WebP. */
  sizeOf(path: string): [wide: number, high: number] | undefined
}

/** Who reads a shop: the town, whose own shops are official, or somebody with a folder on their disk. */
export type Reader = { kind: 'official' } | { kind: 'folder' }
export const OFFICIAL: Reader
export const FOLDER: Reader

/**
 * The shop in `files`, checked whole; throws a `Refusal` when anything of it is wrong for its `reader`, a folder's unless
 * told otherwise. Half a shop is read when a list for what is `missing` is given.
 */
export function readShop(files: ShopFiles, options?: { reader?: Reader; missing?: Finding[] }): Shop

/** The files of a shop as a service keeps them, by their paths in the shop: the texts, and of each picture its size. */
export interface KeptShop {
  texts: Record<string, string>
  pictures: Record<string, [wide: number, high: number]>
}

/** An act whose file may not be there yet. */
export type HalfAct = Omit<Act, 'staging'> & { staging?: Staging }
export type HalfShop = Omit<Shop, 'acts'> & { acts: HalfAct[] }

/**
 * A maker's shop, or half of it, as the service at `origin` keeps it: throws a `Refusal` when what is there is wrong, and
 * adds to `missing` what it still lacks. Its records stay with the maker and are neither read nor missed.
 */
export function readMakersShop(kept: KeptShop, options: { origin: string; missing: Finding[] }): HalfShop
export function keptFiles(kept: KeptShop): ShopFiles
/** A shop that was once found right, by these rules or older ones, without checking it again. */
export function shopIn(files: ShopFiles): HalfShop

/** The path of the picture that stands for the act in lists and link previews. */
export function cardOf(act: Pick<Act, 'id'>): string

/** The two paths of the picture of an act's first moment, or their addresses. */
export interface Still {
  /** For an upright window. */
  tall: string
  wide: string
}
/** The first moment of `act`; `undefined` where it was not photographed. */
export function stillOf(files: ShopFiles, act: Pick<Act, 'id'>): Still | undefined

/** A turn of a talk, as a record has it: `AI` answers, anybody else asks. */
export interface Turn {
  who: string
  text: string
}
/** Words an act quotes otherwise than its talk has them. */
export interface Difference extends Finding {
  /** What the talk has in their place; missing where it has nothing like them. */
  stands?: string
}
/** Where what the act `id` quotes differs from the `turns` of the talk it stands on: every place, in the order of the act. */
export function differencesIn(files: ShopFiles, id: string, turns: Turn[]): Difference[]
/** What a talk has where an act quotes it. */
export interface Passage {
  act: string
  /** Where the quote stands, counted as in a `Finding`. */
  field: string
  words: string
}
/** What the `turns` have around each quote of the act `id` that is right, with …… for what is left out between and around. */
export function passagesIn(files: ShopFiles, id: string, turns: Turn[]): Passage[]
