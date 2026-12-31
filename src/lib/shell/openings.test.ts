import { beforeEach, describe, expect, it } from "vitest";
import { makeOpenings } from "./openings";

describe("how long a page takes to open (0.208.0)", () => {
  let now: number;
  let frames: (() => void)[];
  let told: unknown[][];
  let openings: ReturnType<typeof makeOpenings>;

  /** The window draws, this many milliseconds later. */
  function draw(ms = 10) {
    now += ms;
    for (const then of frames.splice(0)) then();
  }

  beforeEach(() => {
    now = 0;
    frames = [];
    told = [];
    openings = makeOpenings({
      now: () => now,
      drawn: (then) => frames.push(then),
    });
    openings.listen({
      opening: (...a) => told.push(["opening", ...a]),
      opened: (...a) => told.push(["opened", ...a]),
      aside: (...a) => told.push(["aside", ...a]),
    });
  });

  it("is over when the last answer is drawn, and says how much of it was the drawing", () => {
    openings.choose("home", null);
    const one = openings.asked("a", {});
    const two = openings.asked("b", {});
    draw(100);
    one();
    draw(100);
    expect(told).toEqual([["opening", 1, "home", "start", null]]);
    two();
    draw(30);
    expect(told.at(-1)).toEqual(["opened", 1, 230, 30, null]);
    // Nothing asked later is the opening's.
    openings.asked("c", {})();
    draw();
    expect(told).toHaveLength(2);
  });

  it("goes on when an answer leads the page to ask for more", () => {
    openings.choose("home", null);
    openings.asked("a", {})();
    const more = openings.asked("b", {});
    draw(50);
    expect(told).toHaveLength(1);
    more();
    draw(5);
    expect(told.at(-1)).toEqual(["opened", 1, 55, 5, null]);
  });

  it("times a page read again on a press apart, and not while the page still opens (0.217.0)", () => {
    openings.choose("home", null);
    openings.again("home");
    draw();
    expect(told.map(([what]) => what)).toEqual(["opening", "opened"]);
    openings.again("home");
    const read = openings.asked("a", {});
    draw(40);
    read();
    draw(10);
    expect(told.slice(2)).toEqual([
      ["opening", 2, "home", "again", null],
      ["opened", 2, 50, 10, null],
    ]);
  });

  it("waits neither for what the program asks by itself nor for a page left behind", () => {
    openings.choose("home", "one");
    const left = openings.asked("slow", {});
    openings.choose("mods", "one");
    openings.asked("activity", {});
    openings.asked("report", { ahead: true });
    openings.asked("connections", { panel: true });
    draw(20);
    left();
    draw(20);
    expect(told).toEqual([
      ["opening", 1, "home", "start", null],
      ["opening", 2, "mods", "page", null],
      ["opened", 2, 20, 20, null],
    ]);
  });

  it("tells a page chosen from a game changed, and begins nothing for the first game named or a choice on the page", () => {
    openings.choose("home", null);
    openings.choose("home", "one");
    openings.choose("home", "one");
    openings.choose("home", "two");
    openings.choose("mods", "one");
    expect(told.map((one) => one.slice(2, 4))).toEqual([
      ["home", "start"],
      ["home", "game"],
      ["mods", "page"],
    ]);
  });

  it("marks a return to a page kept in memory, so it never counts as an opening", () => {
    openings.choose("home", null);
    openings.asked("a", {})();
    draw();
    openings.choose("mods", null, true);
    expect(told.at(-1)).toEqual(["opening", 2, "mods", "kept", null]);
  });

  it("does not time a page that opened while the window was hidden", () => {
    openings.choose("home", null);
    openings.hidden();
    draw(5_000);
    openings.hidden();
    expect(told).toEqual([
      ["opening", 1, "home", "start", null],
      ["aside", 1],
    ]);
  });

  it("says when a page's last answer was drawn, apart from the fresh one (0.214.0)", () => {
    openings.choose("tests", null);
    const fresh = openings.asked("a", {});
    now = 40;
    openings.showsKept();
    draw(10);
    // A second part's kept answer changes nothing.
    openings.showsKept();
    draw(100);
    fresh();
    draw(10);
    expect(told.at(-1)).toEqual(["opened", 1, 160, 10, 50]);
    // Nor does one that comes once the page is ready.
    openings.showsKept();
    draw();
    expect(told).toHaveLength(2);
  });

  it("says it of a page left early, with the page gone to", () => {
    openings.choose("tests", null);
    openings.asked("a", {});
    openings.showsKept();
    draw(30);
    openings.choose("mods", null);
    expect(told.at(-1)).toEqual([
      "opening",
      2,
      "mods",
      "page",
      { id: 1, ms: 30 },
    ]);
  });

  it("says nothing of a kept answer replaced before it was drawn, or drawn after the page was left", () => {
    openings.choose("tests", null);
    openings.showsKept()();
    draw(30);
    expect(told.at(-1)).toEqual(["opened", 1, 30, 30, null]);
    openings.choose("mods", null);
    openings.asked("a", {});
    openings.showsKept();
    openings.choose("home", null);
    draw(10);
    expect(told.at(-1)).toEqual(["opened", 3, 10, 10, null]);
  });
});
