/** A lot's big screen: its middle along the street, its foot, its width, and how far back it stands, in units. */
interface Screen { s: number; z: number; w: number; y: number }

/** How high a big screen is for its width. */
export const TALL: number
/** Every house by its name and its state. */
export const BUILDINGS: Record<string, Record<string, unknown>>
/** Where each house stands along its street, from left to right, in units; `s` is the middle of its lot. */
export function layOut(
  lots: { id: string; building: string; state: string }[],
  mineAfter?: string[],
  isApart?: boolean,
): { lots: { s: number; left: number; right: number; screen: Screen }[] }
