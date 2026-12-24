import { getContext, onDestroy, setContext, untrack } from "svelte";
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
import type { Part } from "./looks";
import { register, type Handlers } from "../shortcuts/registry";

/**
 * What a page knows of itself (phobos-rimworld's slice sp-s2.1, SP3; the rules are in AGENTS.md, "The page rules"). Pages are to be
 * kept in memory after the person leaves them, so a page can be **hidden** and still alive. Everything in a page, and every part
 * that may sit in one, asks this instead of the window:
 *
 * 1. `here`, `setFocus` and `goTab` are the page's own place, which holds still while the page is hidden.
 * 2. `whileShown`, `offerKeys` and `inFront` put what the page runs to sleep while it is hidden; `onReturn` catches up.
 * 3. `keepWhile` says the page holds unsaved work or a running job, so it is never let go.
 * 4. `readsAgain` says what the page reads and how it reads it again, on coming back and on Look again (0.217.0); `locked` that a
 *    button which changes something waits meanwhile (0.210.0).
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
  /**
   * What this part of the page reads, and how it reads that again: when it changed while the page was hidden, and on the person's
   * **Look again** (0.217.0), which `fresh` says. `run` keeps what is on screen until the answer is in, keeps what the person has not
   * finished, and ends when the answer is in. Without `run` the page is made afresh, at the same place. No parts at all: nothing it
   * reads is ever checked, so it comes back as it was; with a `run` it still reads on Look again.
   */
  readsAgain: (
    parts: readonly Part[],
    run?: (fresh: boolean) => unknown,
  ) => void;
  /** True while a `readsAgain` is being started: a reading then leaves out its "Reading…", so the page stays as it is. */
  quietly: () => boolean;
  /** The page has come back and is not sure yet that what it shows still holds: a button that changes something waits. */
  locked: () => boolean;
  /** Says when this part shows an old answer while the fresh one is read (0.213.0): meanwhile the page is `locked`. */
  lockWhile: (old: () => boolean) => void;
  /** This part says that a reading failed: the page is not kept, so opening it again tries again. */
  failsHere: () => void;
};

/** One thing a page reads: its parts, and how it is read again. */
export type Reads = {
  parts: readonly Part[];
  run: ((fresh: boolean) => unknown) | null;
};

const KEY = Symbol("this page");

type Kept = Pick<
  ThisPage,
  "here" | "setFocus" | "goTab" | "inFront" | "locked" | "quietly"
> & {
  holds: SvelteSet<() => boolean>;
  olds: SvelteSet<() => boolean>;
  reads: Set<Reads>;
  fails: SvelteSet<object>;
};

/** Tells every part drawn inside which page it is in. `PageFrame.svelte` alone calls it. */
export function providePage(of: {
  page: () => PageName;
  game: () => string | null;
  shown: () => boolean;
  locked: () => boolean;
}): {
  holding: () => boolean;
  failing: () => boolean;
  reads: () => Reads[];
  /** Starts these readings again, each told to leave the page as it is, and whether the person pressed for it. */
  quietly: (which: Reads[], fresh: boolean) => unknown[];
} {
  const holds = new SvelteSet<() => boolean>();
  const olds = new SvelteSet<() => boolean>();
  const fails = new SvelteSet<object>();
  // Not watched: it is only looked through when the page opens and comes back.
  const reads = new Set<Reads>();
  let quiet = false;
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
    locked: () => of.locked() || [...olds].some((one) => one()),
    quietly: () => quiet,
    holds,
    olds,
    reads,
    fails,
  });
  return {
    holding: () => [...holds].some((one) => one()),
    failing: () => fails.size > 0,
    reads: () => [...reads],
    quietly: (which, fresh) => {
      quiet = true;
      try {
        return which.map((one) => one.run?.(fresh));
      } finally {
        quiet = false;
      }
    },
  };
}

const WINDOW: Omit<Kept, "holds" | "olds" | "reads" | "fails"> = {
  here: hereLive,
  setFocus: setFocusLive,
  goTab: goTabLive,
  inFront: () => true,
  locked: () => false,
  quietly: () => false,
};

/** Keeps what a part says among the page's for as long as the part is there. */
function standsIn(all: SvelteSet<() => boolean>, one: () => boolean) {
  $effect(() => {
    untrack(() => all.add(one));
    return () => {
      all.delete(one);
    };
  });
}

export function thisPage(): ThisPage {
  const page = getContext<Kept | undefined>(KEY);
  const { here, setFocus, goTab, inFront, locked, quietly } = page ?? WINDOW;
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
    // A key may change something as a button does, so none is offered until the page is sure of what it shows.
    offerKeys: (handlers) => {
      $effect(() => {
        if (inFront() && !locked())
          return untrack(() =>
            register(typeof handlers === "function" ? handlers() : handlers),
          );
      });
    },
    locked,
    quietly,
    readsAgain: (parts, run) => {
      if (!page) return;
      const one: Reads = { parts, run: run ?? null };
      page.reads.add(one);
      onDestroy(() => page.reads.delete(one));
    },
    failsHere: () => {
      if (!page) return;
      const one = {};
      $effect(() => {
        untrack(() => page.fails.add(one));
        return () => {
          page.fails.delete(one);
        };
      });
    },
    keepWhile: (holds) => page && standsIn(page.holds, holds),
    lockWhile: (old) => page && standsIn(page.olds, old),
  };
}
