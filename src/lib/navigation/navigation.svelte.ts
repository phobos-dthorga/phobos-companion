import {
  addressOf,
  place,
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

export function here(): Place {
  return trails.here(nav.trail);
}

/** Goes to a place: a dialog on another page arrives after its page, so Back closes it first. */
export function go(next: Place) {
  nav.trail = trails.arrive(nav.trail, next);
}

/** The game shown, once the list of games is read, for the place where you are when it named none. */
export function settleGame(game: string) {
  if (here().game === null) nav.trail = trails.amend(nav.trail, { game });
}

/** Another page, for the game shown now. */
export function goPage(page: PageName, focus: Record<string, string> = {}) {
  go({ page, game: here().game, focus, dialog: null });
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
  nav.trail = trails.amend(nav.trail, { focus: { ...here().focus, ...focus } });
}

export function openDialog(dialog: Dialog) {
  nav.trail = trails.openDialog(nav.trail, dialog);
}

export function closeDialog() {
  nav.trail = trails.closeDialog(nav.trail);
}

export function back() {
  nav.trail = trails.back(nav.trail);
}

export function forward() {
  nav.trail = trails.forward(nav.trail);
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
