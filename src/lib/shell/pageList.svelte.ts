import type { PageName } from "../navigation/place";
import { SIDES, sideOf, type SideId } from "./pageGroups";

/**
 * Which side of the page list is shown, and whether it shows one side or every page (0.253.0). Opening a page by a key or a link turns to
 * its side; pressing a side only turns the list, and the page stays. Kept in the window's own storage, as the text size is; storage
 * refused means it is as at first the next time.
 */
export type ListShows = "side" | "all";

export const LIST_SHOWS: ListShows[] = ["side", "all"];

export const LIST_SHOWS_WORDS: Record<ListShows, string> = {
  side: "page-list-shows-side",
  all: "page-list-shows-all",
};

const SIDE = "companion.page-list.side";
const SHOWS = "companion.page-list.shows";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage full or refused: the choice lasts until the window closes.
  }
}

const list = $state<{ side: string | null; shows: ListShows }>({
  side: read(SIDE),
  shows: LIST_SHOWS.find((one) => one === read(SHOWS)) ?? "side",
});

/** The side last turned to, or null before any; `sideShown` says which is drawn. */
export function sideAsked(): string | null {
  return list.side;
}

export function turnTo(side: SideId): void {
  list.side = side;
  write(SIDE, side);
}

/** The page's own side, where it has one: Home, Search and the foot leave the list as it is. */
export function turnToPage(page: PageName): void {
  const side = sideOf(page);
  if (side && side !== list.side) turnTo(side);
}

/** The side after this one, round and round, among those that have pages. */
export function sideAfter(
  now: SideId | null,
  shown: readonly SideId[],
): SideId | null {
  const order = SIDES.map((side) => side.id).filter((id) => shown.includes(id));
  if (order.length === 0) return null;
  return order[(order.indexOf(now as SideId) + 1) % order.length];
}

export function listShows(): ListShows {
  return list.shows;
}

export function chooseListShows(shows: ListShows): void {
  list.shows = shows;
  write(SHOWS, shows);
}
