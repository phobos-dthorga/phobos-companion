import { clamp } from "../../shell/drawing";

/**
 * The wing's colours along it (0.239.0), as styles: each is a mix of the custom properties `Wing.svelte` takes from the theme's roles.
 */

/** The glass from the body to the leading edge: the tail's blue, teal and green, then the gold of the wing. */
const ALONG: [number, string][] = [
  [0, "--tail"],
  [0.16, "--tail"],
  [0.4, "--teal"],
  [0.64, "--green"],
  [0.86, "--leaf"],
  [1, "--amber"],
];
export function toneAt(along: number): string {
  const passed = ALONG.filter(([from]) => from < along).length;
  const i = clamp(passed - 1, 0, ALONG.length - 2);
  const [from, first] = ALONG[i]!;
  const [to, second] = ALONG[i + 1]!;
  const share = clamp((along - from) / (to - from), 0, 1);
  return `color-mix(in oklab, var(${first}), var(${second}) ${Math.round(share * 100)}%)`;
}

/** Colours close to each other share one set of stops, so a change of many files stays a small drawing. */
export const STEPS = 24;
export const stepOf = (tone: number) => Math.round(clamp(tone, 0, 1) * STEPS);

/** Each step once. */
export const each = (steps: number[]) => [...new Set(steps)];
