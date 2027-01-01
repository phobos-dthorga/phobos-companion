import type { Report } from "../reports/types";
import type { Failed, Failure, Waiting, Pending } from "../shell/types";

/** What a fact says happened (phobos-modkit `history`, kit 1.30.0). */
export type FactKind =
  | "product-started"
  | "version-written"
  | "entries-added"
  | "entries-reworded"
  | "entries-removed"
  | "version-removed"
  | "version-released"
  | "product-renamed"
  | "product-ended"
  | "installed"
  | "went-back"
  | "backed-up"
  | "built"
  | "encoded"
  | "setting-added"
  | "setting-removed"
  | "setting-default"
  | "duplicates-removed"
  | "backups-packed"
  | "safe-copies"
  | "mod-list-change"
  /** The running game recorded, and a memory watch ended (0.119.0; kit 1.153.0). */
  | "perf-recorded"
  | "memory-watched"
  /** The game crashed and left a file (0.253.0): read beside the facts, from the kit's `game-files crashes`. */
  | "crashed";

/** An entry a fact names: its opening words and section; a reworded one with its words before and after. */
export type FactEntry = {
  lead: string;
  section: string;
  was?: string;
  now?: string;
};

/** One thing that happened: from git (what a repository did) or from this PC's history log (what was done here). */
export type Fact = {
  kind: FactKind;
  /** An ISO time, in UTC. */
  time: string;
  source: "git" | "log";
  product?: string;
  /** The product's fixed ID from the repository's products file (the kit's `history`), the same under every name it has had. */
  productId?: string | null;
  mod?: string;
  repository?: string;
  commit?: string | null;
  subject?: string;
  changelog?: string;
  version?: string;
  count?: number;
  entries?: FactEntry[];
  summary?: string;
  heading?: string;
  /** For an ended product: the product whose changelog took in its history. */
  mergedInto?: string | null;
  /** For a renamed product: its names before and after. */
  was?: string;
  now?: string;
  backup?: string;
  fromVersion?: string;
  ok?: boolean;
  mods?: string[];
  /**
   * For a setting (kit 1.40.0): its saved key, the settings window's label where known, and its default before and after. For
   * backups packed, `before` and `after` are the backups' size in bytes instead.
   */
  key?: string;
  label?: string | null;
  before?: string | number | null;
  after?: string | number | null;
  /** For repeated backups removed: how much room it freed. */
  size?: number;
  /** For safe copies made: how many files, how many bytes, and where they went. */
  files?: number;
  bytes?: number;
  destinations?: string[];
  /** For a recording (0.119.0): its name and what it found first; for a memory watch, its name. Its words are in `label`. */
  recording?: string;
  finding?: string;
  watch?: string;
  /** For a crash: its file, which the page can have read in full. */
  crash?: string;
  /** For a mod list change: which list, and the change in the kit's words. */
  list?: string;
  change?: string;
};

export type Timeline = {
  repositories: string[];
  facts: Fact[];
  log_exists: boolean;
};

/** One crash of the game that left a file on this PC (phobos-modkit 1.394.0), with what failed in a sentence. */
export type GameCrash = {
  time: string;
  file: string;
  path: string;
  bytes: number;
  code: number | null;
  says: string;
  /** When Windows itself stopped without warning beside it; null otherwise. */
  nearShutdown: string | null;
};

export type CrashReading =
  { state: "reading" } | { state: "ready"; report: Report } | Failed;

export type TimelineReading = Waiting | { state: "ready"; timeline: Timeline };

/** Which changelog to read as it stood, and at which commit or moment. */
export type StoodRequest = {
  repository: string;
  changelog: string;
  product: string;
  commit: string | null;
  when: string | null;
};

export type StoodEntry = {
  section: string;
  text: string;
  lead: string;
  /** What happened to it since: kept, reworded (with its words now) or removed. */
  since: "kept" | "reworded" | "removed";
  now: string | null;
  /** The commit that wrote it, as the changelog stood then: its first 12 characters, or null (kit 1.31.0). */
  commit?: string | null;
};

export type StoodVersion = {
  version: string;
  heading: string;
  summary: string;
  entries: StoodEntry[];
};

export type Stood = {
  product: string;
  changelog: string;
  commit: { hash: string; time: string; author: string; subject: string };
  stillThere: boolean;
  versions: StoodVersion[];
  since: { added: number; reworded: number; removed: number };
};

export type AsItStood = {
  found: boolean;
  refusal: string | null;
  stood: Stood;
};

export type StoodReading = Pending | { state: "ready"; found: AsItStood };
