import type { OtherAnswer } from "../othercode/types";
import { ask, progressChannel, readKept } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { WorksData } from "./types";

/** What is built in stages in a game's newest save, what each waits for, and what wears (0.231.0). Only reads. */
export async function readWorks(
  game: string,
  onProgress?: OnProgress,
): Promise<{ state: "ready"; answer: OtherAnswer<WorksData> } | Failed> {
  return ask<
    OtherAnswer<WorksData>,
    { state: "ready"; answer: OtherAnswer<WorksData> }
  >(
    "works_read",
    { game, onProgress: progressChannel(onProgress) },
    (answer) => ({ state: "ready", answer }),
  );
}

/** The works as last read; null when none were kept. */
export function keptWorks(game: string) {
  return readKept<
    OtherAnswer<WorksData>,
    { state: "ready"; answer: OtherAnswer<WorksData> }
  >("works_read", [game], (answer) => ({ state: "ready", answer }));
}
