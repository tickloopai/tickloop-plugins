/** What a kind of thing or a move `needs` of a shop, where a list means any one of them, and what it `may` have. */
export interface Needs {
  needs?: (string | string[])[]
  may?: string[]
  /** `art` is a list of so many names, and not one name. */
  pieces?: { least: number; most?: number }
  /** The largest number of a field. */
  most?: Record<string, number>
}

export const THING_NEEDS: Record<string, Needs>
/** In one row of a `tally`. */
export const MOST_STROKES: number
export const MOST_ROWS: number
export const MOST_HOURS: number
export const MOST_THINGS: number
export const MOVE_NEEDS: Record<string, Needs>
/** The kinds of art that can be written on, and in how many rows. */
export const ROWS: Record<string, { least?: number; most?: number }>
