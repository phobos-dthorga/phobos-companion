import type { Drive, DriveState, Level, Thing } from "./types";

/** The states that need the person, the worse one first. */
const WORSE: DriveState[] = ["nearly", "low", "fine"];
const rank = (state: DriveState) => WORSE.indexOf(state);

/** How full a drive is, as a message key; none while there is room. */
export const STATE_WORDS: Record<DriveState, string | null> = {
  nearly: "drivespace-nearly",
  low: "drivespace-low",
  fine: null,
};

/** The drive the page opens at: the one asked for, else the one that needs room most, else the first. */
export function driveShown(
  drives: readonly Drive[],
  asked: string | undefined,
): Drive | null {
  const named = drives.find((one) => one.id === asked);
  if (named) return named;
  return [...drives].sort((a, b) => rank(a.state) - rank(b.state))[0] ?? null;
}

/** A drive as the person knows it: its letter or folder, and the name they gave it. */
export function nameOf(drive: Drive): string {
  return drive.label && drive.label !== drive.name
    ? `${drive.name} ${drive.label}`
    : drive.name;
}

/** A share as a whole number of hundredths, from 0 to 100. */
export function hundredths(part: number, whole: number): number {
  if (!(whole > 0) || !(part > 0)) return 0;
  return Math.min(100, (100 * part) / whole);
}

/** A share in words: "93%", and "under 1%" rather than "0%" for something that is there. */
export function shareWords(
  part: number,
  whole: number,
  locale: string,
  under: string,
): string {
  const share = hundredths(part, whole);
  if (share > 0 && share < 1) return under;
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(share / 100);
}

/** A thing's folder from the drive's top, as the kit names a level; null for one not on this drive. */
export function within(root: string, path: string): string | null {
  return path.startsWith(root) ? path.slice(root.length) : null;
}

/** The last part of a path, and what stands before it. */
export function split(path: string): { name: string; before: string } {
  const at = Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/"));
  return at < 0
    ? { name: path, before: "" }
    : { name: path.slice(at + 1), before: path.slice(0, at + 1) };
}

/** The level's longest bar: each thing's is as long as its share of this. */
export function largestOf(items: readonly Pick<Thing, "bytes">[]): number {
  return items.reduce((most, one) => Math.max(most, one.bytes), 0);
}

/** Whether a level holds nothing to list by name. */
export const listsNothing = (level: Level): boolean => level.items.length === 0;

// ---------------------------------------------------------------- the note on Home

/** What the person was told of a drive and put off: at which state, and until when (milliseconds). */
export type PutOff = Record<string, { state: DriveState; until: number }>;

export const PUT_OFF_MS = 7 * 24 * 60 * 60 * 1000;

/** The drives to speak of on Home, the fullest state first: getting full or nearly full, and not put off at this state or a worse one. */
export function toMention(
  drives: readonly Drive[],
  putOff: PutOff,
  now: number,
): Drive[] {
  return drives
    .filter((one) => {
      if (one.state === "fine") return false;
      const off = putOff[one.id];
      // Put off while it was getting full, it speaks again once it is nearly full.
      return !off || now >= off.until || rank(one.state) < rank(off.state);
    })
    .sort((a, b) => rank(a.state) - rank(b.state));
}

/** The drives put off for a week, each at the state it is in, with those put off before that still hold. */
export function putOffNow(
  drives: readonly Drive[],
  before: PutOff,
  now: number,
): PutOff {
  const kept = Object.entries(before).filter(([, off]) => off.until > now);
  const new_ = drives.map(
    (one) => [one.id, { state: one.state, until: now + PUT_OFF_MS }] as const,
  );
  return Object.fromEntries([...kept, ...new_]);
}

/** What the window kept, held to its shape: anything else counts as nothing put off. */
export function readPutOff(text: string | null): PutOff {
  try {
    const kept: unknown = JSON.parse(text ?? "{}");
    if (typeof kept !== "object" || kept === null || Array.isArray(kept))
      return {};
    return Object.fromEntries(
      Object.entries(kept as Record<string, unknown>).filter(
        (one): one is [string, PutOff[string]] => {
          const off = one[1] as Partial<PutOff[string]> | null;
          return (
            typeof off?.until === "number" &&
            WORSE.includes(off.state as DriveState)
          );
        },
      ),
    );
  } catch {
    return {};
  }
}
