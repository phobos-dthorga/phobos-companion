import { commitRequest } from "../code/presentation";
import { place, type Place } from "../navigation/place";
import type {
  Built,
  Clash,
  DesignsList,
  PlanSliceRef,
  Project,
  ReportBlock,
  Report,
  Slice,
  Wait,
} from "./types";

/** A project with the repository it is in, as the page shows it. */
export interface Placed {
  repository: string;
  project: Project;
}

/** The four steps, in order, as the page draws them (DP10). */
export const STEPS = ["designed", "answered", "built", "seenInPlay"] as const;
export type Step = (typeof STEPS)[number];

/** The day of the newest go in a project, or "" with none. */
function newestGo(project: Project): string {
  return project.slices.reduce((newest, { go }) => {
    const day = go !== null && typeof go === "object" ? go.date : "";
    return day > newest ? day : newest;
  }, "");
}

/**
 * Every project in every repository, the most recently worked on first; one never committed goes first, being newest. Lists last
 * changed on one day go by their newest go (0.234.0): a tidy of the records changes every list at once, and then says nothing.
 */
export function projects(list: DesignsList): Placed[] {
  const all = list.repositories.flatMap((r) =>
    r.projects.map((project) => ({ repository: r.repository, project })),
  );
  const when = (p: Placed) => p.project.lastChanged ?? "9999-99-99";
  return all.sort(
    (a, b) =>
      when(b).localeCompare(when(a)) ||
      newestGo(b.project).localeCompare(newestGo(a.project)) ||
      a.repository.localeCompare(b.repository) ||
      a.project.id.localeCompare(b.project.id),
  );
}

/** A project's slices in their three parts (DP10): firm ones as rows, sketches greyed, dropped and merged behind a switch. */
export function parts(project: Project): {
  firm: Slice[];
  sketches: Slice[];
  gone: Slice[];
} {
  return {
    firm: project.slices.filter((s) => s.state === "firm"),
    sketches: project.slices.filter((s) => s.state === "sketch"),
    gone: project.slices.filter(
      (s) => s.state === "dropped" || s.state === "merged",
    ),
  };
}

/** The totals line's figures: firm slices, built, seen in play, and waiting (not built). */
export function totals(project: Project): {
  slices: number;
  built: number;
  seen: number;
  waiting: number;
} {
  const firm = parts(project).firm;
  const built = firm.filter((s) => s.steps.built).length;
  return {
    slices: firm.length,
    built,
    seen: firm.filter((s) => s.steps.seenInPlay === true).length,
    waiting: firm.length - built,
  };
}

/**
 * Whether a design is finished (0.224.0): it has slices, every firm one is built, and no sketch is left that could still become one.
 * Seen in play is not asked for: the Tests page holds what still waits for a look.
 */
export function isFinished(project: Project): boolean {
  const { firm, sketches } = parts(project);
  return (
    firm.length > 0 && sketches.length === 0 && firm.every((s) => s.steps.built)
  );
}

/** Whether a slice's key, as an address names it, is one of this design's. */
export function holdsSlice(placed: Placed, key: string): boolean {
  return placed.project.slices.some(
    (slice) => sliceKey(placed.repository, slice) === key,
  );
}

/** Whether a step is done; null when it cannot be worked out yet. */
export function stepDone(slice: Slice, step: Step): boolean | null {
  if (step === "designed") return slice.steps.designed;
  return slice.steps[step];
}

/** A test row a slice names: its number, and the other repository whose test list holds it, or null for the list's own. */
export interface TestRow {
  repository: string | null;
  row: string;
}

/**
 * The test rows a slice names, its own then its firm pieces', each once (kit 1.286.0), as seen in play counts them: each opens the
 * Tests page at that row. One may be in another repository's test list (kit 1.310.0); the same number there is another row.
 */
export function testRows(slice: Slice): TestRow[] {
  const named = [
    ...(slice.tests ?? []),
    ...slice.pieces
      .filter((p) => p.state === "firm")
      .flatMap((p) => p.tests ?? []),
  ];
  const rows = new Map<string, TestRow>();
  for (const one of named) {
    const row =
      typeof one === "string" ? { repository: null, row: one } : { ...one };
    const key = testRowKey(row);
    if (!rows.has(key)) rows.set(key, row);
  }
  return [...rows.values()];
}

