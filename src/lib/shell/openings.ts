/**
 * How long a page takes to open, as the person sees it (0.208.0; phobos-rimworld's slice sp-s1.2): from the moment it is chosen
 * until every answer it asked for is in and drawn. The window can only say this much; what the tools did meanwhile is the host's
 * to say, and the host keeps both (`src-tauri/core/src/page_times.rs`).
 *
 * Since 0.214.0 it also says when a page showing its last kept answer had that on screen, so something to read. That travels in the
 * two messages there were already, so it costs no message of its own.
 */

/**
 * How a page came to be opened: only `page` counts towards its usual figures; one kept in memory (`kept`, 0.210.0) opens nothing. Read
 * again on the person's press (`again`, 0.217.0) it has figures of its own.
 */
export type Came = "page" | "game" | "start" | "kept" | "again";

/** When an opening had something to read, in ms from the choice (0.214.0). */
export type Readable = { id: number; ms: number };

/** Who keeps the times: the host, told by `tellOpenings`. */
export type Listener = {
  /** `before` is what the page left early had to read, if anything. */
  opening: (
    id: number,
    page: string,
    came: Came,
    before: Readable | null,
  ) => void;
  opened: (
    id: number,
    readyMs: number,
    drawMs: number,
    readableMs: number | null,
  ) => void;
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
  /** When its kept answer was on screen; null while none was. */
  readable: number | null;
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
  "quiet_status",
  "pages_kept",
  "look_for_changes",
  "reopening_at",
  "reopening_settled",
  "unfinished_item",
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
      listener?.opened(
        opening.id,
        now - opening.began,
        now - from,
        opening.readable,
      );
    });
  }

  function begin(page: string, came: Came) {
    if (!listener) return;
    const before =
      under && under.readable !== null
        ? { id: under.id, ms: under.readable }
        : null;
    const opening: Opening = {
      id: next++,
      began: clock.now(),
      waiting: 0,
      step: 0,
      readable: null,
    };
    under = opening;
    listener.opening(opening.id, page, came, before);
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

    /** The page is read again on the person's press (0.217.0). Not timed while it still opens: that opening is not over. */
    again(page: string) {
      if (!under) begin(page, "again");
    },

    /** Something is asked of the host. What is given back is called once it answered. */
    asked(command: string, args: object): () => void {
      const opening = under;
      // Nor does a page wait for what the panel beside it asks (0.246.0).
      const behind =
        ("ahead" in args && args.ahead === true) ||
        ("panel" in args && args.panel === true);
      if (!opening || behind || NOT_THE_PAGES.includes(command))
        return () => {};
      opening.waiting += 1;
      opening.step += 1;
      return () => {
        opening.waiting -= 1;
        opening.step += 1;
        if (under === opening) look(opening);
      };
    },

    /**
     * The page put its last kept answer up while it reads again: once that is drawn there is something to read (0.214.0). Only an
     * opening's first counts. What is given back calls it off, for an answer replaced before it was ever drawn.
     */
    showsKept(): () => void {
      const opening = under;
      let up = true;
      if (opening)
        clock.drawn(() => {
          if (up && under === opening)
            opening.readable ??= clock.now() - opening.began;
        });
      return () => {
        up = false;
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
