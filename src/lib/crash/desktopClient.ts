import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { CrashLook, CrashStatus, PutBack, WorkshopBack } from "./types";

/** The crash dumps kept, and whether a look is due (0.105.0). Quick; only reads. */
export async function readCrashStatus(): Promise<
  { state: "ready"; status: CrashStatus } | Failed
> {
  return ask<CrashStatus, { state: "ready"; status: CrashStatus }>(
    "crash_status",
    {},
    (status) => ({ state: "ready", status }),
  );
}

/** Looks for files a crash left filled with zeros; the host refuses when none is due (0.105.0). Only reads. */
export async function lookAfterCrash(
  onProgress?: OnProgress,
): Promise<{ state: "ready"; look: CrashLook } | Failed> {
  return ask<CrashLook, { state: "ready"; look: CrashLook }>(
    "crash_look_now",
    { onProgress: progressChannel(onProgress) },
    (look) => ({ state: "ready", look }),
  );
}

/** Puts back every zero-filled file git keeps, after the owner's yes (0.123.0); the host refuses while the kit says otherwise. */
export async function putBackAfterCrash(
  days: number,
  onProgress?: OnProgress,
): Promise<{ state: "ready"; done: PutBack } | Failed> {
  return ask<PutBack, { state: "ready"; done: PutBack }>(
    "crash_put_back",
    { days, onProgress: progressChannel(onProgress) },
    (done) => ({ state: "ready", done }),
  );
}

/**
 * Restores a game's Workshop mods from the safe copies into its Workshop folder, after the owner's yes (0.191.0). The host checks
 * the game's name and the manifest; the kit refuses while Steam runs, never replaces a different file and deletes nothing.
 */
export async function restoreWorkshop(
  game: string,
  onProgress?: OnProgress,
): Promise<{ state: "ready"; done: WorkshopBack } | Failed> {
  return ask<WorkshopBack, { state: "ready"; done: WorkshopBack }>(
    "crash_restore_workshop",
    { game, onProgress: progressChannel(onProgress) },
    (done) => ({ state: "ready", done }),
  );
}
