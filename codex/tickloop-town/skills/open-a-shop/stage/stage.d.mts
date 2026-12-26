/** A thing on the stage: what it measures, and its shapes at a pose. */
export interface Made {
  wide: number
  tall: number
  parts(pose: Float32Array, how: { swing: number }): { thing: { mesh: Float32Array }; pose: Float32Array }[]
}

/** An act laid out in time: whatever is asked of it is worked out from the time alone, in seconds from its beginning. */
export interface StagedAct {
  /** The shapes of one of its things, each at its pose. */
  propAt(name: string, t: number): { pose: Float32Array }[]
  /** How high the sun stands, in degrees; `undefined`: as on every street. */
  sunAt(t: number): number | undefined
  /** Where the mark lies that a beat puts on a thing. */
  markAt(t: number): { at: { s: number; y: number; z: number; w: number } } | null
}

/** `act` as a shop's file has it, with `middle` where its house stands along the street. */
export function stageOf(
  act: Record<string, unknown>,
  cast: Record<string, object>,
  middle: number,
  how: { places: Record<string, number[]>; aspects: Record<string, number>; rooms?: number[][]; home: number[]; mention: string | null },
): StagedAct

/** How each kind of thing is made, out of its fields in a shop. */
export const THINGS: Record<string, (prop: Record<string, unknown>, places: Record<string, number[]>, aspects: Record<string, number>) => Made>
/** How each move goes: where a thing is, and how it is turned and stretched, at `k` of the move, from 0 to 1. */
export const SHOWS: Record<string, { pose(k: number, fields: Record<string, unknown>): Record<string, number | number[]> }>
