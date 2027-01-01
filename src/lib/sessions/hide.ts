/** The colours along a dragon's body, from the tail's 0 to the neck's 1: each a variable of the picture's own, worked out from the theme. */
export type Along = readonly (readonly [from: number, variable: string])[];

/** The colour at one place, mixed from the two it lies between. */
export function colourAlong(stops: Along, along: number): string {
  const passed = stops.filter(([from]) => from <= along).length;
  const i = Math.min(stops.length - 2, Math.max(0, passed - 1));
  const [from, first] = stops[i]!;
  const [to, second] = stops[i + 1]!;
  const share = Math.round(((along - from) / (to - from)) * 100);
  return `color-mix(in oklab, var(${first}), var(${second}) ${Math.min(100, Math.max(0, share))}%)`;
}
