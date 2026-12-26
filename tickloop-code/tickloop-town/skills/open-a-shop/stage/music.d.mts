/** The musics a shop may have, by name. */
export const MUSIC: Record<string, { pace: number; beats: number[] }>
/** What a place does to the sounds in it. */
export const ROOMS: Record<'street' | 'bare' | 'flat' | 'home' | 'shop' | 'stairs' | 'lift' | 'car' | 'office', { street: number; dulled: number; near: number; hall: number }>
