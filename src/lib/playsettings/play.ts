import { matchesFilter } from "../shell/filter";
import type { Change, ChangedMod, Saved } from "./types";

/** Pure rules of Settings in play (0.220.0): no window, no host. */

export type Whose = "all" | "ours" | "others";

/** One mod of the list, with every place its settings are saved in. */
export type ModRow = {
  id: string;
  name: string;
  number: string | null;
  /** Its settings' defaults are known, from a repository of the person's own. */
  ours: boolean;
  active: boolean;
  count: number;
  saved: string;
  files: Saved[];
};

/** The installed mods that keep settings, by name. */
export function modRows(files: Saved[]): ModRow[] {
  const rows = new Map<string, ModRow>();
  for (const file of files) {
    if (!file.mod) continue;
    const row = rows.get(file.mod.packageId) ?? {
      id: file.mod.packageId,
      name: file.mod.name,
      number: file.mod.workshopId,
      ours: false,
      active: false,
      count: 0,
      saved: "",
      files: [],
    };
    row.files.push(file);
    row.ours ||= file.known;
    row.active ||= file.state === "active";
    row.count += file.count;
    if (file.saved > row.saved) row.saved = file.saved;
    rows.set(row.id, row);
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** The files of mods no longer on this PC, newest first. */
export function leftBehind(files: Saved[]): Saved[] {
  return files
    .filter((file) => !file.mod)
    .sort(
      (a, b) =>
        b.saved.localeCompare(a.saved) || a.label.localeCompare(b.label),
    );
}

export function shownRows(
  rows: ModRow[],
  chosen: { whose: Whose; lately: Set<string> | null; words: string },
): ModRow[] {
  return rows.filter(
    (row) =>
      (chosen.whose === "all" || row.ours === (chosen.whose === "ours")) &&
      (chosen.lately === null || chosen.lately.has(row.id)) &&
      matchesFilter([row.name, row.id, row.number], chosen.words),
  );
}

const STAMP = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/;

/** A copy's time, written in the PC's own time, as an ISO time; null for "since the last copy". */
export function stampTime(stamp: string | null): string | null {
  const found = STAMP.exec(stamp ?? "");
  if (!found) return null;
  const [, year, month, day, hour, minute, second] = found.map(Number);
  return new Date(year, month - 1, day, hour, minute, second).toISOString();
}

/** "Changed lately" is the last two weeks. */
export const LATELY_DAYS = 14;

/** The mods whose settings changed lately, by package ID. */
export function changedLately(changes: Change[], now: Date): Set<string> {
  const since = now.getTime() - LATELY_DAYS * 86_400_000;
  const found = new Set<string>();
  for (const change of changes) {
    const time = stampTime(change.at);
    if (time && Date.parse(time) < since) continue;
    for (const mod of change.mods) if (mod.mod) found.add(mod.mod.packageId);
  }
  return found;
}

/** The changes that hold these words, in a mod's name or a setting's. */
export function shownChanges(changes: Change[], words: string): Change[] {
  if (!words.trim()) return changes;
  return changes.filter((change) =>
    change.mods.some((mod) =>
      matchesFilter(
        [
          mod.label,
          mod.mod?.packageId,
          mod.mod?.workshopId,
          change.file,
          ...mod.values.flatMap((value) => [value.key, value.label]),
        ],
        words,
      ),
    ),
  );
}

/** How much of a long value shows until asked for whole. */
export const LONG_VALUE = 240;

export function cut(text: string): { text: string; cut: boolean } {
  return text.length > LONG_VALUE
    ? { text: `${text.slice(0, LONG_VALUE)}…`, cut: true }
    : { text, cut: false };
}

/** The names of the mods a put-back touches, for the question. */
export function namesOf(mods: ChangedMod[]): string {
  return [...new Set(mods.map((mod) => mod.label))].join(", ");
}
