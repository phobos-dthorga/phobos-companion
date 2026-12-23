import type { KeptMark } from "../shell/desktopClient";
import type { Failure, Pending } from "../shell/types";

/** One guard of a repository's `config/code-guards.json`, with its counts (kit 1.164.0 `code guards`). */
export type Guard = {
  id: string;
  rule: string;
  use: string;
  pattern: string;
  files: string[];
  strings: boolean;
  except: { path: string; why: string }[];
  new: number;
  excused: number;
};

/** A new copy of a rule kept in one place: where, the line, the rule and what to use instead. */
export type NewCopy = {
  guard: string;
  path: string;
  line: number;
  text: string;
  rule: string;
  use: string;
};

/** A match an exception excused, with its reason. */
export type Excused = {
  guard: string;
  path: string;
  line: number;
  text: string;
  why: string;
};

/** An exception that excuses nothing now. */
export type StaleException = { guard: string; path: string; why: string };

export type GuardsData = {
  repository: string;
  files: number;
  guards: Guard[];
  new: NewCopy[];
  excused: Excused[];
  stale: StaleException[];
  unread: string[];
  waiting: number;
};

/** The guards as the host sends them: none kept (`available` false), a file the kit cannot use (`error`), or the reading. */
export type GuardsReading = {
  available: boolean;
  data: GuardsData | { error: string } | null;
};

/** One place a family is found: lines `start` to `end` of a file, in a class and method (`Type.Member`, or ""). */
export type Member = { path: string; start: number; end: number; in: string };

/** A line of code in one member, by its number in the file. */
export type CodeLine = { line: number; text: string };

export type FamilyKind = "copy" | "drift" | "shape";

/** A family of repeated blocks (kit 1.164.0 `code repeats`). */
export type Family = {
  shape: string;
  kind: FamilyKind;
  lines: number;
  places: number;
  saving: number;
  same: number;
  members: Member[];
  /** Each difference: one list per member, in `members` order, of the lines it holds there; empty where a member lacks it. */
  differences: CodeLine[][][];
  /** Its reason, for a family the repository left on purpose. */
  why?: string;
};

export type RepeatsData = {
  repository: string;
  files: number;
  lines: number;
  minLines: number;
  readNow: number;
  families: number;
  saving: number;
  drifted: number;
  faint: number;
  shown: Family[];
  accepted: number;
  acceptedFamilies: Family[];
  stale: { shape?: string; files?: string[]; why: string }[];
  waiting: number;
  error?: string;
};

/** A reading as the page holds it: still reading, failed, or ready, with when it was kept while a fresh one is read. */
export type Held<T> =
  | Pending
  | {
      state: "ready";
      data: T;
      /** When a kept answer was read, while it is on screen and a fresh one is read; null once fresh. */
      keptAt: KeptMark | null;
      /** Why reading again failed, while the last answer stays on screen. */
      again: Failure | null;
    };
