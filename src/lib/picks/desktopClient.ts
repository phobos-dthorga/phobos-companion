import { ask } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { PickResult, PicksList, Use } from "./types";

/** The picks waiting for the owner, in every repository on the list that keeps a picks file (0.55.0). */
export async function readPicks(): Promise<
  { state: "ready"; list: PicksList } | Failed
> {
  return ask<PicksList, { state: "ready"; list: PicksList }>(
    "picks_list",
    {},
    (list) => ({ state: "ready", list }),
  );
}

/**
 * Records the owner's pick: a try's id, "none", or several tries best first with what they mean (0.203.0). The host checks the
 * repository, the ids and the kit's manifest first.
 */
export async function answerPick(
  repository: string,
  id: string,
  picks: string[],
  used: Use,
  words: string,
): Promise<{ state: "done"; result: PickResult } | Failed> {
  return ask<PickResult, { state: "done"; result: PickResult }>(
    "answer_pick",
    { repository, id, picks, used, words },
    (result) => ({ state: "done", result }),
  );
}
