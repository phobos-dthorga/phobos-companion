import { describe, expect, it } from "vitest";
import {
  ago,
  answerWords,
  bringerOf,
  doingFrom,
  filesBy,
  keyed,
  HEAVY_RUN,
  leadWords,
  lineUnused,
  linesOf,
  live,
  middle,
  share,
  SHOWN_RUNS,
  speaks,
  stretches,
  toldOnHome,
  turns,
  whole,
} from "./presentation";
import type {
  Holder,
  Line,
  Run,
  Session,
  SessionsAnswer,
  Waiting,
} from "./types";

/** Midday where the test runs, so "today" is the same day in every time zone. */
const NOW = new Date(2026, 11, 30, 12, 0, 0);
const before = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString();

/** A run that ended so many minutes ago, after so many minutes. */
function run(id: string, ended: number, took: number, passed = true): Run {
  return {
    id,
    what: HEAVY_RUN,
    by: `session ${id}`,
    began: before(ended + took),
    ended: before(ended),
    passed,
  };
}

function waiting(by: string, more: Partial<Waiting> = {}): Waiting {
  return {
    id: by,
    place: 1,
    by,
    why: "it came first",
    stuck: false,
    joinedAt: null,
    after: [],
    lands: [],
    note: null,
    usual: 10,
    repository: null,
    marked: false,
    ...more,
  };
}

function holder(more: Partial<Holder> = {}): Holder {
  return {
    by: "the one running",
    minutes: 4,
    usual: 10,
    stuck: false,
    byHand: false,
    keptUntil: null,
    began: before(4),
    repository: null,
    note: null,
    ...more,
  };
}

const line = (has: Holder | null, waits: Waiting[] = []): Line => ({
  what: HEAVY_RUN,
  holder: has,
  waiting: waits,
});

describe("the dragon's stretches", () => {
  it("are as long as the runs' own minutes, oldest at the tail", () => {
    const drawn = stretches([run("b", 10, 30), run("a", 60, 10)], NOW);
    expect(drawn.map((one) => [one.by, one.minutes])).toEqual([
      ["session a", 10],
      ["session b", 30],
    ]);
    expect(drawn[0]!.from).toBe(0);
    expect(drawn[0]!.to).toBeCloseTo(0.25);
    expect(drawn[1]!.to).toBeCloseTo(1);
  });

  it("hold 75 minutes at most, and the newest are the ones kept", () => {
    const drawn = stretches(
      [run("new", 1, 40), run("mid", 50, 30), run("old", 90, 10)],
      NOW,
    );
    expect(drawn.map((one) => one.by)).toEqual(["session mid", "session new"]);
  });

  it("show one run longer than the whole picture all the same", () => {
    expect(stretches([run("long", 1, 120)], NOW)).toHaveLength(1);
  });

  it("hold ten runs at most", () => {
    const many = Array.from({ length: 14 }, (_, i) => run(`${i}`, i * 3, 2));
    expect(stretches(many, NOW)).toHaveLength(SHOWN_RUNS);
  });

  it("leave out other days and other lines, so the dragon sleeps", () => {
    const other = { ...run("x", 5, 5), what: "something else" };
    expect(stretches([run("y", 26 * 60, 5), other], NOW)).toEqual([]);
  });

  it("tell a check from the same one run again from its place in line", () => {
    const drawn = stretches([run("a", 20, 3, false), run("a", 10, 4)], NOW);
    expect(new Set(drawn.map((one) => one.id)).size).toBe(2);
  });

  it("share the body evenly when no run took any time", () => {
    const drawn = stretches([run("a", 2, 0), run("b", 1, 0)], NOW);
    expect(drawn.map((one) => one.to)).toEqual([0.5, 1]);
  });
});

describe("whose turn is when", () => {
  it("starts each as the one before it is done", () => {
    const order = turns(
      line(holder(), [waiting("first"), waiting("second")]),
      [],
      NOW,
    );
    expect(order.map((turn) => turn.at?.getTime())).toEqual([
      NOW.getTime() + 6 * 60_000,
      NOW.getTime() + 16 * 60_000,
    ]);
  });

  it("passes over one that cannot go yet", () => {
    const order = turns(
      line(holder(), [waiting("stuck", { stuck: true }), waiting("next")]),
      [],
      NOW,
    );
    expect(order[0]!.at).toBeNull();
    expect(order[1]!.at?.getTime()).toBe(NOW.getTime() + 6 * 60_000);
  });

  it("guesses from today's passed runs, and says it is a guess", () => {
    const runs = stretches(
      [run("a", 40, 8), run("b", 20, 12), run("c", 2, 3, false)],
      NOW,
    );
    const [turn] = turns(
      line(null, [waiting("new", { usual: null })]),
      runs,
      NOW,
    );
    expect(turn).toMatchObject({ minutes: 10, guessed: true });
    expect(turn!.at?.getTime()).toBe(NOW.getTime());
  });

  it("says no time after a claim typed by hand, which says no end", () => {
    const [turn] = turns(
      line(holder({ byHand: true }), [waiting("next")]),
      [],
      NOW,
    );
    expect(turn!.at).toBeNull();
  });

  it("never puts a turn in the past when a run is over its usual time", () => {
    const [turn] = turns(
      line(holder({ minutes: 25 }), [waiting("next")]),
      [],
      NOW,
    );
    expect(turn!.at?.getTime()).toBe(NOW.getTime());
  });
});

