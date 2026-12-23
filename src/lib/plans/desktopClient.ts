import type { OtherAnswer } from "../othercode/types";
import { ask, progressChannel, readKept } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { PlansData } from "./types";

/** The plans of attack in a game's newest save, and what each side knows of the other (0.199.0). Only reads. */
export async function readPlans(
  game: string,
  onProgress?: OnProgress,
): Promise<{ state: "ready"; answer: OtherAnswer<PlansData> } | Failed> {
  return ask<
    OtherAnswer<PlansData>,
    { state: "ready"; answer: OtherAnswer<PlansData> }
  >(
    "plans_read",
    { game, onProgress: progressChannel(onProgress) },
    (answer) => ({ state: "ready", answer }),
  );
}

/** The plans as last read (0.213.0); null when none were kept. */
export function keptPlans(game: string) {
  return readKept<
    OtherAnswer<PlansData>,
    { state: "ready"; answer: OtherAnswer<PlansData> }
  >("plans_read", [game], (answer) => ({ state: "ready", answer }));
}
