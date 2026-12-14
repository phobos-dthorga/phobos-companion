import type { Failed } from "../shell/types";

/** How the words match (phobos-modkit `search`): whole words, or any three letters or more. */
export type Mode = "words" | "letters";

/** Where a search looks first (`docs/search.md`): the page you came from, play, code, help, or everywhere. */
export type Context = "page" | "play" | "code" | "help" | "everywhere";

/** What a match opens, as the tool kit names it: never a page, so the window decides where it goes. */
export type Target =
  | { kind: "def"; name: string; type?: string; patched?: boolean }
  | { kind: "save"; save: string; thing?: string; search?: string }
  | { kind: "log"; signature: string }
  | { kind: "recording"; recording: string; label?: string; method: string }
  | { kind: "file"; repository: string; path: string; line: number }
  | { kind?: undefined };

/** Where the words stand in a piece of text: [start, end] in characters. */
export type Spans = [number, number][];

export type Match = {
  source: string;
  name: string;
  label: string;
  text: string;
  group: string;
  mods: string[];
  package: string;
  kind: string;
  defType: string;
  target: Target;
  whole: boolean;
  marks: { name: Spans; label: Spans; text: Spans };
};

export type Group = { name: string; count: number };

/** One of the tool kit's sources in an overview. */
export type KitSource = {
  id: string;
  title: string;
  context: string;
  asked: boolean;
  available: boolean;
  reason?: string;
  built?: boolean;
  builtAt?: string | null;
  entries?: number;
  count: number;
  groups: Group[];
  moreGroups?: number;
};

export type Overview = {
  words: string;
  mode: Mode;
  terms: string[];
  dropped: string[];
  short: boolean;
  total: number;
  sources: KitSource[];
  ms: number;
};

export type Matches = {
  count: number;
  page: number;
  pages: number;
  per: number;
  items: Match[];
  ms: number;
};

/** A source's state, from the kit's `search sources` or `build`. */
export type SourceState = {
  id: string;
  title: string;
  available: boolean;
  reason?: string;
  built?: boolean;
  builtAt?: string | null;
  entries?: number;
  current?: boolean;
  state?: "built" | "reused" | "failed";
  seconds?: number;
};

/** What the host answers from the tool kit: `available` is false where the kit has no Search. */
export type SearchReading = {
  available: boolean;
  data: unknown;
  command_line: string;
};

/** The Explorer's held snapshot, searched (phobos-modkit 1.214.0's `search` request through the held session). */
export type SnapshotFound = {
  short: boolean;
  dropped: string[];
  count: number;
  more?: boolean;
  types: {
    type: string;
    module: string;
    owner: string;
    count: number;
    bytes: number;
    marks: Spans;
  }[];
  groups: Group[];
  described: { type: string; summary: string; marks: Spans }[];
  describedCount: number;
};

export type SnapshotAnswer = {
  /** False while the Explorer holds no snapshot. */
  held: boolean;
  ok: boolean;
  data: SnapshotFound | null;
  error: string | null;
};

export type Asked<T> =
  | { state: "reading" }
  | { state: "browser" }
  | Failed
  | { state: "ready"; value: T };
