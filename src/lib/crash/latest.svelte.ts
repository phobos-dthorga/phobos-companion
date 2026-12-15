import { started, heard, type ProgressState } from "../shell/progress";
import {
  lookAfterCrash,
  putBackAfterCrash,
  readCrashStatus,
  restoreWorkshop,
} from "./desktopClient";
import type { CrashLook, CrashStatus } from "./types";

/**
 * Home's reading after a crash (0.105.0), kept outside the page so every game's Home and every return to it share one: the status
 * is read at most every half hour (about a tenth of a second); when it says a look is due, the look runs once, by itself, in the
 * background, and its answer stays for the rest of this run.
 */
const FRESH_MS = 30 * 60 * 1000;

type LookState =
  | { state: "idle" }
  | { state: "looking"; progress: ProgressState }
  | { state: "done"; look: CrashLook }
  | { state: "failed"; reason: string };

export const latest = $state<{
  status: CrashStatus | null;
  at: number;
  look: LookState;
}>({ status: null, at: 0, look: { state: "idle" } });

/** Reads the status again when the last is older than half an hour, then looks if one is due and none has run. Quiet. */
export async function refreshIfStale(): Promise<void> {
  if (Date.now() - latest.at < FRESH_MS) return;
  latest.at = Date.now();
  const answer = await readCrashStatus();
  if (answer.state !== "ready") return;
  latest.status = answer.status;
  if (answer.status.due && latest.look.state === "idle") await look();
}

async function look(): Promise<void> {
  latest.look = { state: "looking", progress: started() };
  const answer = await lookAfterCrash((m) => {
    if (latest.look.state === "looking")
      latest.look = {
        state: "looking",
        progress: heard(latest.look.progress, m),
      };
  });
  latest.look =
    answer.state === "ready"
      ? { state: "done", look: answer.look }
      : { state: "failed", reason: answer.failure.detail };
}

/** What the last Put back said (0.123.0): the files written back, or why it could not. */
export const putBack = $state<{
  state: "idle" | "putting" | "done" | "failed";
  restored: string[];
  reason: string;
}>({ state: "idle", restored: [], reason: "" });

/**
 * Puts back every zero-filled file git keeps, after the owner's yes (0.123.0). The look then shows what a fresh look still finds,
 * so a file put back leaves the note.
 */
export async function putBackFiles(): Promise<void> {
  if (latest.look.state !== "done" || putBack.state === "putting") return;
  const days = latest.look.look.days;
  putBack.state = "putting";
  const answer = await putBackAfterCrash(days);
  if (answer.state !== "ready") {
    putBack.state = "failed";
    putBack.reason = answer.failure.detail;
    return;
  }
  putBack.state = "done";
  putBack.restored = answer.done.restored;
  if (latest.look.state === "done")
    latest.look = {
      state: "done",
      look: { ...latest.look.look, files: answer.done.files },
    };
}

/** What the last restore of a game's Workshop mods said (0.191.0), by game. */
export const workshopBack = $state<
  Record<
    string,
    | { state: "restoring" }
    | { state: "done"; restored: number; kept: number; same: number }
    | { state: "failed"; reason: string }
  >
>({});

/** Restores one game's Workshop mods from the safe copies, after the owner's yes on Home (0.191.0). Never by itself. */
export async function restoreWorkshopMods(game: string): Promise<void> {
  if (workshopBack[game]?.state === "restoring") return;
  workshopBack[game] = { state: "restoring" };
  const answer = await restoreWorkshop(game);
  workshopBack[game] =
    answer.state === "ready"
      ? {
          state: "done",
          restored: answer.done.restored,
          kept: answer.done.kept,
          same: answer.done.same,
        }
      : { state: "failed", reason: answer.failure.detail };
}
