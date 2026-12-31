import type { Failed } from "../shell/types";

/** One version's line from the changelog. */
export type VersionNote = {
  version: string;
  date: string | null;
  summary: string;
};

export type Library = { name: string; licence: string };

/** One thing the program carries that others made (0.216.0). */
export type Carried = {
  name: string;
  version: string;
  licence: string;
  source: string;
  part: string;
  note: string;
};

/** Everything carried, and the page beside the program that holds every licence text. */
export type Licences = { page: string; components: Carried[] };

/** A way to give whose address is set (0.243.0). */
export type Way = { id: string; name: string; address: string };

/** What the host says about the running program (0.25.0). */
export type About = {
  version: string;
  built_commit: string | null;
  built_unix: number | null;
  /** Only when that repository is on this PC (0.216.0). */
  built_from: string | null;
  repository_name: string;
  program: string | null;
  data_folder: string | null;
  source: string | null;
  repository_version: string | null;
  commits_since: number | null;
  this_version: VersionNote | null;
  newer: VersionNote[];
  installer: string | null;
  libraries: Library[];
  giving: Way[];
};

export type AboutReading =
  | { state: "reading" }
  | { state: "ready"; about: About }
  | { state: "browser" }
  | Failed;