/** A test row's words, which are its key too: 12, or "a-tool 12" in another repository's list. */
export function testRowKey(row: TestRow): string {
  return row.repository === null ? row.row : `${row.repository} ${row.row}`;
}

/**
 * The entry on the owner's list a repository is under, so a link opens that entry's pages; for the page's own repository, the one
 * chosen now when the list does not say.
 */
export function gameOf(list: DesignsList, repository: string): string | null {
  return list.games?.[repository] ?? null;
}

/** The count beside seen in play's mark, "2/3", while not every named row has passed; null once all have, or with no count. */
export function seenCount(slice: Slice): string | null {
  const seen = slice.seen;
  if (!seen || slice.steps.seenInPlay !== false) return null;
  return `${seen.passed}/${seen.named}`;
}

/**
 * Where a test row leads: the Tests page at that row of its repository's test list. Null for a row in another repository the owner's
 * list does not hold (0.206.0): no page here could show it.
 */
export function testPlace(
  list: DesignsList,
  row: TestRow,
  home: string,
  chosen: string | null,
): Place | null {
  const repository = row.repository ?? home;
  const game =
    gameOf(list, repository) ?? (repository === home ? chosen : null);
  if (game === null && repository !== home) return null;
  return place("tests", game, { repository, row: row.row });
}

/** Every slice that waits on the owner, for Home's "Needs you" rows, in the page's order. */
export function needingYou(
  list: DesignsList,
): { repository: string; project: Project; slice: Slice }[] {
  return projects(list).flatMap(({ repository, project }) =>
    project.slices
      .filter((slice) => slice.needsYou)
      .map((slice) => ({ repository, project, slice })),
  );
}

/** The waits on the owner, each as words a row can say, in order. */
export function ownerWaits(slice: Slice): Wait[] {
  return slice.waitsFor.filter((w) => w.owner);
}

/**
 * Where a wait leads (DP10): a card to the Decisions page at that card, a pick to the Picks page at that pick, another slice to
 * this page at that slice; a go or a list's own words lead nowhere, being words only.
 */
export function waitPlace(
  wait: Wait,
  repository: string,
  game: string | null,
): Place | null {
  if (wait.id === null) return null;
  const key = `${repository}/${wait.id}`;
  if (wait.kind === "card")
    return { page: "decisions", game, focus: { decision: key }, dialog: null };
  if (wait.kind === "pick")
    return { page: "picks", game, focus: { pick: key }, dialog: null };
  if (wait.kind === "slice")
    return { page: "designs", game, focus: { slice: key }, dialog: null };
  return null;
}

/**
 * Where a build leads: a version to the Changes page at that mod's changelog, a commit (kit 1.292.0) to the code viewer on that
 * commit over the Changes page; each in the repository it was built in.
 */
export function builtPlace(
  built: Built,
  repository: string,
  game: string | null,
): Place {
  const where = built.repository ?? repository;
  if ("commit" in built)
    return {
      page: "changes",
      game,
      focus: { repository: where },
      dialog: {
        kind: "code",
        request: commitRequest(where, built.commit, built.commit),
      },
    };
  return {
    page: "changes",
    game,
    focus: { repository: where, product: built.mod },
    dialog: null,
  };
}

/**
 * A list with each thing in it once, in the order given (0.233.2). A design list is written by hand, and the window refuses to draw a
 * list holding the same key twice: one record named twice left the whole page blank (the owner's screen note of 30 Dec 2026).
 */
export function once<T>(items: T[], keyOf: (item: T) => string): T[] {
  const found = new Map<string, T>();
  for (const item of items) {
    const key = keyOf(item);
    if (!found.has(key)) found.set(key, item);
  }
  return [...found.values()];
}

/** A build's key in a list: a commit and a version never share one. */
export function builtKey(built: Built): string {
  return "commit" in built
    ? `commit ${built.commit}`
    : `${built.mod} ${built.version}`;
}

/** A slice's key on the page and in an address. */
export function sliceKey(repository: string, slice: Slice): string {
  return `${repository}/${slice.id}`;
}

