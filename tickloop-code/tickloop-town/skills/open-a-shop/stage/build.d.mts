import type { Finding } from './refusals.mjs'

/** The page that plays the shop in `directory`, one file with everything in it, and what a half-made shop still lacks. */
export function buildPage(directory: string): { page: string; missing: Finding[] }
