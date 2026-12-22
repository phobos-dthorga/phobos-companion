/**
 * How long a page takes to open, as the person sees it (0.208.0; phobos-rimworld's slice sp-s1.2): from the moment it is chosen
 * until every answer it asked for is in and drawn. The window can only say this much; what the tools did meanwhile is the host's
 * to say, and the host keeps both (`src-tauri/core/src/page_times.rs`).
 */

/** How a page came to be opened: only `page` counts towards its usual figures; one kept in memory (`kept`, 0.210.0) opens nothing. */
export type Came = "page" | "game" | "start" | "kept";

/** Who keeps the times: the host, told by `tellOpenings`. */
export type Listener = {
  opening: (id: number, page: string, came: Came) => void;
  opened: (id: number, readyMs: number, drawMs: number) => void;
  aside: (id: number) => void;
};

/** The window's clock, and its next drawing: given by the tests, the browser's own otherwise. */
export type Clock = { now: () => number; drawn: (then: () => void) => void };

type Opening = {
  id: number;
  began: number;
  /** Answers still waited for. */
  waiting: number;
  /** Goes up at each request and answer, so a drawing waited for before one says nothing. */
  step: number;
};

/**
 * Asked for by the program itself, so no page waits for them: the times' own messages, the status bar's meters, which ask again
 * each second, and what pages kept in memory ask (0.210.0).
 */
const NOT_THE_PAGES: readonly string[] = [
  "page_opening",
  "page_opened",
  "page_put_aside",
  "activity",
  "pages_kept",
  "look_for_changes",
];

/** The answer is on screen once the frame after the one that drew it begins. */
const BROWSER_CLOCK: Clock = {
  now: () => performance.now(),
  drawn: (then) =>
    requestAnimationFrame(() => requestAnimationFrame(() => then())),
};

export function makeOpenings(clock: Clock = BROWSER_CLOCK) {
  let listener: Listener | null = null;
  let under: Opening | null = null;
  let last: { page: string; game: string | null } | null = null;
  let next = 1;

  /** Ready when nothing more was asked or answered by the time the window has drawn. */
  function look(opening: Opening) {
    if (opening.waiting > 0) return;
    const { step } = opening;
    const from = clock.now();
    clock.drawn(() => {
      if (under !== opening || opening.step !== step) return;
      under = null;
      const now = clock.now();
      listener?.opened(opening.id, now - opening.began, now - from);
    });
  }

  function begin(page: string, came: Came) {
    if (!listener) return;
    const opening = { id: next++, began: clock.now(), waiting: 0, step: 0 };
    under = opening;
    listener.opening(opening.id, page, came);
    look(opening);
  }

  return {
    listen(to: Listener) {
      listener = to;
    },

    /** The place shown is now this one. The same page with other things chosen on it is no opening, nor is the first game named. */
    choose(page: string, game: string | null, kept = false) {
      const before = last;
      last = { page, game };
      if (!before) begin(page, "start");
      else if (before.page !== page) begin(page, kept ? "kept" : "page");
      else if (before.game !== null && before.game !== game)
        begin(page, "game");
    },

    /** Something is asked of the host. What is given back is called once it answered. */
    asked(command: string, args: object): () => void {
      const opening = under;
      const ahead = "ahead" in args && args.ahead === true;
      if (!opening || ahead || NOT_THE_PAGES.includes(command)) return () => {};
      opening.waiting += 1;
      opening.step += 1;
      return () => {
        opening.waiting -= 1;
        opening.step += 1;
        if (under === opening) look(opening);
      };
    },

    /** The window was hidden: nothing is drawn, so the opening under way is not timed. */
    hidden() {
      if (under) listener?.aside(under.id);
      under = null;
    },
  };
}

/** The window's own. */
export const openings = makeOpenings();
