import type { shopOf } from './mine-words.mjs'

/** How long a visitor's shop is being built, in seconds. */
export const BUILT: number
/** A visitor's shop in its street, and who comes to see it. */
export function sceneOf(shop: ReturnType<typeof shopOf>, lead: unknown): {
  /** Puts everything that moves where it is `t` seconds after the building began. */
  moves: ((t: number) => void)[]
  /** The same things, each at the places it stands. */
  things: { places: Float32Array }[]
  /** The parts of everybody who is there then, each with its matrix. */
  people: (t: number) => { pose: ArrayLike<number> }[]
}
