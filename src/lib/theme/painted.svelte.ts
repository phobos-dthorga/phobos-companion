import { untrack } from "svelte";

/**
 * Which painting of the window this is: one more each time the theme's colours change (0.254.0). What draws with colours read from the
 * page, as a chart does, reads `painted()` too, so it is drawn again when the theme changes under it.
 */
let turn = $state(0);

export function painted(): number {
  return turn;
}

export function paintedAgain(): void {
  untrack(() => (turn += 1));
}
