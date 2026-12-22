import { getContext, setContext, untrack } from "svelte";
import { SvelteSet } from "svelte/reactivity";
import {
  amendLeft,
  goTab as goTabLive,
  here as hereLive,
  leftAt,
  setFocus as setFocusLive,
} from "../navigation/navigation.svelte";
import {
  place,
  samePlace,
  type PageName,
  type Place,
} from "../navigation/place";
import { register, type Handlers } from "../shortcuts/registry";

/**
 * What a page knows of itself (phobos-rimworld's slice sp-s2.1, SP3; the rules are in AGENTS.md, "The page rules"). Pages are to be
 * kept in memory after the person leaves them, so a page can be **hidden** and still alive. Everything in a page, and every part
 * that may sit in one, asks this instead of the window:
 *
 * 1. `here`, `setFocus` and `goTab` are the page's own place, which holds still while the page is hidden.
 * 2. `whileShown`, `offerKeys` and `inFront` put what the page runs to sleep while it is hidden; `onReturn` catches up.
 * 3. `keepWhile` says the page holds unsaved work or a running job, so it is never let go.
 *
 * Call `thisPage()` while the component is being made, as any Svelte context. A part of the window itself (a dialog the App draws,
 * the bar on top) stands in no page: it is always shown and its place is the window's.
 */
export type ThisPage = {
  /** Where the page is: the window's place while it is the page in front, the place it was left at while it is hidden. */
  here: () => Place;
  /** A choice made on this page. From a hidden page (a late answer) it is kept for its return, and the page in front never moves. */
  setFocus: (focus: Record<string, string>) => void;
  /** Another tab of this page: a step of the trail, or, from a hidden page, kept for its return. */
  goTab: (tab: string) => void;
  /** Whether the page is the one in front. A function, so taking it out of `thisPage()` keeps it live. */
  inFront: () => boolean;
  /** Runs when the page is shown, and what it returns when the page is hidden or goes: a clock, a poll, a listener on the window. */
  whileShown: (run: () => void | (() => void)) => void;
  /** Runs each time the page comes back to the front, never the first time it is shown. */
  onReturn: (run: () => void) => void;
  /** The page's keyboard shortcuts, offered while it is shown. A function is asked each time, once the page is drawn. */
  offerKeys: (handlers: Handlers | (() => Handlers)) => void;
  /** Says when this part holds something that would be lost with it: unsaved work, or a job it started and listens to. */
  keepWhile: (holds: () => boolean) => void;
};

const KEY = Symbol("this page");

type Kept = Pick<ThisPage, "here" | "setFocus" | "goTab" | "inFront"> & {
  holds: SvelteSet<() => boolean>;
};

/** Tells every part drawn inside which page it is in. `PageFrame.svelte` alone calls it. */
export function providePage(of: {
  page: () => PageName;
  game: () => string | null;
  shown: () => boolean;
}): { holding: () => boolean } {
  const holds = new SvelteSet<() => boolean>();
  let last: Place | null = null;
  // The same place stays the same object, so coming back to it runs nothing again.
  const at = $derived.by(() => {
    const now = of.shown()
      ? hereLive()
      : (leftAt(of.page(), of.game()) ?? last ?? place(of.page(), of.game()));
    if (!last || !samePlace(last, now)) last = now;
    return last;
  });
  setContext<Kept>(KEY, {
    here: () => at,
    inFront: of.shown,
    setFocus: (focus) => {
      if (of.shown()) setFocusLive(focus);
      else amendLeft(of.page(), of.game(), focus);
    },
    goTab: (tab) => {
      if (of.shown()) goTabLive(tab);
      else amendLeft(of.page(), of.game(), { tab, panel: "" });
    },
    holds,
  });
  return { holding: () => [...holds].some((one) => one()) };
}

const WINDOW: Omit<Kept, "holds"> = {
  here: hereLive,
  setFocus: setFocusLive,
  goTab: goTabLive,
  inFront: () => true,
};

export function thisPage(): ThisPage {
  const page = getContext<Kept | undefined>(KEY);
  const { here, setFocus, goTab, inFront } = page ?? WINDOW;
  const whileShown = (run: () => void | (() => void)) => {
    $effect(() => {
      if (inFront()) return untrack(run) ?? undefined;
    });
  };
  return {
    here,
    setFocus,
    goTab,
    inFront,
    whileShown,
    onReturn: (run) => {
      let seen = false;
      whileShown(() => {
        if (seen) run();
        seen = true;
      });
    },
    offerKeys: (handlers) =>
      whileShown(() =>
        register(typeof handlers === "function" ? handlers() : handlers),
      ),
    keepWhile: (holds) => {
      if (!page) return;
      $effect(() => {
        untrack(() => page.holds.add(holds));
        return () => {
          page.holds.delete(holds);
        };
      });
    },
  };
}
