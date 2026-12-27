/** What is wrong with a shop, or what it still lacks. */
export interface Finding {
  /** One of the keys of `SENTENCES`; it never changes its meaning. */
  code: string
  /** The id of the act it is about. */
  act?: string
  /** The field, in an act counted from its entry in `shop.json` or from its own file: `beats[2].say`. */
  field?: string
  /** Where, what, and what to do, in English. */
  sentence: string
}

/** The sentence of each code, made of the facts of one case. */
export const SENTENCES: Record<string, (...facts: never[]) => string>

/** A shop that is wrong. */
export class Refusal extends Error {
  readonly finding: Finding
}
