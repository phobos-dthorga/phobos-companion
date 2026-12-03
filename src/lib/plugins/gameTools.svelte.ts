import { keepGameTools, readGameTools } from "./desktopClient";
import { inUse, missingFor } from "./gameTools";
import type { GameToolsShown, GameToolsStanding } from "./types";

/**
 * A game's own tools where the installer left them out (0.137.0, `docs/plugins.md`, slice 5), from the host, which decides what is
 * wanted and fetches it. Beside a repository the kit is whole: the host names no game, and nothing of this shows.
 */
export const gameTools = $state<{
  shown: GameToolsShown | null;
  fetching: boolean;
  /** How many times tools came in, changed or went since the window started: the game's pages are read again for each. */
  changes: number;
}>({ shown: null, fetching: false, changes: 0 });

let again = false;

/** Takes the host's answer. */
export function useGameTools(shown: GameToolsShown): void {
  const before = gameTools.shown && inUse(gameTools.shown);
  gameTools.shown = shown;
  if (before !== null && before !== inUse(shown)) gameTools.changes += 1;
}

/** The tools this game waits for, or null. */
export function toolsMissing(game: string | null): GameToolsStanding | null {
  return missingFor(gameTools.shown, game);
}

/**
 * Asks the host how they stand, then to fetch what is wanted and missing. Asked while it is already fetching, it asks once more after:
 * a plugin may have been switched on meanwhile. `pressed` is the person's press, which tries what failed before.
 */
export async function bringGameTools(pressed = false): Promise<void> {
  if (gameTools.fetching) {
    again = true;
    return;
  }
  const standing = await readGameTools();
  if (standing.state !== "ready") return;
  useGameTools(standing.shown);
  if (standing.shown.games.length === 0 || gameTools.fetching) return;
  gameTools.fetching = true;
  do {
    again = false;
    const answer = await keepGameTools(pressed);
    if (answer.state === "ready") useGameTools(answer.shown);
  } while (again);
  gameTools.fetching = false;
}
