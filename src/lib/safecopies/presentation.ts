import type {
  CopyResult,
  DestinationState,
  ListRef,
  KeptSmall,
  Packing,
  RepositoryCopies,
  SafeSet,
} from "./types";

/**
 * The times the daily run offers as buttons (0.44.0; an agent default, for the owner to change: buttons rather than a free time,
 * spread over the day, since a run missed while the PC was off is caught up at the next sign-in).
 */
export const DAILY_TIMES = ["03:00", "09:00", "13:00", "19:00"] as const;

/** How many runs a day the daily run offers (0.192.0; the kit's `--times`, the host's `RUNS_A_DAY`). */
export const RUNS_A_DAY = [1, 2, 3, 4, 6, 8, 12] as const;

/** One key for a list on the card: its repository, and whether it is the game's own list that repository keeps (0.44.0). */
export function listKey(where: ListRef): string {
  return where.list ? `${where.repository}#game` : where.repository;
}

/** How many sets were never copied, and how many changed since their copy, across every repository. */
export function summarise(repositories: RepositoryCopies[]): {
  never: number;
  changed: number;
  sets: number;
} {
  const sets = repositories.flatMap((r) => r.status.sets);
  return {
    never: sets.filter((s) => s.neverCopied).length,
    changed: sets.filter(
      (s) =>
        !s.neverCopied &&
        Object.values(s.destinations).some((d) => d.state === "changed since"),
    ).length,
    sets: sets.length,
  };
}

/** How many files the repositories' copies have not sent yet (0.43.0), counted for the card and Home's note (0.95.0). */
export function unsentOf(repositories: RepositoryCopies[]): number {
  return repositories
    .flatMap((r) => r.status.destinations)
    .reduce((n, d) => n + (d.unsent ?? 0), 0);
}

/** The words for a set's kind. A kind this program does not know yet is said to be kept private, never to be ours. */
export function kindKey(kind: string): string {
  switch (kind) {
    case "own":
      return "safe-copies-kind-own";
    case "game-derived":
      return "safe-copies-kind-game-derived";
    case "personal":
      return "safe-copies-kind-personal";
    default:
      return "safe-copies-kind-other";
  }
}

/** A set's name as people read it: the set, then the training or file it stands for. */
export function setName(set: SafeSet): string {
  return set.unit ? `${set.set} / ${set.unit}` : set.set;
}

/** The locale key and its values for one cell: copied when, changed since when, never copied, not taken here, not ready. */
export function cellKey(state: DestinationState): {
  key: string;
  when: string | null;
  count: number;
} {
  switch (state.state) {
    case "copied":
      return {
        key: "safe-copies-state-copied",
        when: state.lastCopied ?? null,
        count: 0,
      };
    case "changed since":
      return state.lastCopied
        ? {
            key: "safe-copies-state-changed",
            when: state.lastCopied,
            count: state.changed ?? 0,
          }
        : { key: "safe-copies-state-never", when: null, count: 0 };
    case "never copied":
      return { key: "safe-copies-state-never", when: null, count: 0 };
    case "refused":
      return { key: "safe-copies-state-refused", when: null, count: 0 };
    default:
      return { key: "safe-copies-state-not-ready", when: null, count: 0 };
  }
}

/** Whether a set wants a look: never copied anywhere it may go, or changed since its copy. */
export function wantsCopy(set: SafeSet): boolean {
  return (
    set.neverCopied ||
    Object.values(set.destinations).some((d) => d.state === "changed since")
  );
}

/** What Copy now did, counted: files copied, left as they were, failed, and whether the repository's copy was sent. */
export function copyCounts(result: CopyResult): {
  copied: number;
  bytes: number;
  same: number;
  failed: number;
  firstProblem: string | null;
  sent: "sent" | "nothing-new" | "not-sent" | "none";
} {
  const results = result.data.results ?? [];
  const problems = results.flatMap((r) => [
    ...r.failed.map((f) => `${f.path}: ${f.error}`),
    ...r.warnings,
  ]);
  const git = results.find((r) => r.git)?.git ?? null;
  return {
    copied: results.reduce((n, r) => n + r.copied.length, 0),
    bytes: results.reduce(
      (n, r) => n + r.copied.reduce((m, c) => m + c.bytes, 0),
      0,
    ),
    same: results.reduce((n, r) => n + r.same, 0),
    failed: problems.length,
    firstProblem: problems[0] ?? null,
    sent:
      git === null
        ? "none"
        : git.pushed
          ? "sent"
          : git.error
            ? "not-sent"
            : "nothing-new",
  };
}

