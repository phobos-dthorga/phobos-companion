/** What a slice waits on, as the kit's `design-progress list` gives it (kit 1.285.0, `waitsFor`). */
export interface Wait {
  kind: "go" | "slice" | "card" | "pick" | "words";
  /** The slice, card or pick it names; null for a go and for words. */
  id: string | null;
  /** A card already answered, or a pick already picked: it waits on a session to act on it. */
  done: boolean;
  /** It waits on the owner: a go, a card not answered, a pick not picked. */
  owner: boolean;
  words: string;
}

/** A slice built in a version of a mod or tool. */
export interface BuiltVersion {
  mod: string;
  version: string;
  /** Another repository the slice was built in (kit 1.284.0); absent when it is the list's own. */
  repository?: string;
}

/**
 * A slice built by a commit (kit 1.292.0): work that changed no product's files, such as design lists and records, names its commit
 * instead of a version. Absent from the page before 0.201.0, which then could not draw a list holding one (the owner's screen note of
 * 20 Dec 2026).
 */
export interface BuiltCommit {
  commit: string;
  /** Another repository the commit is in; absent when it is the list's own. */
  repository?: string;
}

/** Where a slice was built: a version, or a commit. */
export type Built = BuiltVersion | BuiltCommit;

/** How many of the test rows a slice names have passed (kit 1.286.0, `seen`); null when seen in play is not worked out. */
export interface SeenCount {
  named: number;
  passed: number;
  partial: number;
  failed: number;
  /** Named rows accepted without the owner's word, by proof or as seen often: never passed (kit 1.334.0; absent from an older kit). */
  accepted?: number;
  /** Named rows the test list does not hold, which can never pass. */
  missing: string[];
  /** Named rows that could not be looked up, their repository not being on this PC (kit 1.310.0; absent from an older kit). */
  unread?: string[];
}

/** A test row a slice names: its # in the list's own repository, or a row in another's test list (kit 1.310.0). */
export type NamedTest = string | { repository: string; row: string };

export interface Slice {
  id: string;
  name: string;
  state: "firm" | "sketch" | "dropped" | "merged";
  go: "waits" | { date: string; words: string } | null;
  built: Built[];
  pieces: {
    id: string;
    name: string;
    state: string;
    built: Built[];
    tests?: NamedTest[];
  }[];
  /** The record rows it builds, such as "HO6" (absent from an older kit); Ask a session names them (0.202.0). */
  rows?: string[];
  /** The test-list rows it names (kit 1.286.0; absent from an older kit). */
  tests?: NamedTest[];
  /** The count behind seen in play (kit 1.286.0); null or absent when it is not worked out. */
  seen?: SeenCount | null;
  /** Each null when it cannot be worked out yet, with the reason under `notYet`. */
  steps: {
    designed: boolean;
    answered: boolean | null;
    built: boolean;
    seenInPlay: boolean | null;
  };
  notYet: Partial<Record<"answered" | "seenInPlay", string>>;
  piecesBuilt: number;
  piecesLive: number;
  waitsFor: Wait[];
  needsYou: boolean;
  /** A dropped slice's reason, and a merged one's slice. */
  why?: string;
  into?: string;
}

export interface Project {
  id: string;
  title: string;
  records: string[];
  file: string;
  /** The date of the last commit to the project's list; null before it is committed (kit 1.285.0). */
  lastChanged: string | null;
  slices: Slice[];
}

export interface DesignsList {
  /** The entry on the owner's list each repository is under, by its id (0.206.0), for links into another repository. */
  games?: Record<string, string>;
  repositories: {
    repository: string;
    root: string;
    projects: Project[];
    /** Why the kit refused this repository's lists; it then has no projects. */
    refusal?: string;
  }[];
}

/** A block of a kit report, as the handoff uses them (the kit's report format 1): words, bullets, a table or code. */
export type ReportBlock =
  | { type: "text"; text: string }
  | { type: "bullets"; items: string[] }
  | { type: "findings"; items: { text: string }[] }
  | { type: "table"; headers: string[]; rows: unknown[][] }
  | { type: "code"; language: string; lines: string[] }
  | { type: string };

