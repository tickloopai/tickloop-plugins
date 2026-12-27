import type { Act, HalfAct, Shop } from './shop-check.mjs'

/** A line of an act's story: what is invented (`says`), what stands in the record (`asks`, `answers`), and the narrator. */
export type StoryLine =
  | { kind: 'says' | 'asks'; who: string; words: string }
  | { kind: 'answers' | 'tells'; words: string }

export function nameOf(shop: Shop, act: Act, person: string): string | undefined
export function playersOf(act: Act): string[]
export function shownIn(act: HalfAct): string[]
export function askerOf(act: Act): string
export function storyOf(shop: Shop, act: Act): StoryLine[]
