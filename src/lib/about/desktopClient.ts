import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { SpeedReport } from "./speed";
import type { About } from "./types";

/** What the running program is, what it was built from, and what its repository holds since. Only reads. */
export async function readAbout(): Promise<
  { state: "ready"; about: About } | Failed
> {
  return ask<About, { state: "ready"; about: About }>("about", {}, (about) => ({
    state: "ready",
    about,
  }));
}

export type SpeedReading =
  | { state: "reading" }
  | { state: "ready"; report: SpeedReport }
  | typeof BROWSER
  | Failed;

/** How long the program's own pages took to open, version by version (0.208.0). Only reads. */
export async function readSpeed(): Promise<SpeedReading> {
  if (inBrowser()) return BROWSER;
  return ask<SpeedReport, SpeedReading>("page_speed", {}, (report) => ({
    state: "ready",
    report,
  }));
}
