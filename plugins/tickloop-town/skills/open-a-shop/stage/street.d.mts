import type { Lot } from './town.mjs'

/** The lots whose houses an act counts on, its own among them. */
export function housesOf(lot: Pick<Lot, 'id' | 'act'>): string[]
