/**
 * Play (0.256.0; `docs/delights.md`): the one switch over every small surprise, on at first. This is all of it that the window holds while
 * it is off: what the surprises are, draw and say is fetched by `PlayPart.svelte`, and only while it is on. Kept in the window's own
 * storage, as the text size is; storage refused means it is as at first the next time.
 */
const KEY = "companion.play.on";

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== "no";
  } catch {
    return true;
  }
}

const play = $state({ on: read() });

export function playOn(): boolean {
  return play.on;
}

export function choosePlay(on: boolean): void {
  play.on = on;
  try {
    localStorage.setItem(KEY, on ? "yes" : "no");
  } catch {
    // Storage full or refused: the choice lasts until the window closes.
  }
}

/** The dragon's own smile, which Go to anything knows when it is typed. */
export const SMILE = "^,==,^";

export const isSmile = (typed: string): boolean => typed.trim() === SMILE;
