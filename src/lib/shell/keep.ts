import type { PageName } from "../navigation/place";

/**
 * Which pages stay in memory after they are left (0.210.0; phobos-rimworld's slice sp-s2.2, SP4 and SP13), worked out from the pages
 * there are, the one in front and how many may stay. Nothing here draws or asks; `keeping.svelte.ts` holds the window's own.
 */
export type KeptPage = {
  /** One page of one game, or one page that is the same for every game. */
  key: string;
  page: PageName;
  /** The game shown when it was last in front. */
  game: string | null;
  /** Goes up each time a page comes to the front: the smallest was left the longest ago. */
  used: number;
  /** Goes up when the page is made afresh, with what it read and what was typed let go. */
  round: number;
  /** It holds unsaved work or a running job, so it stays whatever the count says. */
  holding: boolean;
  /** It shows that a reading failed: opened again, it tries again. */
  failing: boolean;
};

/** The choices, as buttons, and the host's own starting choice (the owner's cards of 22 Dec 2026). */
export const PAGES_CHOICES = [0, 1, 3, 5] as const;

/** The pages that are the same whichever game is shown. */
export const FOR_ANY_GAME: readonly PageName[] = [
  "settings",
  "about",
  "guide",
  "decisions",
  "picks",
  "designs",
  "sessions",
  "story",
  "drivespace",
  "plugin",
];

export function keyOf(page: PageName, game: string | null): string {
  return FOR_ANY_GAME.includes(page) ? page : `${page} ${game ?? ""}`;
}

/** Whether a page may ever stay: an added plugin's may not at first (the owner's card sp-kept-plugin-pages). */
export const mayStay = (page: PageName) => page !== "plugin";

/**
 * The pages to draw: the one in front, and the last `most` left, for the game shown. One that holds something stays beyond the count
 * and through a change of game. Worked out again from its own answer, it changes nothing.
 */
export function arranged(
  pages: KeptPage[],
  page: PageName,
  game: string | null,
  most: number,
): KeptPage[] {
  const key = keyOf(page, game);
  const newest = Math.max(0, ...pages.map((one) => one.used));
  const known = pages.find((one) => one.key === key);
  const front: KeptPage = known
    ? known.game === game && known.used === newest
      ? known
      : { ...known, game, used: newest + 1 }
    : {
        key,
        page,
        game,
        used: newest + 1,
        round: 0,
        holding: false,
        failing: false,
      };
  const left = pages.filter((one) => one.key !== key && mayStay(one.page));
  const staying = new Set(
    left
      .filter((one) => !one.holding && !one.failing && one.game === game)
      .sort((a, b) => b.used - a.used)
      .slice(0, most)
      .map((one) => one.key),
  );
  const kept = pages.flatMap((one) => {
    if (one.key === key) return [front];
    return mayStay(one.page) && (one.holding || staying.has(one.key))
      ? [one]
      : [];
  });
  const next = known ? kept : [...kept, front];
  return next.length === pages.length &&
    next.every((one, at) => one === pages[at])
    ? pages
    : next;
}

/** Less of the PC's memory free than this, and the pages left are let go (the owner's card of 22 Dec 2026, "Under 10% free"). */
export const SHORT_SHARE = 0.1;

export function runsShort(
  sample: { memoryUsed: number; memoryTotal: number } | undefined,
): boolean {
  if (!sample || sample.memoryTotal <= 0) return false;
  return (
    sample.memoryTotal - sample.memoryUsed < sample.memoryTotal * SHORT_SHARE
  );
}
