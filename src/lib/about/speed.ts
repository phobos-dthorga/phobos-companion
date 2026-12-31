/** One page's openings in one version, as the host keeps them (0.208.0, `core/src/page_times.rs`): middle figures and counts. */
export type SpeedRow = {
  page: string;
  /** Openings that got ready, and those left before. */
  openings: number;
  left: number;
  /** Every opening's wait added up. */
  inAllMs: number;
  readyMs: number;
  slowestMs: number;
  /** When there was something to read, among the openings that showed a kept answer (0.214.0); null where none did. */
  readableMs: number | null;
  /** How many openings that speaks for, those left early included. */
  readableOpenings: number;
  runs: number;
  waitedMs: number;
  kitMs: number;
  answerBytes: number;
  drawMs: number;
  memoryBytes: number | null;
  /** The program's start alone (0.246.0): until its window's scripts began, and from there to its first page. */
  windowMs: number | null;
  scriptsMs: number | null;
  recordingMs: number;
};

export type SpeedVersion = { version: string; last: string; pages: SpeedRow[] };

export type SpeedReport = {
  measuring: boolean;
  version: string;
  folder: string;
  /** The version last used last. */
  versions: SpeedVersion[];
  problem: string | null;
};

/** The page of a row for readings on the person's press (0.217.0), which the host names "again" and the page; else null. */
export function pressedPage(page: string): string | null {
  return page.startsWith("again ") ? page.slice("again ".length) : null;
}

/** The choice that takes every version together. */
export const EVERY = "every";
/** Fewer openings than this say nothing about a change. */
export const ENOUGH = 3;

export type Order = "in-all" | "one";

/** One figure over several versions: each version's own, counted by its openings, or by those the figure speaks for. */
function together(
  rows: SpeedRow[],
  of: (row: SpeedRow) => number | null,
  weight = (row: SpeedRow) => row.openings,
): number | null {
  const known = rows.filter((row) => weight(row) > 0 && of(row) !== null);
  const openings = known.reduce((sum, row) => sum + weight(row), 0);
  if (openings === 0) return null;
  return (
    known.reduce((sum, row) => sum + (of(row) ?? 0) * weight(row), 0) / openings
  );
}

function joined(rows: SpeedRow[]): SpeedRow {
  if (rows.length === 1) return rows[0];
  const sum = (of: (row: SpeedRow) => number) =>
    rows.reduce((all, row) => all + of(row), 0);
  const middle = (of: (row: SpeedRow) => number) => together(rows, of) ?? 0;
  return {
    page: rows[0].page,
    openings: sum((row) => row.openings),
    left: sum((row) => row.left),
    inAllMs: sum((row) => row.inAllMs),
    readyMs: middle((row) => row.readyMs),
    slowestMs: Math.max(...rows.map((row) => row.slowestMs)),
    readableMs: together(
      rows,
      (row) => row.readableMs,
      (row) => row.readableOpenings,
    ),
    readableOpenings: sum((row) => row.readableOpenings),
    runs: middle((row) => row.runs),
    waitedMs: middle((row) => row.waitedMs),
    kitMs: middle((row) => row.kitMs),
    answerBytes: middle((row) => row.answerBytes),
    drawMs: middle((row) => row.drawMs),
    memoryBytes: together(rows, (row) => row.memoryBytes),
    windowMs: together(rows, (row) => row.windowMs),
    scriptsMs: together(rows, (row) => row.scriptsMs),
    recordingMs: middle((row) => row.recordingMs),
  };
}

/** The pages of one version, or of every version together, the one that cost the most first. */
export function ranked(
  versions: SpeedVersion[],
  chosen: string,
  order: Order,
): SpeedRow[] {
  const pages = new Map<string, SpeedRow[]>();
  for (const one of versions)
    if (chosen === EVERY || one.version === chosen)
      for (const row of one.pages)
        pages.set(row.page, [...(pages.get(row.page) ?? []), row]);
  const cost = (row: SpeedRow) =>
    order === "in-all" ? row.inAllMs : row.readyMs;
  return [...pages.values()].map(joined).sort((a, b) => cost(b) - cost(a));
}

export type Change =
  | { kind: "none" }
  | { kind: "few" }
  | { kind: "same" }
  | { kind: "faster" | "slower"; ms: number };

/** How one opening changed against another version: said only when both have enough openings, and only when a person could tell. */
export function changed(row: SpeedRow, before: SpeedRow | undefined): Change {
  if (!before) return { kind: "none" };
  if (row.openings < ENOUGH || before.openings < ENOUGH) return { kind: "few" };
  const ms = row.readyMs - before.readyMs;
  if (Math.abs(ms) < Math.max(50, before.readyMs / 10)) return { kind: "same" };
  return { kind: ms < 0 ? "faster" : "slower", ms: Math.abs(ms) };
}

/** What a page holds above the lightest page; null where memory was not read. */
export function aboveLightest(row: SpeedRow, rows: SpeedRow[]): number | null {
  if (row.memoryBytes === null) return null;
  const known = rows.flatMap((one) => one.memoryBytes ?? []);
  return row.memoryBytes - Math.min(...known);
}

/** A page version by version, the version last used first. */
export function history(
  versions: SpeedVersion[],
  page: string,
): { version: string; last: string; row: SpeedRow }[] {
  return versions
    .flatMap(({ version, last, pages }) => {
      const row = pages.find((one) => one.page === page);
      return row ? [{ version, last, row }] : [];
    })
    .reverse();
}

/** What measuring one opening cost at most, among the pages shown. */
export function measuringCost(rows: SpeedRow[]): number {
  return Math.max(0, ...rows.map((row) => row.recordingMs));
}

/** A time as a person reads it: 0.02 ms, 85 ms, 1.4 s, 2 min 5 s. */
export function formatTook(ms: number, locale: string): string {
  const number = (value: number, digits: number) =>
    value.toLocaleString(locale, { maximumFractionDigits: digits });
  if (ms < 1) return `${number(ms, 3)} ms`;
  if (ms < 999.5) return `${number(ms, 0)} ms`;
  if (ms < 59_950) return `${number(ms / 1000, 1)} s`;
  const seconds = Math.round(ms / 1000);
  return `${number(Math.floor(seconds / 60), 0)} min ${seconds % 60} s`;
}

export type MemoryOfAPage = { usual: number; most: number; page: string };

/**
 * What a page adds to the window's memory (0.210.0): the middle page's, and the heaviest's, above the lightest, over every version.
 * An estimate: the window's memory is read whole, so earlier pages are in it. Null until three pages have enough openings.
 */
export function memoryOfAPage(versions: SpeedVersion[]): MemoryOfAPage | null {
  const rows = ranked(versions, EVERY, "in-all").filter(
    (row) =>
      row.page !== "start" &&
      pressedPage(row.page) === null &&
      row.openings >= ENOUGH &&
      row.memoryBytes !== null,
  );
  if (rows.length < 3) return null;
  const above = rows
    .map((row) => ({ page: row.page, bytes: aboveLightest(row, rows) ?? 0 }))
    .sort((a, b) => a.bytes - b.bytes);
  const most = above[above.length - 1];
  return {
    usual: above[Math.floor(above.length / 2)].bytes,
    most: most.bytes,
    page: most.page,
  };
}