describe("the page's answer", () => {
  const keys = (of: Line) =>
    answerWords(of, turns(of, [], NOW)).map((words) => words.key);

  it("says who has it, how many wait and who goes next, when", () => {
    expect(keys(line(holder(), [waiting("next")]))).toEqual([
      "sessions-has",
      "sessions-wait",
      "sessions-next-at",
    ]);
  });
  it("says the PC is free and nobody waits", () => {
    expect(keys(line(null))).toEqual([
      "sessions-free",
      "sessions-nobody-waits",
    ]);
  });
  it("says when none of them can go", () => {
    expect(keys(line(null, [waiting("a", { stuck: true })]))).toEqual([
      "sessions-free",
      "sessions-wait",
      "sessions-none-can",
    ]);
  });
});

describe("small readings", () => {
  it("find the line for the PC, or an empty one", () => {
    const other = { what: "a lamp", holder: null, waiting: [] };
    expect(linesOf({ lines: [other] })).toEqual({
      main: { what: HEAVY_RUN, holder: null, waiting: [] },
      others: [other],
    });
  });

  it("age a run by the clock, not by when it was read", () => {
    const old = line(holder({ minutes: 1, began: before(7) }));
    expect(live(old, NOW).holder?.minutes).toBe(7);
    const byHand = line(holder({ minutes: null, began: null }));
    expect(live(byHand, NOW)).toBe(byHand);
  });

  it("say how far a run is only when that is known", () => {
    expect(share(line(holder()))).toBeCloseTo(0.4);
    expect(share(line(holder({ usual: null })))).toBeNull();
    expect(share(line(null))).toBe(false);
  });

  it("give two sessions of one name a key each", () => {
    const one = { name: "Bees", typed: [] } as unknown as Session;
    expect(keyed([one, one]).map((row) => row.key)).toEqual([
      "Bees 1",
      "Bees 2",
    ]);
  });

  it("find the middle of some minutes", () => {
    expect(middle([])).toBeNull();
    expect(middle([9, 1, 5])).toBe(5);
    expect(middle([4, 2])).toBe(3);
  });

  it("say how long ago in minutes, hours and days", () => {
    const said = (minutes: number) => ago(before(minutes), NOW);
    expect(said(0)?.key).toBe("sessions-ago-now");
    expect(said(89)).toEqual({
      key: "sessions-ago-minutes",
      args: { count: 89 },
    });
    expect(said(180)).toEqual({
      key: "sessions-ago-hours",
      args: { count: 3 },
    });
    expect(said(60 * 72)).toEqual({
      key: "sessions-ago-days",
      args: { count: 3 },
    });
    expect(ago(null, NOW)).toBeNull();
  });

  it("write a quick run as one minute, never none", () => {
    expect([whole(0.2), whole(3.6)]).toEqual([1, 4]);
  });

  it("find who brings what another waits for, by name or by what lands", () => {
    const waits = [waiting("Ada", { lands: ["Kit 1.2.0"] }), waiting("Bo")];
    expect(bringerOf("kit 1.2.0", waits)?.by).toBe("Ada");
    expect(bringerOf(" bo ", waits)?.by).toBe("Bo");
    expect(bringerOf("nobody", waits)).toBeUndefined();
  });

  it("count a checkout's files by whose they are, and know when it speaks", () => {
    const file = (whose: string) => ({ path: whose, whose, who: [] });
    const checkout = {
      repository: "a",
      root: "a",
      files: [file("one"), file("one"), file("two")],
    };
    expect(filesBy(checkout)).toEqual({ one: 2, nobody: 0, two: 1 });
    expect(speaks(checkout)).toBe(true);
    const bare = { repository: "a", root: "a" };
    expect(speaks({ ...bare, files: [], behind: 0 })).toBe(false);
    expect(speaks({ ...bare, behind: 2 })).toBe(true);
    expect(speaks({ ...bare, refusal: "no git" })).toBe(true);
  });

  it("tell on Home what was turned back in the last day only", () => {
    const at = (minutes: number) => ({
      at: before(minutes),
      kind: "question" as const,
      by: "a",
      repository: "b",
    });
    expect(toldOnHome([at(10), at(23 * 60), at(25 * 60)], NOW)).toHaveLength(2);
  });

  it("speak of the sessions where nobody uses the line, and of the line once anybody has", () => {
    const quiet = {
      lines: [],
      runs: [],
      landings: [],
      counts: { you: 1, working: 2, line: 0, idle: 0, off: 3, unknown: 0 },
    } as unknown as SessionsAnswer;
    const { main } = linesOf(quiet);
    expect(lineUnused(quiet)).toBe(true);
    expect(leadWords(quiet, main, [])).toEqual([
      { key: "sessions-stand-you", args: { count: 1 } },
      { key: "sessions-stand-working", args: { count: 2 } },
    ]);
    const none = {
      ...quiet,
      counts: { ...quiet.counts, you: 0, working: 0 },
    };
    expect(leadWords(none, main, [])).toEqual([{ key: "sessions-stand-none" }]);
    const used = { ...quiet, runs: [run("a", 60 * 40, 5)] };
    expect(lineUnused(used)).toBe(false);
    expect(leadWords(used, main, [])[0]).toEqual({ key: "sessions-free" });
  });

  it("read only a doing there is from an address", () => {
    expect(doingFrom("you")).toBe("you");
    expect(doingFrom("dancing")).toBeNull();
    expect(doingFrom(undefined)).toBeNull();
  });
});
