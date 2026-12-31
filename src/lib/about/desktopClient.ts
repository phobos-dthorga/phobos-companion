import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { SpeedReport } from "./speed";
import type { About, Licences } from "./types";

/** What the running program is, what it was built from, and what its repository holds since. Only reads. */
export async function readAbout(): Promise<
  { state: "ready"; about: About } | Failed
> {
  return ask<About, { state: "ready"; about: About }>("about", {}, (about) => ({
    state: "ready",
    about,
  }));
}

/** Opens one way to give in the browser (0.243.0). The host knows its address; the window only names the way. */
export async function openGiving(
  way: string,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("open_giving", { way }, () => ({
    state: "ready",
  }));
}

export type LicencesReading =
  | { state: "reading" }
  | { state: "ready"; licences: Licences }
  | typeof BROWSER
  | Failed;

/** Everything the program carries that others made (0.216.0). Only reads. */
export async function readLicences(): Promise<LicencesReading> {
  return ask<Licences, LicencesReading>("licences", {}, (licences) => ({
    state: "ready",
    licences,
  }));
}

export type TextsReading =
  | { state: "reading" }
  | { state: "ready"; texts: string[] }
  | typeof BROWSER
  | Failed;

/** The licence texts one of them came with, by its place in the list. */
export async function readTexts(component: number): Promise<TextsReading> {
  return ask<string[], TextsReading>(
    "licence_texts",
    { component },
    (texts) => ({
      state: "ready",
      texts,
    }),
  );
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
