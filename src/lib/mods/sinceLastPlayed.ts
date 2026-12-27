import type { PatchTarget } from "../connections/patches";
import type { GameFiles } from "../gamefiles/types";
import type { KeptFile } from "../othercode/types";

/**
 * Since you last played (0.28.0), on the Mods page's Before you play: what updated since the session before, which of those are
 * mods ours tie into, which changed a method ours patch, and which have new builds the tools have not kept yet to compare.
 */

/** The game's own file, whose updates come with the game's. */
export const GAME_FILE = "Assembly-CSharp.dll";

export type SinceSummary = {
  /** The moment compared with, as an ISO time. */
  since: string;
  /** While the game runs: compared with the launch before this one. */
  sincePrevious: boolean;
  /** While the game runs and no earlier launch has been seen yet: this launch is all there is to compare with. */
  thisLaunchOnly: boolean;
  gameUpdated: boolean;
  /** The updated Workshop items, by title (or id), newest first. */
  updated: string[];
  /**
   * How far back it reaches (0.42.1): the last launch; the last check, when that is earlier; or, with no check yet, a week before
   * now, when that is earlier. An update stays listed until Check what they mean for ours has looked at it.
   */
  reach: Reach;
};

export type Reach = "launch" | "check" | "week";

export function summarise(files: GameFiles, running: boolean): SinceSummary {
  const changed = files.changed;
  return {
    since: changed.since,
    sincePrevious: changed.sincePrevious === true,
    thisLaunchOnly: running && changed.sincePrevious !== true,
    gameUpdated: changed.gameUpdated,
    updated: changed.workshop.map((item) => item.title ?? item.id),
    reach: "launch",
  };
}

/** With no check made yet, how far back the comparison reaches (agent default, 0.42.1). */
export const FIRST_REACH_DAYS = 7;
const DAY_MS = 86_400_000;

/** A moment the kit's `--since` reads on every Python it supports: whole seconds, and "+00:00" rather than "Z". */
export function kitMoment(ms: number): string {
  return new Date(Math.floor(ms / 1000) * 1000)
    .toISOString()
    .replace(".000Z", "+00:00");
}

/**
 * The moment to compare with (0.42.1; the owner, 21 Nov 2026: an update seen in the morning was gone by the afternoon, once the
 * game had been launched again): the earlier of the launch the game's files name and the last check. With no check yet, a week
 * before now stands in for it. The launch wins when it is the earlier, as before.
 */
export function compareFrom(
  launch: string,
  checked: string | null,
  now: Date,
): { since: string; reach: Reach } {
  const checkedMs = checked ? Date.parse(checked) : NaN;
  const known = Number.isFinite(checkedMs);
  const floor = known ? checkedMs : now.getTime() - FIRST_REACH_DAYS * DAY_MS;
  const launchMs = Date.parse(launch);
  if (Number.isFinite(launchMs) && launchMs <= floor) {
    return { since: launch, reach: "launch" };
  }
  return { since: kitMoment(floor), reach: known ? "check" : "week" };
}

function same(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** The archive's "2026-11-19 09:08 UTC" as milliseconds; null when it cannot be read. */
export function keptTime(text: string | null | undefined): number | null {
  const found = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) UTC$/.exec(text ?? "");
  return found ? Date.parse(`${found[1]}T${found[2]}:00Z`) : null;
}

/** The updated mods the tools keep builds of: the mods ours tie into, by the archive's names; the game too when it updated. */
export function tiedUpdates(
  kept: KeptFile[],
  summary: SinceSummary,
): KeptFile[] {
  return kept.filter(
    (file) =>
      summary.updated.some((title) => same(title, file.owner_name)) ||
      (summary.gameUpdated && file.file === GAME_FILE),
  );
}

/** Of the tied updates, those whose newest kept build is older than the moment compared with: not kept yet, so not compared. */
export function notKeptYet(tied: KeptFile[], since: string): KeptFile[] {
  const line = Date.parse(since);
  return tied.filter((file) => {
    const kept = keptTime(file.newest_seen);
    return kept === null || kept < line;
  });
}

export type PatchedChange = { mod: string; file: string; methods: string[] };

/** The changes to methods ours patch made by a build kept since the moment compared with, by file, from a tied update. */
export function patchedSince(
  targets: PatchTarget[],
  summary: SinceSummary,
): PatchedChange[] {
  const line = Date.parse(summary.since);
  const found = new Map<string, PatchedChange>();
  for (const target of targets) {
    for (const change of target.changed) {
      const kept = change.newestKept ? Date.parse(change.newestKept) : NaN;
      const fromUpdate =
        summary.updated.some((title) => same(title, change.mod)) ||
        (summary.gameUpdated && change.file === GAME_FILE);
      if (!(kept >= line) || !fromUpdate) continue;
      const entry = found.get(change.file) ?? {
        mod: change.mod,
        file: change.file,
        methods: [],
      };
      if (!entry.methods.includes(target.name)) entry.methods.push(target.name);
      found.set(change.file, entry);
    }
  }
  return [...found.values()];
}

