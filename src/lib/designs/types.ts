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

export interface Built {
  mod: string;
  version: string;
  /** Another repository the slice was built in (kit 1.284.0); absent when it is the list's own. */
  repository?: string;
}

/** How many of the test rows a slice names have passed (kit 1.286.0, `seen`); null when seen in play is not worked out. */
export interface SeenCount {
  named: number;
  passed: number;
  partial: number;
  failed: number;
  /** Named rows the test list does not hold, which can never pass. */
  missing: string[];
}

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
    tests?: string[];
  }[];
  /** The test-list rows it names, by their # (kit 1.286.0; absent from an older kit). */
  tests?: string[];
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
  repositories: {
    repository: string;
    root: string;
    projects: Project[];
    /** Why the kit refused this repository's lists; it then has no projects. */
    refusal?: string;
  }[];
}
