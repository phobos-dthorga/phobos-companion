import type { PageName } from "../navigation/place";
import { readActivity } from "../activity/desktopClient";
import { letAnswersGo, readPagesKept } from "./desktopClient";
import { every } from "./every";
import { arranged, keyOf, runsShort, type KeptPage } from "./keep";

/**
 * The pages the window holds (0.210.0): the one in front and those kept in memory. The App draws `pagesFor`; the host keeps the
 * person's choice of how many (Settings → Games, Pages kept in memory). Until the host has said, none is kept.
 */
export const keeping = $state<{
  most: number;
  known: boolean;
  /** The PC runs short of memory, so none is kept until it no longer does. */
  short: boolean;
}>({ most: 0, known: false, short: false });

let pages = $state.raw<KeptPage[]>([]);

const most = () => (keeping.short ? 0 : keeping.most);

/** The pages to draw while this one is in front. */
export function pagesFor(page: PageName, game: string | null): KeptPage[] {
  return arranged(pages, page, game, most());
}

/** Holds to what is drawn, so the next page left is known. */
export function settlePages(drawn: KeptPage[]) {
  pages = drawn;
}

/** Whether a page is in memory now, so going to it opens nothing. */
export function isKept(page: PageName, game: string | null): boolean {
  const key = keyOf(page, game);
  return pages.some((one) => one.key === key);
}

/** Whether pages may be kept at all, so a page takes its look at what it reads. */
export const keepsPages = () => most() > 0;

function change(key: string, what: Partial<KeptPage>) {
  pages = pages.map((one) => (one.key === key ? { ...one, ...what } : one));
}
export const pageHolds = (key: string, holding: boolean) =>
  change(key, { holding });
export const pageFails = (key: string, failing: boolean) =>
  change(key, { failing });

/** Makes a page afresh, where it stands: what it reads has changed and it cannot read again by itself. */
export function remake(key: string) {
  const one = pages.find((other) => other.key === key);
  if (one)
    change(key, { round: one.round + 1, holding: false, failing: false });
}

/** Lets every page go but the one in front and those that hold something: the games were read again. */
export function letPagesGo() {
  const front = Math.max(0, ...pages.map((one) => one.used));
  pages = pages.filter((one) => one.used === front || one.holding);
}

/** The person's choice, as the host just kept it. */
export function pagesChosen(count: number) {
  keeping.most = count;
  keeping.known = true;
}

const LOOK_AT_MEMORY_MS = 5000;

/** Reads the choice, and from then on looks whether the PC runs short of memory. Returns the stop. */
export function startKeeping(): () => void {
  void readPagesKept().then((count) => {
    if (count !== null) pagesChosen(count);
  });
  return every(LOOK_AT_MEMORY_MS, async () => {
    const short = runsShort((await readActivity()).at(-1));
    if (short && !keeping.short) void letAnswersGo();
    keeping.short = short;
  });
}
