import type { PageName } from "../navigation/place";

/** How long a scan stands before coming back to the window asks again (0.67.0; agent's choice, owner to change). */
export const SCAN_STALE_MS = 5 * 60 * 1000;

/**
 * What each scan found for a page, by part: Mods adds its settings to look at, its things to do and the updates that touch
 * ours. Null is a part that could not be read, or has nothing to say.
 */
export type Parts = Partial<Record<PageName, Record<string, number | null>>>;

/** One more part's answer, without changing the parts given. */
export function withPart(
  parts: Parts,
  page: PageName,
  part: string,
  count: number | null,
): Parts {
  return { ...parts, [page]: { ...(parts[page] ?? {}), [part]: count } };
}

/**
 * Each page's number: its parts added up. Only numbers above nought are kept (0.66.0), so a page with nothing waiting, or whose
 * parts could not be read, shows no mark: a number never stands for "unknown".
 */
export function counted(parts: Parts): Partial<Record<PageName, number>> {
  const found: Partial<Record<PageName, number>> = {};
  for (const [page, answers] of Object.entries(parts)) {
    const sum = Object.values(answers ?? {}).reduce<number>(
      (total, count) => total + (count ?? 0),
      0,
    );
    if (sum > 0) found[page as PageName] = sum;
  }
  return found;
}

/** The numbers with more added to one page's: what the window itself holds, beside what a scan found (0.233.0). */
export function plus(
  counts: Partial<Record<PageName, number>>,
  page: PageName,
  more: number,
): Partial<Record<PageName, number>> {
  return more > 0 ? { ...counts, [page]: (counts[page] ?? 0) + more } : counts;
}

/**
 * Starts `work` for `key` unless it is still running for that key (0.157.0), so asking again while it reads joins it rather than
 * reading everything twice. True when it started; the key is let go once the work ends, however it ends.
 */
export function onceAtATime(
  running: Set<string>,
  key: string,
  work: () => Promise<unknown>,
): boolean {
  if (running.has(key)) return false;
  running.add(key);
  void work()
    .catch(() => {})
    .finally(() => running.delete(key));
  return true;
}

/** Whether a scan made then is old enough to make again now; `times` as old while a game runs (0.253.0). */
export function scanIsStale(at: number, now: number, times = 1): boolean {
  return now - at >= SCAN_STALE_MS * times;
}
