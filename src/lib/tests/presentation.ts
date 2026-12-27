export { formatDay } from "../shell/dates";
import type {
  DecisionWord,
  Fault,
  OwnerWord,
  PartCheck,
  Sighting,
  Steady,
  TestList,
  TestRow,
  VerdictWord,
} from "./types";

/**
 * The shelves of the Tests page, in the order they are shown. The first four are phobos-rimworld's slice ta-s5 (0.219.0): rows whose
 * look, sound, words or feel is yours to judge ("look"), rows accepted without your word ("accepted", which is never passed), rows a
 * fault or you took back ("back"), and rows waiting for play, which ask nothing. "check" and "unrowed" came with the kit's judged
 * evidence (0.9.0): rows whose notes don't stand as evidence, and notes no row names.
 */
export type Shelf =
  | "look"
  | "accepted"
  | "back"
  | "waiting"
  | "seen"
  | "check"
  | "judged"
  | "done"
  | "unrowed";

export const SHELVES: Shelf[] = [
  "look",
  "accepted",
  "back",
  "waiting",
  "seen",
  "check",
  "judged",
  "done",
  "unrowed",
];

/** Each shelf's button and the line under it, as message keys. */
export const SHELF_WORDS: Record<Shelf, { label: string; note: string }> = {
  look: { label: "tests-shelf-look", note: "tests-shelf-look-note" },
  accepted: {
    label: "tests-shelf-accepted",
    note: "tests-shelf-accepted-note",
  },
  back: { label: "tests-shelf-back", note: "tests-shelf-back-note" },
  seen: { label: "tests-shelf-seen", note: "tests-shelf-seen-note" },
  check: { label: "tests-shelf-check", note: "tests-shelf-check-note" },
  waiting: { label: "tests-shelf-waiting", note: "tests-shelf-waiting-note" },
  judged: { label: "tests-shelf-judged", note: "tests-shelf-judged-note" },
  done: { label: "tests-shelf-done", note: "tests-shelf-done-note" },
  unrowed: { label: "tests-shelf-unrowed", note: "tests-shelf-unrowed-note" },
};

/** What a verdict says on its row, and in the line read out once it is recorded. */
export const VERDICT_WORDS: Record<
  VerdictWord,
  { shown: string; recorded: string }
> = {
  passed: { shown: "tests-you-passed", recorded: "tests-recorded-passed" },
  failed: { shown: "tests-you-failed", recorded: "tests-recorded-failed" },
  "taken-back": {
    shown: "tests-you-took-back",
    recorded: "tests-recorded-taken-back",
  },
  cleared: { shown: "tests-you-cleared", recorded: "tests-recorded-cleared" },
};

/** The line read out once a decision on a note no row names is recorded. */
export const DECISION_WORDS: Record<DecisionWord, string> = {
  "make-row": "tests-decided-make-row",
  "no-row": "tests-decided-no-row",
  cleared: "tests-decided-cleared",
};

/** Something about a row's notes to look into: they came, but they don't stand as evidence. */
export type Concern =
  | { kind: "off"; part: string; saw: string; expects: string }
  | { kind: "stale"; part: string; version: string }
  | { kind: "fault"; part: string }
  | { kind: "order"; rule: string; on: string; time: string; detail: string };

