import type { Street } from './town.mjs'

export interface TownOptions {
  /** The address of a new Chat for a question, which is from the lot `id` unless it was asked on the vacant one. */
  start: (question: string, id?: string) => string
  /** The lot the visitor begins at; without it, where they last stood. */
  at?: string
  /** The town is there. */
  onDrawn?: () => void
  /**
   * The town cannot be raised or drawn any more, and has stopped; without it the error is thrown. Also when there is no
   * WebGL; without it the acts stay cards then.
   */
  onFailed?: (error: unknown) => void
  /** The visitor went on to another lot, by a key of the stage or by `goTo`; not `isChosen`: the keyboard's focus only passed there, or the act of a shop that `runs` came by itself. */
  onAct?: (id: string, how: { isChosen: boolean }) => void
  /**
   * Whether the visitor is at what the page says of the act in view, which goes when the act does: the next act of a shop
   * that `runs` does not come by itself then, nor afterwards.
   */
  isReading?: () => boolean
  /** An act has come to its end, skipped beats or not. */
  onPlayed?: (id: string) => void
  /** The visitor asks to try one of their own, from this lot. */
  onTry?: (id: string) => void
}

export interface OpenTown {
  /** Whether the act of a lot can be played: not a bad one, nor one that counts on the house of an act that is not here. */
  plays(id: string): boolean
  /** Takes the visitor to a lot; whoever stands there already stays. */
  goTo(id: string): void
  /** While `is`, the town neither moves nor sounds: nobody sees it. */
  rest(is: boolean): void
}

/**
 * Brings to life what `pageBody` (page.mjs) has laid out for the street of a shop in the element of class `stage`; without
 * WebGL the acts stay cards. It tells nothing before it has answered.
 */
export function openTown(street: Street, options: TownOptions): OpenTown