/** A kit report: the handoff's prompt is this, written out as Markdown (0.202.0). */
export interface Report {
  title: string;
  facts: { label: string; value: string }[];
  lines: string[];
  blocks: ReportBlock[];
  sections: { heading: string; level: number; blocks: ReportBlock[] }[];
}

/** Another repository a slice is wholly built in, and what a session there follows (kit 1.312.0, HO10). */
export interface HandoffBuiltIn {
  repository: string;
  /** Whether it was found on this PC; when it was not, the handoff stays with the list's repository. */
  onThisPc: boolean;
  gate: string | null;
  changelogs: string[];
  release: { words: string; document: string | null } | null;
  pin: string | null;
}

/**
 * One slice's handoff (kit 1.288.0, `design-progress handoff ID`; phobos-rimworld's slice ho-s4, HO8): a prompt to build, a
 * planning prompt when there is no go, a build prompt with its warnings when other waits are open, or nothing for a built slice.
 */
export interface Handoff {
  report: Report;
  data:
    | { ok: false; refusal: string }
    | {
        ok: true;
        mode: "build" | "warn" | "plan" | "built";
        /** The waits not cleared, which a warning handoff names first. */
        stops: string[];
        /** Where the session is: the list's repository, or the other one all of the slice is built in (kit 1.312.0). */
        repository: string;
        /** The repository whose list holds the slice (kit 1.312.0; absent from an older kit). */
        listRepository?: string;
        /** What the other repository asks for; null when the slice is built in the list's own (absent from an older kit). */
        builtIn?: HandoffBuiltIn | null;
        slice: { id: string; name: string; rows: string[] };
        project: { id: string; title: string; file: string; records: string[] };
      };
}

/** A slice as the plan names it, in another's clash. */
export interface PlanSliceRef {
  repository: string;
  id: string;
}

/** Why two slices should not be built side by side, or one waits (kit 1.289.0, HO4). */
export interface Clash {
  kind: "after" | "mod" | "files" | "held" | string;
  /** A hard clash keeps two slices apart; a soft one (same mod, held now) only needs minding. */
  hard: boolean;
  words: string;
  slice: PlanSliceRef;
  with: PlanSliceRef | null;
}

/** A ready slice in a wave. */
export interface PlanEntry {
  repository: string;
  project: string;
  projectTitle: string;
  id: string;
  name: string;
  file: string;
  touches: string[];
  /** Whether the slice says what it changes; one that does not clashes with nothing it can know, never read as safe. */
  knowsTouches: boolean;
  clashes: Clash[];
  wave: number;
}

/** A slice not ready, and why: what it waits on, or only a go. */
export interface PlanWaiting {
  repository: string;
  project: string;
  projectTitle: string;
  id: string;
  name: string;
  waitsOn?: string[];
}

/** What can run together (kit 1.289.0, `design-progress plan`; HO4, HO8): the ready slices in waves, and what is held back. */
export interface Plan {
  waves: PlanEntry[][];
  heldBack: PlanWaiting[];
  waitingForGo: PlanWaiting[];
  /** Each mod two or more ready slices raise, once (kit 1.295.0); before it, each slice's clashes said so as kind "mod". */
  sameMod?: SameMod[];
  /** How the waves are sorted, in words. */
  limit?: string;
}

/** A mod raised by two or more ready slices (kit 1.295.0): a soft clash, one after the other or one shared version. */
export interface SameMod {
  mod: string;
  repository: string | null;
  slices: (PlanSliceRef & { wave: number })[];
}

/** What saving a handoff to the queue answered (kit 1.295.0, `design-progress queue-add`). */
export type Queued =
  | {
      ok: true;
      handoff: {
        id: string;
        /** Where the slice is built: a session starting there is told of it. */
        repository: string;
        /** The repository whose list holds the slice (kit 1.312.0; absent from an older kit). */
        listRepository?: string;
        slice: string;
      };
    }
  | { ok: false; refusal: string; existing?: string };