/**
 * The check after an update (0.35.0; phobos-modkit 1.61.1's `rimworld-update-check`, the owner's choice of 20 Nov 2026: all four
 * parts), run on the owner's press because it may decompile new builds: whether our patches' targets still exist, whether an update
 * touched a temporary patch's fault, how big each update was, and whether our XML patches still find their Defs.
 */
export type NamesPart = {
  found: number;
  failing: { where: string; target: string; status: string; detail: string }[];
  notChecked: number;
  atRunTime: number;
};
/** The answers for a row the check looked at and has nothing against, or that asks to be read (`touched` below). */
const CHECKED_STATUSES = [
  "changed",
  "removed",
  "reviewed",
  "unchanged",
  "no-update",
  "one-build",
] as const;
export type TemporaryRow = {
  row: number | string;
  patch: string;
  mod: string;
  file: string;
  /** not-found (0.222.1; kit 1.337.0): the archive has no such file from the mod the row names, so nothing was compared. */
  status: (typeof CHECKED_STATUSES)[number] | "not-found";
  detail: string;
  /** The start of the newest build's SHA-256, for I've read it to name (phobos-modkit 1.136.0). */
  build?: string;
  /** Whose note made the row reviewed: the repository's own, or the owner's mark (phobos-modkit 1.137.0). */
  reviewedBy?: "repository" | "owner";
};
/** The kit that ran the check, and the one the repository pins (phobos-modkit 1.137.0). */
export type CheckKit = {
  runs: string;
  repositoryPins: string | null;
  older: boolean;
};
export type UpdateRow = {
  mod: string;
  file: string;
  added: number;
  removed: number;
  signatures: number;
  bodies: number;
  newTypes: string[];
  newTypeCount: number;
};
export type XmlRow = {
  mod: string;
  file: string;
  def: string;
  /** loads-late (0.194.1; kit 1.276.0): only a patch that loads after this one adds the node, so this one finds nothing. */
  status:
    "missing" | "node-missing" | "loads-late" | "patched" | "made" | "found";
  detail: string;
};
export type UpdateCheck = {
  since: string;
  names?: NamesPart;
  temporary?: TemporaryRow[];
  updates?: UpdateRow[];
  xml?: {
    checked: number;
    rows: XmlRow[];
    patchedDefs?: string;
    patchedDefsStale?: boolean;
    patchedDefsHow?: string;
  };
  kit?: CheckKit;
  steam?: SteamPart;
};

/** The game's Steam library, as an upload through the Steam client would meet it (0.194.0; phobos-modkit 1.275.0, after RimWorld's
 *  update of 17 Dec 2026 stopped Publish). `newer` maps an interface to the version the library offers above what uploads were
 *  checked with. */
export type SteamPart = {
  status: "ok" | "newer" | "none" | "missing" | "absent";
  detail: string;
  changed?: string;
  changedInWindow?: boolean;
  newer?: Record<string, number>;
  missing?: string[];
};

/** The words for each state of the game's Steam library, each key named whole so the locale check finds it. */
export const STEAM_WORDS: Record<SteamPart["status"], string> = {
  ok: "check-steam-ok",
  newer: "check-steam-newer",
  none: "check-steam-none",
  missing: "check-steam-missing",
  absent: "check-steam-absent",
};

/** The file of every definition as patched, when the check read one: when it was written, whether that was before the moment
 *  compared with, and the repository's own words for writing it again (phobos-modkit 1.137.0). */
export type PatchedDefsFile = {
  written: string | null;
  stale: boolean;
  how: string | null;
};

/** One problem the XML check found, however many of our patch operations in one file meet it (0.100.1): `key` is unique. */
export type XmlProblem = XmlRow & { key: string; count: number };

export type CheckSummary = {
  names: { found: number; failing: NamesPart["failing"] } | null;
  temporary: {
    touched: TemporaryRow[];
    /** Rows never compared, whose mod or file the repository has to correct (0.222.1). */
    notFound: TemporaryRow[];
    /** Rows with an answer this version does not know, from a newer kit: shown, never counted as fine (0.222.1). */
    unknown: TemporaryRow[];
    /** How many were checked: neither of the two above. */
    total: number;
    reviewed: number;
  } | null;
  updates: { shown: UpdateRow[]; more: number } | null;
  xml: {
    checked: number;
    problems: XmlProblem[];
    patched: number;
    file: PatchedDefsFile;
  } | null;
  /** Only when the kit that ran the check is older than the one the repository pins. */
  olderKit: { runs: string; pins: string } | null;
  /** The game's Steam library, from a kit that reads it (1.275.0 on); null from an older kit. */
  steam: {
    status: SteamPart["status"];
    newer: string;
    missing: string;
    changed: string | null;
  } | null;
};

