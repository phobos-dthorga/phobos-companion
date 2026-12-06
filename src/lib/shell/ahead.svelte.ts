import { readAheadAtOnce, readReadingAhead } from "./desktopClient";

/** The choices of how many readings ahead run at once (0.158.0; the owner's card of 7 Dec 2026, "As a setting"), as buttons. */
export const AT_ONCE_CHOICES = [1, 2, 3] as const;
/** The host's own starting choice, shown only until the host's answer is in. */
export const AT_ONCE_DEFAULT = 2;

/**
 * Whether the window reads the slow pages ahead (0.116.0; the owner's choice of 28 Nov 2026, "Yes, one at a time"; Settings →
 * Games, on by default): read once a run, and changed by the Settings panel. The host keeps the choice and refuses a reading ahead
 * while it is off; this copy only saves the window from asking.
 */
export const readingAhead = $state<{
  on: boolean;
  known: boolean;
  /** How many run at once (0.158.0), and whether the host has said yet. */
  atOnce: number;
  atOnceKnown: boolean;
}>({
  on: false,
  known: false,
  atOnce: AT_ONCE_DEFAULT,
  atOnceKnown: false,
});

let asked: Promise<boolean> | null = null;

/** The setting, asked of the host the first time. */
export function aheadOn(): Promise<boolean> {
  asked ??= readReadingAhead().then((on) => {
    readingAhead.on = on;
    readingAhead.known = true;
    return on;
  });
  return asked;
}

/** How many readings ahead run at once, asked of the host; the default stands when it cannot say. */
export async function readAtOnce(): Promise<number> {
  const kept = await readAheadAtOnce();
  readingAhead.atOnce = kept ?? AT_ONCE_DEFAULT;
  readingAhead.atOnceKnown = kept !== null;
  return readingAhead.atOnce;
}

/** How many at once, as the host just kept it. */
export function atOnceChosen(atOnce: number): void {
  readingAhead.atOnce = atOnce;
  readingAhead.atOnceKnown = true;
}

/** The setting as the host just kept it. */
export function aheadChosen(on: boolean): void {
  readingAhead.on = on;
  readingAhead.known = true;
  asked = Promise.resolve(on);
}
