import type { Act, Look, Mine, Shop } from './shop-check.mjs'

/** One house of a street with its act, as the stage plays it. */
export interface Lot {
  /** `<shop>/<act>`, as in its address. */
  id: string
  title: string
  shopName: string
  building: string
  state: string
  look: Look
  /** The looks of the act's lead. */
  lead: object
  says?: string
  work?: string
  replay?: string
  picture?: string
  card?: string
  mine: Mine
  /** The staging; `null` where the act cannot be played, whose house then stands without it. */
  act: Record<string, unknown> | null
  /** Who stands or speaks in the act, by the name they have there. */
  cast: Record<string, { name: string }>
}

export interface Street {
  id: string
  name: string
  /** The looks of the shop's own lead; an act may have another. */
  lead: object
  /** Whether the next act comes by itself, some seconds after one has ended. */
  runs: boolean
  lots: Lot[]
  /** To the right of which houses the visitor's own lot lies. */
  yours: { vacant: string[]; shop: string[] }
}

/** Where a picture, a replay and a card are found; `undefined`: there is none. */
export interface Addresses {
  pictureAt(shop: Shop, path: string): string
  replayAt(shop: Shop, act: Act): string | undefined
  cardAt(shop: Shop, act: Act): string | undefined
}

/** The street the stage plays, a shop's: plain data, which a build can write into a page. */
export function streetOf(shop: Shop, addresses: Addresses): Street

/** The street out of parts that each hold some of its lots, in their order. */
export function joined(parts: Street[]): Street