/** A note's figures as "W 0.09, loadsA 0"; empty when it has none. */
export function figures(values: Record<string, number> | undefined): string {
  return Object.entries(values ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${name} ${value}`)
    .join(", ");
}

/** Everything about a row's notes to look into: figures off, seen only before the row changed, gone wrong, out of order. */
export function concerns(row: TestRow): Concern[] {
  const found: Concern[] = [];
  for (const part of row.parts ?? []) {
    if (part.state === "off") {
      found.push({
        kind: "off",
        part: part.name,
        saw: figures(part.off.at(-1)?.values),
        expects: part.expected.join("; "),
      });
    } else if (part.state === "stale") {
      found.push({
        kind: "stale",
        part: part.name,
        version: part.stale_version,
      });
    } else if (part.state === "fault") {
      found.push({ kind: "fault", part: part.name });
    }
  }
  for (const problem of row.order_problems ?? []) {
    found.push({
      kind: "order",
      rule: problem.rule,
      on: problem.kind || problem.on,
      time: problem.time,
      detail: problem.detail,
    });
  }
  return found;
}

function counts(part: PartCheck): boolean {
  return part.state === "seen" || part.state === "expected";
}

/** For a row in parts: which were seen and which are still to see; null for a row of one part. */
export function partsSummary(
  row: TestRow,
): { seen: string[]; missing: string[]; total: number } | null {
  const parts = row.parts ?? [];
  if (parts.length < 2) return null;
  return {
    seen: parts.filter(counts).map((p) => p.name),
    missing: parts.filter((p) => !counts(p)).map((p) => p.name),
    total: parts.length,
  };
}

/** What of a row is yours alone to judge, by claim; empty when nobody has read it, or nothing is. */
export function yours(row: TestRow): [string, OwnerWord][] {
  const standing = row.standing;
  return Object.entries(standing?.owner ?? standing?.but_for ?? {});
}

/**
 * Whether a row is accepted and only its wording is left to read (0.223.0; the owner's card ta-often-words, "Accept them but for their
 * words"): it has left every list of what waits, and is read last.
 */
export function onlyWordsLeft(row: TestRow): boolean {
  const mine = yours(row);
  return (
    !row.verdict &&
    Boolean(row.standing?.way) &&
    mine.length > 0 &&
    mine.every(([, kind]) => kind === "words")
  );
}

/** What each of the four asks of you, as a message key. */
export const YOURS_WORDS: Record<OwnerWord, string> = {
  look: "tests-yours-look",
  sound: "tests-yours-sound",
  words: "tests-yours-words",
  feel: "tests-yours-feel",
};

/** The faults that took a row back, newest first; none for a row that was not. */
export function faultsOf(row: TestRow): Fault[] {
  return row.standing?.taken_back ? [...row.standing.faults].reverse() : [];
}

/**
 * Where a row belongs: judged when you have given a verdict the test list doesn't hold yet; done when the test list already says
 * passed, failed or closed, or holds your verdict; back when a fault or you took it back; accepted when nothing of it is left for you; yours
 * to look at when it ran and something about it only you can judge; seen when it ran and nobody has judged it; to look into when
 * notes came but none stands as evidence; waiting otherwise.
 */
export function shelfOf(row: TestRow): Shelf {
  if (row.verdict) return row.pending ? "judged" : "done";
  if (["passed", "failed", "closed"].includes(row.status)) return "done";
  const standing = row.standing;
  if (standing?.taken_back || standing?.by_owner) return "back";
  const mine = yours(row).length > 0;
  if (standing?.way && !mine) return "accepted";
  const ran = row.seen.length > 0 || row.status === "seen";
  if (ran && mine) return "look";
  if (ran) return "seen";
  if (concerns(row).length > 0) return "check";
  return "waiting";
}

/** How soon a look comes up: rows proven but for it, then those to see, hear or feel, then those with only their words to be read. */
function lookOrder(row: TestRow): number {
  if (yours(row).every(([, kind]) => kind === "words")) return 2;
  return row.standing?.way === "proof" ? 0 : 1;
}

/** A shelf's rows in the test list's order; those yours to look at with the ones most worth it first (`lookOrder`). */
export function onShelf(rows: TestRow[], shelf: Shelf): TestRow[] {
  const found = rows.filter((row) => shelfOf(row) === shelf);
  return shelf === "look"
    ? found.sort((a, b) => lookOrder(a) - lookOrder(b))
    : found;
}

/** How many entries a shelf holds across the lists: rows, or notes no row names. */
export function shelfCount(lists: TestList[], shelf: Shelf): number {
  return lists.reduce(
    (sum, list) =>
      sum +
      (shelf === "unrowed"
        ? (list.unrowed ?? []).length
        : onShelf(list.rows, shelf).length),
    0,
  );
}

/**
 * The rows of this week's spot check still to look at, in the order the kit drew them, each still accepted: one with only its wording
 * left too, though it stands under Yours to look at (kit 1.338.0).
 */
export function spotRows(list: TestList): TestRow[] {
  return (list.spot_check?.rows ?? [])
    .map((id) => list.rows.find((row) => row.id === id))
    .filter((row) => row !== undefined)
    .filter((row) => shelfOf(row) === "accepted" || onlyWordsLeft(row));
}

/** Rows yours to look at come ten at a sitting (the owner's card ta-looks). */
export const LOOKS_A_SITTING = 10;

/**
 * How many rows ask something of you now: a sitting's looks at most, and this week's spot check. Rows waiting for play never do, and
 * the badge is no heap to work down: it never counts looks past the next ten, nor a row of the spot check twice.
 */
export function askingCount(lists: TestList[]): number {
  let looks = 0;
  let drawn = 0;
  for (const list of lists) {
    const spot = spotRows(list);
    drawn += spot.length;
    looks += onShelf(list.rows, "look").filter(
      (row) => !spot.includes(row),
    ).length;
  }
  return Math.min(LOOKS_A_SITTING, looks) + drawn;
}

/**
 * A row as it stands once you took it back (or said no to it in the spot check), until the lists are read again: the kit then says
 * the same, and takes back the rows accepted on the same note with it.
 */
export function takenBack(row: TestRow): TestRow["standing"] {
  return row.standing
    ? { ...row.standing, way: null, text: null, by_owner: true }
    : row.standing;
}

/** A row's how-often line, by what its notes name: saves, else things, else neither. */
export const OFTEN_WORDS = {
  saves: "tests-often-saves",
  things: "tests-often-things",
  none: "tests-often-none",
} as const;

/** How often a row was seen, for its line: notes, days, and saves or else things, whichever the notes say; null when none counts. */
export function howOften(steady: Steady | null | undefined): {
  notes: number;
  days: number;
  where: "saves" | "things" | "none";
  count: number;
} | null {
  if (!steady) return null;
  if (steady.saves > 0)
    return {
      notes: steady.notes,
      days: steady.days,
      where: "saves",
      count: steady.saves,
    };
  if (steady.things > 0)
    return {
      notes: steady.notes,
      days: steady.days,
      where: "things",
      count: steady.things,
    };
  return { notes: steady.notes, days: steady.days, where: "none", count: 0 };
}

/** A test list's cells hold Markdown; the page shows plain words. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/\\\|/g, "|")
    .replace(/\s+/g, " ")
    .trim();
}

/** The row's "what to do" and "what passes" cells: the third and the last, whatever the table calls them. */
export function steps(row: TestRow): { todo: string; passes: string } {
  const cells = Object.values(row.cells);
  return {
    todo: plainText(cells[2] ?? ""),
    passes: plainText(cells[cells.length - 1] ?? ""),
  };
}

/** The latest sighting of a row, or null. */
export function lastSighting(row: TestRow): Sighting | null {
  return row.seen.reduce<Sighting | null>(
    (latest, s) => (latest === null || s.last > latest.last ? s : latest),
    null,
  );
}