/** The XML answers that are a fault: the kit's own list, loads-late included since 0.194.1 (kit 1.276.0), so a patch that runs
 *  before the one adding its node is never shown as found. */
export const XML_PROBLEMS: XmlRow["status"][] = [
  "missing",
  "node-missing",
  "loads-late",
];

/** The XML rows that find nothing, identical ones as one row with a count. The check gives a row per patch operation, so a file
 *  with three operations naming one missing Def gave three identical rows; listed by file and Def, they froze the page (the
 *  owner's screen note of 26 Nov 2026, 0.100.1). */
export function xmlProblems(rows: XmlRow[]): XmlProblem[] {
  const found = new Map<string, XmlProblem>();
  for (const row of rows) {
    if (!XML_PROBLEMS.includes(row.status)) continue;
    const key = JSON.stringify([
      row.mod,
      row.file,
      row.def,
      row.status,
      row.detail,
    ]);
    const seen = found.get(key);
    if (seen) seen.count += 1;
    else found.set(key, { ...row, key, count: 1 });
  }
  return [...found.values()];
}

/** How much an update changed: every declaration added, removed or changed. */
export function updateSize(row: UpdateRow): number {
  return row.added + row.removed + row.signatures + row.bodies;
}

/** What the window shows of a check: the touched temporary patches, the updates that changed code (largest first, `shown` of
 *  them), and our XML patches that find nothing even once every patch has run. */
export function summariseCheck(data: UpdateCheck, shown = 5): CheckSummary {
  const temporary = data.temporary ?? [];
  const known: readonly string[] = CHECKED_STATUSES;
  const wasChecked = temporary.filter((row) => known.includes(row.status));
  const changed = (data.updates ?? []).filter((row) => updateSize(row) > 0);
  const rows = data.xml?.rows ?? [];
  return {
    names: data.names
      ? { found: data.names.found, failing: data.names.failing }
      : null,
    temporary: data.temporary
      ? {
          touched: data.temporary.filter(
            (row) => row.status === "changed" || row.status === "removed",
          ),
          notFound: temporary.filter((row) => row.status === "not-found"),
          unknown: temporary.filter(
            (row) => row.status !== "not-found" && !known.includes(row.status),
          ),
          total: wasChecked.length,
          reviewed: data.temporary.filter((row) => row.status === "reviewed")
            .length,
        }
      : null,
    updates: data.updates
      ? {
          shown: changed.slice(0, shown),
          more: Math.max(0, changed.length - shown),
        }
      : null,
    xml: data.xml
      ? {
          checked: data.xml.checked,
          problems: xmlProblems(rows),
          patched: rows.filter((row) => row.status === "patched").length,
          file: {
            written: data.xml.patchedDefs ?? null,
            stale: data.xml.patchedDefsStale === true,
            how: data.xml.patchedDefsHow ?? null,
          },
        }
      : null,
    olderKit:
      data.kit?.older && data.kit.repositoryPins
        ? { runs: data.kit.runs, pins: data.kit.repositoryPins }
        : null,
    steam: data.steam
      ? {
          status: data.steam.status,
          newer: Object.entries(data.steam.newer ?? {})
            .map(([family, n]) => `${family} v${String(n).padStart(3, "0")}`)
            .join(", "),
          missing: (data.steam.missing ?? []).join(", "),
          changed: data.steam.changedInWindow
            ? (data.steam.changed ?? null)
            : null,
        }
      : null,
  };
}

/** A temporary patch's row as one key: the same row at another build is another question (0.104.0). */
export function rowKey(row: Pick<TemporaryRow, "row" | "build">): string {
  return `${String(row.row)}@${row.build ?? ""}`;
}

/** Whether the patched-Defs file needs a line: missing or old, and the repository says how to write it again (0.104.0). */
export function patchedDefsNote(
  file: PatchedDefsFile,
): "stale" | "missing" | null {
  if (!file.how) return null;
  if (file.written === null) return "missing";
  return file.stale ? "stale" : null;
}

/** An update's new types as words: the first few, and how many more. */
export function newTypes(row: UpdateRow): string {
  const more = row.newTypeCount - row.newTypes.length;
  return row.newTypes.join(", ") + (more > 0 ? ` +${more}` : "");
}
