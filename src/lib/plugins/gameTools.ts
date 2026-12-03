import type { GameToolsShown, GameToolsStanding } from "./types";

/** Which version of each game's tools is in use, as one line: it changes when any came in, changed or went. */
export function inUse(shown: GameToolsShown | null): string {
  return (shown?.games ?? [])
    .filter((game) => game.wanted && game.version)
    .map((game) => `${game.game} ${game.version}`)
    .join(", ");
}

/** The game's own tools while they are wanted and not here; null when nothing is missing, or the game has none apart. */
export function missingFor(
  shown: GameToolsShown | null,
  game: string | null,
): GameToolsStanding | null {
  return (
    shown?.games.find(
      (one) => one.game === game && one.wanted && !one.version,
    ) ?? null
  );
}
