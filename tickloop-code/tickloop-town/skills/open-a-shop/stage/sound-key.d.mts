export interface TownSound {
  /** Whether the browser still keeps back the sound the visitor may have. */
  isOffered: () => boolean
  /** What the voices and cues of an act are played on; nothing while the visitor is not to hear them. */
  score: () => object | null
  /** The act is over: what lay under it ends, also while nobody hears it. */
  end: () => void
  /** The visitor goes on: all that sounds is gone at once, also while nobody hears it. */
  hush: () => void
  /** The houses that sound, and where along the street each stands. */
  stand: (lots: { id: string; sound?: string; s: number }[]) => void
  /** What a visitor hears who comes to the house `id`. */
  greet: (id: string) => void
  /** While `is`, the visitor holds the street or nobody sees it, and the town is silent; so it is from the start, until the town is drawn. */
  rest: (is: boolean) => void
}

/**
 * The key that turns the town's sound off and on. Where the visitor wants the sound, it is on from the start, or from the
 * first touch of the page where the browser asks for one.
 */
export function soundKey(
  button: HTMLButtonElement,
  whereIsReader: () => { ear: number; span: number; isNight: boolean },
  options: {
    isWanted: boolean
    /** The visitor turned the sound on or off. */
    onTurned: (isWanted: boolean) => void
  },
): TownSound
