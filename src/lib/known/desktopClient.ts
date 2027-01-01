import {
  ask,
  BROWSER,
  inBrowser,
  progressChannel,
  readKept,
} from "../shell/desktopClient";
import type { Waiting } from "../shell/types";
import type { Account, Kind, Lines, Thing } from "./types";

export type LinesReading = Waiting | { state: "ready"; lines: Lines };
export type AccountReading = Waiting | { state: "ready"; account: Account };

const linesReady = (lines: Lines): LinesReading => ({ state: "ready", lines });

/**
 * The one line of each of a repository's versions, or of a game's faults or mods. Asked as the panel's, so no page waits for it or
 * counts it in the time it takes to open.
 */
export async function readLines(
  game: string,
  kind: Kind,
  repository: string | null,
  fresh = false,
): Promise<LinesReading> {
  if (inBrowser()) return BROWSER;
  return ask<Lines, LinesReading>(
    "known_lines",
    {
      game,
      kind,
      repository,
      fresh,
      panel: true,
      onProgress: progressChannel(),
    },
    linesReady,
  );
}

/** Those lines as last read (0.253.0); null when none were kept. */
export function keptLines(game: string, kind: Kind, repository: string | null) {
  return readKept<Lines, LinesReading>(
    "known_lines",
    [game, kind, ...(repository ? [repository] : [])],
    linesReady,
  );
}

/** Everything known about one thing, for the panel beside the page. */
export async function readAccount(
  game: string,
  thing: Thing,
): Promise<AccountReading> {
  if (inBrowser()) return BROWSER;
  return ask<Account, AccountReading>(
    "known_about",
    { game, thing, panel: true, onProgress: progressChannel() },
    (account) => ({ state: "ready", account }),
  );
}
