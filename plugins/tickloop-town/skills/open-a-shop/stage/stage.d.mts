/** A thing on the stage: what it measures, and its shapes at a pose. */
export interface Made {
  wide: number
  tall: number
  parts(pose: Float32Array, how: { swing: number }): { thing: { mesh: Float32Array }; pose: Float32Array }[]
}

/** How each kind of thing is made, out of its fields in a shop. */
export const THINGS: Record<string, (prop: Record<string, unknown>, places: Record<string, number[]>, aspects: Record<string, number>) => Made>
/** How each move goes: where a thing is, and how it is turned and stretched, at `k` of the move, from 0 to 1. */
export const SHOWS: Record<string, { pose(k: number, fields: Record<string, unknown>): Record<string, number | number[]> }>
