import { chooseQuiet, readQuiet, type Quiet } from "./desktopClient";

/**
 * Quiet while a game runs (0.253.0; phobos-rimworld's slice sp-s10; the owner's choice of 22 Dec 2026, "one reading at a time and longer
 * pauses, as a setting that starts on"). The host tells whether a game on the list runs, and paces the readings ahead itself
 * (`companion_core::playing`, `lanes`); here the window's own looks by the clock come less often. **What the person opens or presses is
 * never slowed.**
 */
export const quiet = $state<{
  on: boolean;
  /** Whether the host has said yet. */
  known: boolean;
  /** The game that runs now, as the list names it; none while it is switched off. */
  game: string | null;
}>({ on: true, known: false, game: null });

/** How many times longer a look by the clock waits while a game runs (agent's choice, for the owner to revise). */
export const QUIET_TIMES = 3;

function hear(said: Quiet) {
  quiet.on = said.on;
  quiet.game = said.game;
  quiet.known = true;
}

/** Asks the host, from its memory, whether a game runs; no when it cannot say. */
export async function playsNow(): Promise<boolean> {
  const said = await readQuiet();
  if (said) hear(said);
  return said !== null && said.game !== null;
}

/** Keeps the person's choice; the failure's words, or null when it was kept. */
export async function chosen(on: boolean): Promise<string | null> {
  const answer = await chooseQuiet(on);
  if (answer.state !== "ready") return answer.failure.detail;
  hear(answer.quiet);
  return null;
}

/**
 * For a look that runs by the clock (`every(ms, lessOften(look))`): while a game runs, only one in `QUIET_TIMES` is taken. Never for a
 * job's own progress, or for figures the person watches move.
 */
export function lessOften(
  look: () => Promise<unknown> | unknown,
  plays: () => Promise<boolean> = playsNow,
): () => Promise<void> {
  let left = 0;
  return async () => {
    if (left < QUIET_TIMES - 1 && (await plays())) {
      left += 1;
      return;
    }
    left = 0;
    await look();
  };
}
