/** Where each house stands along its street, from left to right, in units; `s` is the middle of its lot. */
export function layOut(lots: { id: string; building: string; state: string }[], mineAfter?: string[]): { lots: { s: number; left: number; right: number }[] }
