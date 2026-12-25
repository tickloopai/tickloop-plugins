import type { Lot } from './town.mjs'

export interface VisitorsShop {
  /** Opens the way to a shop of one's own, from the line of the act `act` or from the vacant lot; answers once it is shut. */
  open: (from?: { act?: string }) => Promise<unknown>
  /** Shows the card of an act; answers once it is shut. */
  card: (of: { act: string; scene?: string; picture?: string; sum?: { text: string; line: string; is_loss?: boolean } }) => Promise<void>
  /** The shop the visitor made last in this tab. */
  readonly shop: { name: string; message: string } | null
}
/** `acts`: the `mine` of every act, by the id of its lot; `lead`: the look of who comes to see the shop. */
export function mineOf(town: { acts: Record<string, Lot['mine']>; lead: unknown; start: (question: string, id?: string) => string }): VisitorsShop
