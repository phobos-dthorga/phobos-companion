/**
 * The rose window's colours by place (0.239.0), each a mix of the custom properties `Rose.svelte` works out from the theme's roles. No
 * colour is written here.
 */

/** Each folder's glass. The largest runs through the tail's own colours, green to teal to blue. */
const GLASS = [
  "--tide",
  "--violet",
  "--amber",
  "--fern",
  "--deep",
  "--orchid",
  "--sea",
];

export function glassOf(group: number, along = 0.5): string {
  if (group > 0) return `var(${GLASS[group % GLASS.length]})`;
  const [from, to] = along < 0.5 ? ["--leaf", "--tide"] : ["--tide", "--deep"];
  const share = Math.round((along < 0.5 ? along : along - 0.5) * 200);
  return `color-mix(in oklab, var(${from}), var(${to}) ${share}%)`;
}

/** The dragon's hide, by the share of the way from its neck to the tip of its tail. */
const ALONG: [number, string][] = [
  [0, "--hide"],
  [0.3, "--hide"],
  [0.48, "--rust"],
  [0.62, "--leaf"],
  [0.8, "--tide"],
  [1, "--deep"],
];

export function hideAt(along: number): string {
  const next = ALONG.findIndex(([from]) => from > along);
  const i = next < 0 ? ALONG.length - 1 : Math.max(1, next);
  const [from, first] = ALONG[i - 1]!;
  const [to, second] = ALONG[i]!;
  const share = Math.round(((along - from) / (to - from)) * 100);
  return `color-mix(in oklab, var(${first}), var(${second}) ${share}%)`;
}
