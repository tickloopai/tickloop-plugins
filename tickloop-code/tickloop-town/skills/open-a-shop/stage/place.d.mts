import type { layOut } from './buildings.mjs'

/** How a lot stands in a window: `u` pixels to one unit, `x` and `y` where the point looked at comes to lie. */
export interface Place { s: number; u: number; x: number; y: number; ear: number }
export interface View { to: [number, number, number]; yaw: number; pitch: number; far: number; u: number; x: number; y: number; ear: number }

export function placeOf(plan: ReturnType<typeof layOut>, lot: number, wide: number, high: number): Place
export function viewOfLot(place: Place): View
/** Where the eye of a view is, in the painter's x, y, z. */
export function eyeOf(view: View): [number, number, number]
