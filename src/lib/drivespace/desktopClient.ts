import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { Drive, LevelAnswer } from "./types";

type Ready = { state: "ready"; answer: LevelAnswer };

/** Every drive of this PC, its room and when it was last looked at (0.247.0). Quick; only reads. */
export async function readDrives(): Promise<
  { state: "ready"; drives: Drive[] } | Failed
> {
  return ask<{ drives: Drive[] }, { state: "ready"; drives: Drive[] }>(
    "drive_space_drives",
    {},
    (answer) => ({ state: "ready", drives: answer?.drives ?? [] }),
  );
}

/** One folder's level from the last look; the drive's top when `at` is empty. Only reads what was kept. */
export async function openLevel(
  drive: string,
  at: string,
): Promise<Ready | Failed> {
  return ask<LevelAnswer, Ready>(
    "drive_space_open",
    { drive, at },
    (answer) => ({
      state: "ready",
      answer,
    }),
  );
}

/** Reads the whole drive now, on the person's press, and gives its top. It only reads. */
export async function lookNow(
  drive: string,
  onProgress?: OnProgress,
): Promise<Ready | Failed> {
  return ask<LevelAnswer, Ready>(
    "drive_space_look",
    { drive, onProgress: progressChannel(onProgress) },
    (answer) => ({ state: "ready", answer }),
  );
}

/** Opens the file manager at a file or folder the page listed. */
export async function showInFolder(
  path: string,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("drive_space_show", { path }, () => ({
    state: "ready",
  }));
}
