import type { Street } from './town.mjs'

/**
 * What goes wrong in the acts of a street while they move, each as a sentence: faces that flicker, a board in a wall,
 * somebody in a table. `only`: the id of one lot.
 */
export function movingFaults(street: Street, only?: string): string[]