/** What the kit writes for a part with nothing in it (phobos-modkit `report.py`, NOTHING). */
const NOTHING = "None.";

function blockLines(block: ReportBlock): string[] {
  switch (block.type) {
    case "text":
      return [(block as { text: string }).text];
    case "bullets":
      return (block as { items: string[] }).items.map((item) => `- ${item}`);
    case "findings": {
      const items = (block as { items: { text: string }[] }).items;
      return items.length ? items.map((item) => `- ${item.text}`) : [NOTHING];
    }
    case "code": {
      const code = block as { language: string; lines: string[] };
      return ["```" + code.language, ...code.lines, "```"];
    }
    case "table": {
      const table = block as { headers: string[]; rows: unknown[][] };
      if (table.rows.length === 0) return [NOTHING];
      const row = (cells: unknown[]) =>
        `| ${cells.map((c) => String(c ?? "").replaceAll("|", "\\|")).join(" | ")} |`;
      return [
        row(table.headers),
        `| ${table.headers.map(() => "---").join(" | ")} |`,
        ...table.rows.map(row),
      ];
    }
    default:
      return [];
  }
}

/**
 * A kit report written out as Markdown, as the kit's own `render_markdown` writes it, so the handoff copied here is the prompt
 * `design-progress handoff ID` prints (0.202.0, HO7: Copy). The handoff uses words and bullets; tables and code are kept plain.
 */
export function reportMarkdown(report: Report): string {
  const out = [`# ${report.title}`, ""];
  if (report.facts.length)
    out.push(report.facts.map((f) => `${f.label}: ${f.value}`).join("; "), "");
  if (report.lines.length) out.push(...report.lines, "");
  for (const block of report.blocks) out.push(...blockLines(block), "");
  for (const section of report.sections) {
    out.push(`${"#".repeat(section.level)} ${section.heading}`, "");
    const blocks: ReportBlock[] = section.blocks.length
      ? section.blocks
      : [{ type: "text", text: NOTHING }];
    for (const block of blocks) out.push(...blockLines(block), "");
  }
  return out.join("\n");
}

/**
 * What a firm slice's row offers (HO8): Hand off when it has a go, Hand off to plan when it has none (HO2), and nothing for a slice
 * already built, which the kit would refuse, with its reason in words.
 */
export function handoffOffer(slice: Slice): "build" | "plan" | "built" {
  if (slice.steps.built) return "built";
  return slice.go !== null && typeof slice.go === "object" ? "build" : "plan";
}

/** A plan entry's slice and project in the list the page read, for its record and rows; null when the list does not hold it. */
export function inList(
  list: DesignsList | null,
  repository: string,
  id: string,
): { project: Project; slice: Slice } | null {
  const found = list?.repositories.find((r) => r.repository === repository);
  for (const project of found?.projects ?? []) {
    const slice = project.slices.find((s) => s.id === id);
    if (slice) return { project, slice };
  }
  return null;
}

/**
 * One slice in words for Ask a session (HO6): its repository and ID, its record and the rows it builds, so a session can read what
 * each design says. A slice the list does not hold is named alone.
 */
export function askWords(list: DesignsList | null, ref: PlanSliceRef): string {
  const found = inList(list, ref.repository, ref.id);
  const where = `${ref.repository} ${ref.id}`;
  if (!found) return where;
  const records = once(found.project.records, String).join(", ");
  const rows = (found.slice.rows ?? []).join(", ");
  const parts = [records && `record ${records}`, rows && `rows ${rows}`].filter(
    Boolean,
  );
  return parts.length ? `${where} (${parts.join("; ")})` : where;
}

/** Every slice a clash names: the one it holds back, and the other one when there is one. */
export function clashSlices(clash: Clash): PlanSliceRef[] {
  return clash.with ? [clash.slice, clash.with] : [clash.slice];
}

/** A clash's key in a slice's list: its kind, its words and the other slice. */
export function clashKey(clash: Clash): string {
  return `${clash.kind} ${clash.with?.repository ?? ""}/${clash.with?.id ?? ""} ${clash.words}`;
}

/** A plan entry's key on the page. */
export function entryKey(entry: PlanSliceRef): string {
  return `${entry.repository}/${entry.id}`;
}