/** What Check the copies found: copies checked, and the first problem. */
export function checkCounts(result: CopyResult): {
  checked: number;
  problems: number;
  firstProblem: string | null;
} {
  const found = result.data.destinations ?? [];
  const problems = found.flatMap((d) =>
    d.problems.map((p) => `${p.path}: ${p.problem}`),
  );
  return {
    checked: found.reduce((n, d) => n + d.checked, 0),
    problems: problems.length,
    firstProblem: problems[0] ?? null,
  };
}

/** What the packing panel says, over every list (0.221.0): what waits, what is packed, and why it would wait now. */
export function packingTotals(packing: Packing): {
  waiting: number;
  waitingBytes: number;
  about: number;
  held: { files: number; plain: number; packed: number };
  started: boolean;
  wait: string | null;
  problem: string | null;
} {
  const lists = packing.lists;
  const sum = (of: (list: Packing["lists"][number]) => number | undefined) =>
    lists.reduce((total, list) => total + (of(list) ?? 0), 0);
  return {
    waiting: sum((l) => l.waiting),
    waitingBytes: sum((l) => l.waitingBytes),
    about: sum((l) => l.about),
    held: {
      files: sum((l) => l.held?.files),
      plain: sum((l) => l.held?.plain),
      packed: sum((l) => l.held?.packed),
    },
    started: lists.some((l) => l.started),
    wait: lists.find((l) => l.wait)?.wait ?? null,
    problem: lists.find((l) => l.problem)?.problem ?? null,
  };
}

/** What a packing did, over every list: how many, their sizes before and after, and what was left or failed. */
export function packedCounts(packing: Packing): {
  files: number;
  plain: number;
  packed: number;
  left: number;
  why: string | null;
  failed: number;
  firstProblem: string | null;
} {
  const done = packing.lists.flatMap((l) => (l.done ? [l.done] : []));
  const failed = done.flatMap((d) => d.failed);
  return {
    files: done.reduce((n, d) => n + d.files, 0),
    plain: done.reduce((n, d) => n + d.plain, 0),
    packed: done.reduce((n, d) => n + d.packed, 0),
    left: done.reduce((n, d) => n + d.left, 0),
    why: done.find((d) => d.stopped)?.stopped ?? null,
    failed: failed.length,
    firstProblem: failed[0] ? `${failed[0].path}: ${failed[0].error}` : null,
  };
}

/** What a list's copies hold at one place, and the room they take on the disk there (0.226.0); zero where the kit doesn't say. */
export function roomOf(
  sets: SafeSet[],
  destination: string,
): { bytes: number; disk: number } {
  const states = sets.flatMap((s) => s.destinations[destination] ?? []);
  return {
    bytes: states.reduce((n, s) => n + (s.bytes ?? 0), 0),
    disk: states.reduce((n, s) => n + (s.disk ?? s.bytes ?? 0), 0),
  };
}

/** What the kept-small panel says over every place (0.226.0): what waits, and whether anything here can be kept small at all. */
export function smallTotals(small: KeptSmall): {
  waiting: number;
  waitingBytes: number;
  can: boolean;
} {
  return {
    waiting: small.places.reduce((n, p) => n + p.waiting, 0),
    waitingBytes: small.places.reduce((n, p) => n + p.waitingBytes, 0),
    can: small.places.some((p) => p.way !== null),
  };
}

/** What keeping them small did, over every place. */
export function smallCounts(small: KeptSmall): {
  files: number;
  bytes: number;
  disk: number;
  stayed: number;
  marked: number;
  why: string | null;
  failed: number;
  firstProblem: string | null;
} {
  const done = small.places.flatMap((p) => (p.done ? [p.done] : []));
  const sum = (of: (one: (typeof done)[number]) => number | undefined) =>
    done.reduce((n, one) => n + (of(one) ?? 0), 0);
  const failed = done.flatMap((one) => one.failed);
  return {
    files: sum((d) => d.files),
    bytes: sum((d) => d.bytes),
    disk: sum((d) => d.disk),
    stayed: sum((d) => d.stayed),
    marked: sum((d) => d.marked),
    why: small.stopped,
    failed: failed.length,
    firstProblem: failed[0] ? `${failed[0].path}: ${failed[0].error}` : null,
  };
}
