import { matchesFilter } from "../shell/filter";
import type { Failed } from "../shell/types";
import type {
  Excused,
  Family,
  FamilyKind,
  Guard,
  GuardsData,
  GuardsReading,
  Held,
  Member,
  NewCopy,
} from "./types";

/** Each kind of family in words, as message keys (written out, so the catalogue check finds each). */
export const KIND_WORDS: Record<FamilyKind, string> = {
  drift: "codehealth-kind-drift",
  copy: "codehealth-kind-copy",
  shape: "codehealth-kind-shape",
};

/** What the guards answer is: off (no guards file), a file the kit cannot use, or the guards read. */
export type GuardsState =
  | { kind: "off" }
  | { kind: "broken"; error: string }
  | { kind: "read"; data: GuardsData };

export function guardsState(reading: GuardsReading): GuardsState {
  const data = reading.data;
  if (!reading.available || data === null) return { kind: "off" };
  if ("error" in data) return { kind: "broken", error: data.error };
  return { kind: "read", data };
}

/**
 * The families in the order the page lists them: drifted ones first (two places already answer one question differently), then
 * by the lines one shared version would save, then by their shape key so the order never jumps between readings.
 */
export function ranked(families: Family[]): Family[] {
  return [...families].sort(
    (a, b) =>
      Number(b.kind === "drift") - Number(a.kind === "drift") ||
      b.saving - a.saving ||
      a.shape.localeCompare(b.shape),
  );
}

/** The folder a file is grouped under on the page: its first two folders ("src/PhobosRadio"), its one folder, or "" at the top. */
export function folderOf(path: string): string {
  const folders = path.split("/").slice(0, -1);
  return folders.slice(0, 2).join("/");
}

/** Every folder a family has a member in, with how many families each holds: the most first, then by name. */
export function foldersOf(
  families: Family[],
): { folder: string; families: number }[] {
  const counts = new Map<string, number>();
  for (const family of families)
    for (const folder of new Set(family.members.map((m) => folderOf(m.path))))
      counts.set(folder, (counts.get(folder) ?? 0) + 1);
  return [...counts]
    .map(([folder, count]) => ({ folder, families: count }))
    .sort(
      (a, b) => b.families - a.families || a.folder.localeCompare(b.folder),
    );
}

/** What the person chose to see: drifted families only, one folder ("" for every folder), and words typed in the filter. */
export type Choice = { driftedOnly: boolean; folder: string; filter: string };

/** The families the choice keeps, in the order given. */
export function chosen(families: Family[], choice: Choice): Family[] {
  return families.filter(
    (family) =>
      (!choice.driftedOnly || family.kind === "drift") &&
      (!choice.folder ||
        family.members.some((m) => folderOf(m.path) === choice.folder)) &&
      matchesFilter(
        [
          family.shape,
          ...family.members.flatMap((m) => [m.path, m.in]),
          family.why,
        ],
        choice.filter,
      ),
  );
}

/** The last part of a path: the file's own name. */
export function fileName(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** Who a family is, said briefly: its members' classes and methods, each once, or the files' names where a member is in none. */
export function namesOf(family: Family): string {
  return [...new Set(family.members.map((m) => m.in || fileName(m.path)))].join(
    ", ",
  );
}

/** Where a member is, as a person reads it and an editor's Go to line takes it: the file, then its first and last lines. */
export function placeOf(member: Member): string {
  return `${member.path}:${member.start}–${member.end}`;
}

/** A share of lines alike, 0 to 1, as a whole percentage. */
export function percent(share: number): number {
  return Math.round(Math.max(0, Math.min(1, share)) * 100);
}

/** Each guard with the findings of one kind that are its, in the guards' order; a guard with none is left out. */
function byGuard<T extends { guard: string }>(
  guards: Guard[],
  findings: T[],
): { guard: Guard; findings: T[] }[] {
  const order = new Map(guards.map((guard, index) => [guard.id, index]));
  const groups = new Map<string, T[]>();
  for (const finding of findings)
    groups.set(finding.guard, [...(groups.get(finding.guard) ?? []), finding]);
  return [...groups]
    .sort(([a], [b]) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9))
    .map(([id, found]) => ({
      guard: guards.find((g) => g.id === id) ?? unknownGuard(id, found),
      findings: found,
    }));
}

/** A guard the findings name that the list lacks (never expected): named by its id, with what the findings say of it. */
function unknownGuard(id: string, found: { guard: string }[]): Guard {
  const first = found[0] as Partial<NewCopy>;
  return {
    id,
    rule: first.rule ?? "",
    use: first.use ?? "",
    pattern: "",
    files: [],
    strings: false,
    except: [],
    new: 0,
    excused: 0,
  };
}

export function newByGuard(data: GuardsData) {
  return byGuard<NewCopy>(data.guards, data.new);
}

export function excusedByGuard(data: GuardsData) {
  return byGuard<Excused>(data.guards, data.excused);
}

/** The index a step of J or K lands on among `count` items, from the one at `at` (-1 when none has the keyboard yet). */
export function stepped(at: number, count: number, by: 1 | -1): number {
  if (count === 0) return -1;
  if (at < 0) return by === 1 ? 0 : count - 1;
  return Math.min(count - 1, Math.max(0, at + by));
}

/**
 * A reading once the fresh answer is in: the fresh one when it came; when it failed, the last answer stays on screen with why
 * reading again failed, and a failure shows only when there was nothing to keep showing.
 */
export function settled<T>(
  held: Held<T>,
  fresh: { state: "ready"; data: T } | Failed,
): Held<T> {
  if (fresh.state === "ready")
    return { state: "ready", data: fresh.data, keptAt: null, again: null };
  if (held.state === "ready")
    return { ...held, keptAt: null, again: fresh.failure };
  return fresh;
}
