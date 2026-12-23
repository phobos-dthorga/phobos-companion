import { ask, progressChannel, readKept } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";

export type MakeupQuestion = "now" | "growth" | "churn" | "census";

/** Asks the tools one question about what a repository is made of. The host checks the repository and the question first. */
export async function askMakeup<T>(
  game: string,
  repository: string,
  kind: MakeupQuestion,
  options: { days?: number; onProgress?: OnProgress } = {},
): Promise<{ state: "ready"; data: T } | Failed> {
  return ask<T, { state: "ready"; data: T }>(
    "makeup",
    {
      game,
      repository,
      kind,
      days: options.days ?? null,
      onProgress: progressChannel(options.onProgress),
    },
    (data) => ({ state: "ready", data }),
  );
}

/** One answer about what a repository is made of, as last read (0.213.0); null when none was kept. */
export function keptMakeup<T>(
  game: string,
  repository: string,
  kind: MakeupQuestion,
  days?: number,
) {
  const name = days === undefined ? kind : `${kind}-${days}`;
  return readKept<T, { state: "ready"; data: T }>(
    "makeup",
    [game, repository, name],
    (data) => ({ state: "ready", data }),
  );
}
