import {
  addressOf,
  place,
  samePage,
  type Dialog,
  type PageName,
  type Place,
} from "./place";
import * as trails from "./trail";

/**
 * The window's one trail of places (docs/cross-links.md, N1): every page change, game change, choice on a page and dialog over it
 * goes through here, so Back and Forward always know where the owner has been.
 */
export const nav = $state<{ trail: trails.Trail }>({
  trail: { places: [place("home")], at: 0 },
});

/**
 * Where each page was left, by page and game, so a page kept in memory holds still while another is in front (`thisPage`, in
 * lib/shell/thisPage.svelte.ts).
 */
let left = $state.raw<Record<string, Place>>({});
const leftKey = (page: PageName, game: string | null) =>
  `${page} ${game ?? ""}`;

/** How far down each page was scrolled as it was left (0.210.0), for `scrollLeftAt`. */
const scrolls = new Map<string, number>();

/** Which pages are in memory, as `keeping.svelte.ts` tells it: a page's name then leads back to the place it was left at. */
let inMemory: (page: PageName, game: string | null) => boolean = () => false;
export function askWhichAreKept(kept: typeof inMemory) {
  inMemory = kept;
}

/** Every change of the trail: leaving a page, for another or for the same page of another game, notes where it was left. */
function move(next: trails.Trail) {
  const was = here();
  const now = trails.here(next);
  if (was.page !== now.page || was.game !== now.game) {
    if (typeof window !== "undefined")
      scrolls.set(leftKey(was.page, was.game), window.scrollY);
    left = { ...left, [leftKey(was.page, was.game)]: { ...was, dialog: null } };
  }
  nav.trail = next;
}

/**
 * Opens the window at the place the last one was left at (0.248.0), before anything is drawn: with Home behind it, so Back has
 * somewhere to go.
 */
export function openAt(where: Place) {
  const first = place("home", where.game);
  nav.trail = samePage(first, where)
    ? { places: [where], at: 0 }
    : { places: [first, where], at: 1 };
}

/** Where a page was left, or null when it has not been. */
export function leftAt(page: PageName, game: string | null): Place | null {
  return left[leftKey(page, game)] ?? null;
}

/** How far down a page was as it was left; null when it is shown at another place now, since a link chose that. */
export function scrollLeftAt(
  page: PageName,
  game: string | null,
): number | null {
  const was = leftAt(page, game);
  return was && samePage(was, here())
    ? (scrolls.get(leftKey(page, game)) ?? null)
    : null;
}

/** A choice a hidden page made (a late answer): kept where it was left and in its step of the trail; the page in front stays. */
export function amendLeft(
  page: PageName,
  game: string | null,
  focus: Record<string, string>,
) {
  const was = leftAt(page, game) ?? place(page, game);
  const now = { ...was, focus: { ...was.focus, ...focus } };
  left = { ...left, [leftKey(page, game)]: now };
  nav.trail = trails.amendAway(nav.trail, was, now.focus);
}

/** The window's live place. A page, or a part that may sit in one, reads `thisPage().here` instead (AGENTS.md, "The page rules"). */
export function here(): Place {
  return trails.here(nav.trail);
}

/** Goes to a place: a dialog on another page arrives after its page, so Back closes it first. */
export function go(next: Place) {
  move(trails.arrive(nav.trail, next));
}

/** The game shown, once the list of games is read, for the place where you are when it named none. */
export function settleGame(game: string) {
  if (here().game === null) move(trails.amend(nav.trail, { game }));
}

/** Another page, for the game shown now: named alone, a page kept in memory is found where it was left (0.210.0). */
export function goPage(page: PageName, focus: Record<string, string> = {}) {
  const was = here();
  const asLeft =
    page !== was.page &&
    Object.keys(focus).length === 0 &&
    inMemory(page, was.game)
      ? leftAt(page, was.game)
      : null;
  go(asLeft ?? { page, game: was.game, focus, dialog: null });
}

/** Another game, keeping the page. Which plugin's page it is stays too: the page is told of the game (0.135.0). */
export function goGame(game: string) {
  const { page, focus } = here();
  go({ page, game, focus: page === "plugin" ? focus : {}, dialog: null });
}

/**
 * Another tab of the page where you are (0.66.0): a step of the trail, so Back returns to the tab left. Whatever else the page had
 * chosen stays; an older `panel` choice is let go, since the tab now says where you are.
 */
export function goTab(tab: string) {
  const kept = Object.fromEntries(
    Object.entries(here().focus).filter(([key]) => key !== "panel"),
  );
  go({ ...here(), focus: { ...kept, tab }, dialog: null });
}

/** A choice made on the page where you are: it becomes part of the place, without a new step. */
export function setFocus(focus: Record<string, string>) {
  move(trails.amend(nav.trail, { focus: { ...here().focus, ...focus } }));
}

export function openDialog(dialog: Dialog) {
  move(trails.openDialog(nav.trail, dialog));
}

export function closeDialog() {
  move(trails.closeDialog(nav.trail));
}

export function back() {
  move(trails.back(nav.trail));
}

export function forward() {
  move(trails.forward(nav.trail));
}

export function canGoBack(): boolean {
  return nav.trail.at > 0;
}

export function canGoForward(): boolean {
  return nav.trail.at < nav.trail.places.length - 1;
}

/** Puts a place's address on the clipboard; false when the clipboard refused it. */
export async function copyAddress(where: Place = here()): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(addressOf(where));
    return true;
  } catch {
    return false;
  }
}
