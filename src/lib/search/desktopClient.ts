import {
  ask,
  BROWSER,
  inBrowser,
  progressChannel,
} from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type {
  Asked,
  Matches,
  Mode,
  Opened,
  Overview,
  SearchReading,
  SnapshotAnswer,
  SourceState,
  Switches,
} from "./types";

/**
 * What the Search page asks the host (0.160.0; `docs/search.md`). The host checks every word, the mode, the context, a source, a
 * group, a page and a save before the tool kit is run; only reads. `available` is false where the tool kit has no Search.
 */

type Ready<T> = Asked<{ available: boolean; data: T; commandLine: string }>;

function shaped<T>(reading: SearchReading): {
  state: "ready";
  value: { available: boolean; data: T; commandLine: string };
} {
  return {
    state: "ready",
    value: {
      available: reading.available,
      data: reading.data as T,
      commandLine: reading.command_line,
    },
  };
}

/** Each source: whether it can be read for this game, and how old its index is. */
export async function readSources(
  game: string,
  save: string | null,
): Promise<Ready<{ sources: SourceState[] }>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<{ sources: SourceState[] }>>(
    "search_sources",
    { game, save },
    shaped,
  );
}

/** Brings the indexes up to date (as the page opens, and on Build again), with progress as each source is built. */
export async function buildIndexes(
  game: string,
  save: string | null,
  rebuild: boolean,
  onProgress?: OnProgress,
): Promise<Ready<{ sources: SourceState[] }>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<{ sources: SourceState[] }>>(
    "search_build",
    { game, save, rebuild, onProgress: progressChannel(onProgress) },
    shaped,
  );
}

/** Counts by source and by mod for the words; in Code and Help, the host asks the tool kit nothing and answers null. */
export async function readOverview(
  game: string,
  words: string,
  mode: Mode,
  context: string,
  save: string | null,
): Promise<Ready<Overview | null>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<Overview | null>>(
    "search_overview",
    { game, words, mode, context, save },
    shaped,
  );
}

/** One group's matches, a page at a time. */
export async function readGroup(
  game: string,
  words: string,
  mode: Mode,
  source: string,
  group: string,
  page: number,
  save: string | null,
): Promise<Ready<Matches>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<Matches>>(
    "search_group",
    { game, words, mode, source, group, page, save },
    shaped,
  );
}

/** Every match of the tool kit's sources, one ranked list, a page at a time. */
export async function readAll(
  game: string,
  words: string,
  mode: Mode,
  page: number,
  save: string | null,
): Promise<Ready<Matches>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<Matches>>(
    "search_all",
    { game, words, mode, page, save },
    shaped,
  );
}

/** Each of the person's own sources, whether it is on, and how the switches stand (0.253.0). None of these asks about a game. */
export async function readOwnSources(): Promise<
  Ready<{ sources: SourceState[]; switches: Switches }>
> {
  if (inBrowser()) return BROWSER;
  return ask<
    SearchReading,
    Ready<{ sources: SourceState[]; switches: Switches }>
  >("search_own_sources", {}, shaped);
}

/** Brings the indexes of the person's own records up to date, reading only what changed. */
export async function buildOwn(
  rebuild: boolean,
  onProgress?: OnProgress,
): Promise<Ready<{ sources: SourceState[] }>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<{ sources: SourceState[] }>>(
    "search_own_build",
    { rebuild, onProgress: progressChannel(onProgress) },
    shaped,
  );
}

/** Counts in the person's own records, by source and by repository. */
export async function readOwnOverview(
  words: string,
  mode: Mode,
): Promise<Ready<Overview>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<Overview>>(
    "search_own_overview",
    { words, mode },
    shaped,
  );
}

/** One repository's matches in one of them, a page at a time. */
export async function readOwnGroup(
  words: string,
  mode: Mode,
  source: string,
  group: string,
  page: number,
): Promise<Ready<Matches>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<Matches>>(
    "search_own_group",
    { words, mode, source, group, page },
    shaped,
  );
}

/** Every match in them, one ranked list, a page at a time. */
export async function readOwnAll(
  words: string,
  mode: Mode,
  page: number,
): Promise<Ready<Matches>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<Matches>>(
    "search_own_all",
    { words, mode, page },
    shaped,
  );
}

/** One match with what stands around it, from its index. */
export async function openOwn(
  source: string,
  unit: string,
  spot: number,
  before: number,
  after: number,
): Promise<Ready<Opened>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<Opened>>(
    "search_own_open",
    { source, unit, spot, before, after },
    shaped,
  );
}

/** Keeps one of the person's switches; off deletes that source's index at once. */
export async function switchOwn(
  what: keyof Switches,
  on: boolean,
): Promise<Ready<{ switches: Switches; deleted: boolean }>> {
  if (inBrowser()) return BROWSER;
  return ask<SearchReading, Ready<{ switches: Switches; deleted: boolean }>>(
    "search_own_switch",
    { what, on },
    shaped,
  );
}

/** The snapshot the Explorer holds, searched by kind names and the descriptions already read; never takes one. */
export async function readSnapshot(
  words: string,
  mode: Mode,
): Promise<Asked<SnapshotAnswer>> {
  if (inBrowser()) return BROWSER;
  return ask<
    {
      held: boolean;
      answer: { ok: boolean; data: unknown; error: string | null } | null;
    },
    Asked<SnapshotAnswer>
  >("search_snapshot", { words, mode }, (searched) => ({
    state: "ready",
    value: {
      held: searched.held,
      ok: searched.answer?.ok ?? false,
      data: (searched.answer?.ok
        ? searched.answer.data
        : null) as SnapshotAnswer["data"],
      error: searched.answer?.error ?? null,
    },
  }));
}
