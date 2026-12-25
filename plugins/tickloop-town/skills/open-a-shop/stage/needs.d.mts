/** What a kind of thing or a move `needs` of a shop, where a list means any one of them, and what it `may` have. */
export interface Needs {
  needs?: (string | string[])[]
  may?: string[]
  /** `art` is a list of so many names, and not one name. */
  pieces?: { least: number; most?: number }
}

export const THING_NEEDS: Record<string, Needs>
export const MOVE_NEEDS: Record<string, Needs>
/** The kinds of art that can be written on, and in how many rows. */
export const ROWS: Record<string, { least?: number; most?: number }>
