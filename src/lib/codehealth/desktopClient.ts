import { ask, progressChannel, readKept } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { GuardsReading, RepeatsData } from "./types";

type Guards = { state: "ready"; data: GuardsReading };
type Repeats = { state: "ready"; data: RepeatsData };

const guardsReady = (data: GuardsReading): Guards => ({ state: "ready", data });
const repeatsReady = (data: RepeatsData): Repeats => ({
  state: "ready",
  data,
});

/** A repository's code guards, read by the host through the kit (only reads); `ahead` when the window reads it ahead, `fresh` on Read again. */
export async function readGuards(
  game: string,
  repository: string,
  onProgress?: OnProgress,
  options: { ahead?: boolean; fresh?: boolean } = {},
): Promise<Guards | Failed> {
  return ask<GuardsReading, Guards>(
    "code_guards",
    { game, repository, ...options, onProgress: progressChannel(onProgress) },
    guardsReady,
  );
}

/** The code guards as last read, with when; null when none were kept. */
export function keptGuards(game: string, repository: string) {
  return readKept<GuardsReading, Guards>(
    "code_guards",
    [game, repository],
    guardsReady,
  );
}

/** A repository's repeated blocks of code, every family, read by the host through the kit (only reads). */
export async function readRepeats(
  game: string,
  repository: string,
  onProgress?: OnProgress,
  options: { ahead?: boolean; fresh?: boolean } = {},
): Promise<Repeats | Failed> {
  return ask<RepeatsData, Repeats>(
    "code_repeats",
    { game, repository, ...options, onProgress: progressChannel(onProgress) },
    repeatsReady,
  );
}

/** The repeated blocks as last read, with when; null when none were kept. */
export function keptRepeats(game: string, repository: string) {
  return readKept<RepeatsData, Repeats>(
    "code_repeats",
    [game, repository],
    repeatsReady,
  );
}
