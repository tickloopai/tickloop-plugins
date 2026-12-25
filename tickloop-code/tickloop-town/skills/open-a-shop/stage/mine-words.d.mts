/** The shop of who wrote `values` into the blanks of `act`, the `mine` of an act or the vacant lot (`lot` in mine.json); `name` stands on its sign. */
export function shopOf(act: { hints: Record<string, string> }, values: Record<string, string>): { name: string; message: string }
