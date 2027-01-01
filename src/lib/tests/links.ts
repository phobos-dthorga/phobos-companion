import type { TestList, TestRow } from "./types";

/** Where the code notes a key (kit 1.36.0 `test-pass code`): the string's place, the thing holding it, the rows it stands for. */
export type CodePlace = {
  key: string;
  /** The key is a prefix the code finishes at run time. */
  prefix: boolean;
  file: string;
  line: number;
  thing: { id: string; name: string; kind: string } | null;
  rows: string[];
};

export type CodePlaces = {
  doc: string;
  places: CodePlace[];
  unplaced: string[];
};

/** The things that note a row's keys, each once, in the order the code holds them. */
export function codeOfRow(
  places: CodePlace[],
  row: string,
): { thing: NonNullable<CodePlace["thing"]>; file: string; line: number }[] {
  const seen = new Set<string>();
  const found = [];
  for (const place of places) {
    if (!place.thing || !place.rows.includes(row)) continue;
    if (seen.has(place.thing.id)) continue;
    seen.add(place.thing.id);
    found.push({ thing: place.thing, file: place.file, line: place.line });
  }
  return found;
}

/**
 * The rows watching a thing: those whose keys it notes itself, or one of its members does (a type watches what its methods note).
 * Each row once, in the list's order.
 */
export function rowsWatching(places: CodePlace[], id: string): string[] {
  const rows = new Set<string>();
  for (const place of places) {
    const holder = place.thing?.id;
    if (holder && (holder === id || holder.startsWith(`${id}.`)))
      for (const row of place.rows) rows.add(row);
  }
  return [...rows];
}

/**
 * The rows still waiting on a version of a product: those whose newest version of that product is this one, and which still ask for a
 * word. Which those are is the kit's answer (`test-pass report`, 1.394.0), so a page and a statement never count them differently.
 */
export function waitingOn(
  lists: TestList[],
  product: string,
  version: string,
): { repository: string; row: TestRow }[] {
  return lists.flatMap((list) => {
    const ids = new Set(list.waiting?.[product]?.[version] ?? []);
    return ids.size === 0
      ? []
      : list.rows
          .filter((row) => ids.has(row.id))
          .map((row) => ({ repository: list.repository, row }));
  });
}

/** A row by its id in one repository's list. */
export function rowOf(
  lists: TestList[],
  repository: string,
  id: string,
): TestRow | null {
  return (
    lists
      .find((list) => list.repository === repository)
      ?.rows.find((row) => row.id === id) ?? null
  );
}
