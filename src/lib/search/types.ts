import type { Failed } from "../shell/types";

/** How the words match (phobos-modkit `search`): whole words, or any three letters or more. */
export type Mode = "words" | "letters";

/** Where a search looks first (`docs/search.md`): the page you came from, play, code, help, your own records, or everywhere. */
export type Context =
  "page" | "play" | "code" | "help" | "records" | "everywhere";

/** What a match opens, as the tool kit names it: never a page, so the window decides where it goes. */
export type Target =
  | { kind: "def"; name: string; type?: string; patched?: boolean }
  | { kind: "save"; save: string; thing?: string; search?: string }
  | { kind: "log"; signature: string }
  | { kind: "recording"; recording: string; label?: string; method: string }
  | { kind: "file"; repository: string; path: string; line: number }
  | { kind?: undefined };

/** What a match in the person's own records is (0.253.0; phobos-modkit `record-search`), and what is known of it. */
export type OwnTarget =
  | {
      kind: "doc";
      repository: string;
      game: string | null;
      path: string;
      line: number;
      title: string;
      above: string[];
    }
  | {
      kind: "entry";
      repository: string;
      game: string | null;
      changelog: string;
      product: string;
      version: string;
      section: string;
      lead: string;
      title: string;
    }
  | {
      kind: "card";
      repository: string;
      id: string;
      /** Whether the card is still on the Decisions page. */
      standing: boolean;
      title: string;
      asked?: string | null;
      at: string | null;
    }
  | {
      kind: "handoff";
      id: string;
      title: string;
      at: string | null;
      taken?: string | null;
    }
  | { kind: "note"; program: string; title: string; at: string; line: number }
  | {
      kind: "chat";
      program: string;
      session: string;
      title: string;
      began: string | null;
      at: string | null;
      who?: "person" | "agent";
      /** What the person chose, or typed, on a question card (0.257.0, kit 1.395.0). */
      picked?: boolean;
    };

/** One entry in the reading panel: the match, or what stands before or after it. */
export type OpenedPart = {
  spot: number;
  name: string;
  text: string;
  label: string;
  kind: string;
  here: boolean;
  cut: boolean;
  target: OwnTarget;
};

/** A match with what stands around it; `before` and `after` are how many more there are on each side. */
export type Opened = {
  found: boolean;
  source: string;
  title: string;
  group: string;
  kind: string;
  target: OwnTarget;
  items: OpenedPart[];
  before: number;
  after: number;
};

/** The person's switches: the two private sources, and whether agent sessions may search those that are on. */
export type Switches = { notes: boolean; chats: boolean; sessions: boolean };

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
  target: Target | OwnTarget;
  /** What a match of the person's own records is in, and where: what its reading panel is opened with (0.253.0). */
  unit?: string;
  spot?: number;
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
  /** Switched off by the person (0.253.0). */
  off?: boolean;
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
  off?: boolean;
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
