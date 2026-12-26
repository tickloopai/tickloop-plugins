/** What an act sounds like: its cues, its voices, and what lies under it. */
export function makeScore(
  ctx: AudioContext,
  out: AudioNode,
  dice?: () => number,
): {
  /** Where the street's own sound goes in. */
  street: AudioNode
  /** Where the act is and how full its shop's music is, from the beat on that begins now. */
  scene(beat: { music?: string; full?: number; room?: string; isAsked?: boolean }): void
  prepare(pause: () => Promise<void>, music?: string): Promise<void>
  tempo(bpm: number | undefined): void
  cue(name: string, beat: { seconds: number }): void
  say(voice: object, words: string, beat: { seconds: number; mood?: string }): void
  /** The visitor goes on: all that sounds is gone at once. */
  hush(): void
  /** Lays out what is due within `seconds`. */
  go(seconds: number): void
}
