/** The rivers' colours from the top row to the last (0.242.0), each a role of the theme or one the page works out from it. */
const ALONG: [number, string][] = [
  [0, "--colour-comparison"],
  [0.3, "--fin"],
  [0.64, "--teal"],
  [1, "--green"],
];

/** A river's colour by where it stands among them, 0 to 1. Its name says which it is; the colour only helps the eye along. */
export function riverColour(place: number): string {
  const i = Math.min(
    ALONG.length - 2,
    ALONG.filter(([from]) => from <= place).length - 1,
  );
  const [from, first] = ALONG[i]!;
  const [to, second] = ALONG[i + 1]!;
  const share = Math.round(((place - from) / (to - from)) * 100);
  return `color-mix(in oklab, var(${first}), var(${second}) ${share}%)`;
}
