import { ask } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { GameExtras, GameFiles } from "./types";

/** What the game writes and what Steam records, since a moment (null: since the last launch). */
export async function readGameFiles(
  game: string,
  since: string | null,
  ahead = false,
): Promise<{ state: "ready"; files: GameFiles } | Failed> {
  return ask<GameFiles, { state: "ready"; files: GameFiles }>(
    "game_files",
    { game, since, ahead },
    (files) => ({ state: "ready", files }),
  );
}

/** How long the game takes to start and what the person made in it, each only where this game has it (0.253.0). */
export async function readGameExtras(
  game: string,
): Promise<{ state: "ready"; extras: GameExtras } | Failed> {
  return ask<GameExtras, { state: "ready"; extras: GameExtras }>(
    "game_extras",
    { game },
    (extras) => ({ state: "ready", extras }),
  );
}

/** Shows a save, a screenshot or something made that the page listed, in the file manager. */
export async function showGameFile(
  path: string,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("show_game_file", { path }, () => ({
    state: "ready",
  }));
}
