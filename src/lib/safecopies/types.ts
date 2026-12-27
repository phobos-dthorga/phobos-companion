import type { Failed } from "../shell/types";

/** A set's state at one destination (phobos-modkit 1.66.0 `safe-copies status`). */
export interface DestinationState {
  state: "copied" | "changed since" | "never copied" | "refused" | "not ready";
  lastCopied?: string | null;
  changed?: number;
  files?: number;
  why?: string;
  problem?: string;
  /** Kit 1.341.0, in the plain folder: what the copies hold, and the room they take on the disk. */
  bytes?: number;
  disk?: number;
}

/** One set, or one training of a set, with its kind and its state at each destination. */
export interface SafeSet {
  set: string;
  unit: string | null;
  /** "personal" from kit 1.67.0: the owner's own but private, such as notes about them or a game's settings. */
  kind: "own" | "game-derived" | "personal" | string;
  why: string;
  files: number;
  bytes: number;
  destinations: Record<string, DestinationState>;
  neverCopied: boolean;
}

/** Where copies go: a plain folder, or a clone of a private repository. */
export interface SafeDestination {
  name: string;
  folder: string;
  problem: string | null;
  privateLocal: boolean;
  shared: string[];
  lastRun: { name: string; time: string | null } | null;
  /** Kit 1.69.0, the repository's copy: commits it holds that its remote has not had yet; null when git cannot say. */
  unsent?: number | null;
}

/** Kit 1.69.0: a copy kept of a file the list no longer takes, such as a save that left the newest pair. Kit 1.71.0: a save that
 * is a folder is one copy, with how many files it holds. */
export interface KeptOnly {
  key: string;
  set: string;
  why: string;
  bytes: number;
  files?: number;
  earlier: number;
  earlierBytes: number;
}

export interface SafeStatus {
  game: string;
  /** Kit 1.71.0: which list this is, such as "phobos-modkit:kenshi" for a game's own list. */
  list?: string;
  notes: string[];
  sets: SafeSet[];
  destinations: SafeDestination[];
  keptOnly?: KeptOnly[];
}

/** Which list: a repository's own, or the game's own list (its saves and settings) that repository keeps (0.44.0). */
export interface ListRef {
  repository: string;
  list: boolean;
}

/** One list of safe copies the game's Home shows, as the host read it. */
export interface RepositoryCopies extends ListRef {
  status: SafeStatus;
  title: string;
  command_line: string;
}

/** The daily run (0.44.0; kit 1.71.0 `safe-copies schedule`). */
export interface DailyRun {
  schedule: {
    set: boolean;
    supported?: boolean;
    enabled?: boolean;
    at?: string | null;
    /** Runs a day, evenly from `at` (0.192.0; kit 1.270.0); absent or 1 for once a day. */
    times?: number;
  };
  next: string | null;
  last: {
    time: string | null;
    ok: boolean | null;
    copied: number;
    problems: string[];
  } | null;
}

export type DailyReading =
  | { state: "reading" }
  | { state: "browser" }
  | Failed
  | { state: "ready"; daily: DailyRun; refusal: string | null };

/** What Copy now or Check the copies did. */
export interface CopyResult {
  ok: boolean;
  title: string;
  refusal: string | null;
  data: {
    results?: {
      destination: string;
      copied: { path: string; bytes: number }[];
      same: number;
      failed: { path: string; error: string }[];
      warnings: string[];
      git: {
        committed: boolean;
        pushed: boolean | null;
        error: string | null;
      } | null;
    }[];
    destinations?: {
      destination: string;
      checked: number;
      problems: { path: string; problem: string }[];
    }[];
    /** Restore (0.43.0): files copied back, files already there unchanged, files replaced. */
    restored?: number;
    same?: number;
    replaced?: number;
  };
}

/** One list's packing (0.221.0; kit 1.336.0 `safe-copies pack`): what waits, what it would take, and what is packed already. */
export interface PackingList {
  repository: string;
  game?: string;
  /** Why the kit could not read this list. */
  problem?: string;
  started?: string | null;
  waiting?: number;
  waitingBytes?: number;
  /** A guess at the size after, from the largest one. */
  about?: number;
  held?: { files: number; plain: number; packed: number };
  /** Why packing would wait now, such as a running game. */
  wait?: string | null;
  done?: {
    files: number;
    plain: number;
    packed: number;
    left: number;
    stopped: string | null;
    failed: { path: string; error: string }[];
  };
}

export interface Packing {
  applied: boolean;
  refused: string | null;
  lists: PackingList[];
}

/** `packing` is null when the tool kit in use does not pack yet. */
export type PackingReading =
  | { state: "reading" }
  | { state: "browser" }
  | Failed
  | { state: "ready"; packing: Packing | null };

/** One place of large files kept small in place (0.226.0; kit 1.341.0 `safe-copies small`). */
export interface SmallPlace {
  name: string;
  files: number;
  bytes: number;
  /** The room it takes on the disk; null where the file system won't say. */
  disk: number | null;
  waiting: number;
  waitingBytes: number;
  /** Files left plain, as they would hardly shrink, and what share of their size they would take. */
  stays: number;
  staysShare: number | null;
  /** How this place can be kept small ("windows", "mark"), or null when it can't, with why. */
  way: string | null;
  why: string | null;
  says: string | null;
  done?: {
    files?: number;
    bytes?: number;
    disk?: number;
    stayed?: number;
    marked?: number;
    failed: { path: string; error: string }[];
  } | null;
}

export interface KeptSmall {
  /** When the owner first pressed it, or null while the daily run leaves these files alone. */
  started: string | null;
  refused: string | null;
  stopped: string | null;
  /** Why it would wait now, such as a running game. */
  wait: string | null;
  places: SmallPlace[];
}

/** `small` is null when the tool kit in use does not do this yet. */
export type SmallReading =
  | { state: "reading" }
  | { state: "browser" }
  | Failed
  | { state: "ready"; small: KeptSmall | null };

export type SafeCopiesReading =
  | { state: "reading" }
  | { state: "browser" }
  | Failed
  | { state: "ready"; repositories: RepositoryCopies[] };

export type CopyReading = Failed | { state: "done"; result: CopyResult };
