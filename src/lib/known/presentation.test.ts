import { describe, expect, it } from "vitest";
import {
  lineWords,
  shortModWords,
  sureMark,
  toneOf,
  wordsOf,
} from "./presentation";
import type { Line, Values } from "./types";

/** A statement as phobos-modkit 1.394.0's `known` writes one. */
const line = (kind: string, values: Values = {}, more: Partial<Line> = {}) =>
  ({
    id: "JS7",
    kind,
    words: "The kit's own words.",
    values,
    sure: "exact",
    tone: "plain",
    ...more,
  }) as Line;

const boats = { product: "Sample Boats", version: "1.2.0" };

describe("a statement's words", () => {
  it.each<[string, Values, string]>([
    [
      "row-not-in-game",
      { ...boats, have: "1.1.0", more: 0 },
      "Not in your game yet: waits on Sample Boats 1.2.0. You have 1.1.0.",
    ],
    [
      "row-not-installed",
      { ...boats, have: "", more: 2 },
      "Not in your game yet: waits on Sample Boats 1.2.0 and 2 others, which is not installed.",
    ],
    [
      "row-ready",
      { ...boats, have: "1.2.0" },
      "Ready to test: Sample Boats 1.2.0 is in your game.",
    ],
    [
      "row-code-changed",
      { count: 9, things: 1, thing: "Boat.Float", left: 0, subject: "x" },
      "Its code changed since your verdict: 9 commits to Boat.Float. Your verdict stands.",
    ],
    [
      "row-code-changed",
      { count: 1, things: 2, thing: "Boat.Float", left: 3 },
      "Its code changed since your verdict: one commit to Boat.Float and one other. Your verdict stands. 3 more places that note it were not followed.",
    ],
    [
      "row-seen-ask",
      { ...boats, count: 1, last: "" },
      "Seen working by the game on Sample Boats 1.2.0, once: say so?",
    ],
    [
      "row-seen",
      { product: "", version: "", count: 6, last: "" },
      "Seen working by the game, 6 times.",
    ],
    [
      "version-in-game",
      { ...boats, have: "1.3.0" },
      "In your game: you have 1.3.0.",
    ],
    ["version-in-game", { ...boats, have: "1.2.0" }, "In your game."],
    [
      "version-rows-wait",
      { ...boats, count: 1, rows: ["7"], every: 3, passed: 2, accepted: 0 },
      "One row waits for your word.",
    ],
    [
      "version-new-errors",
      { ...boats, count: 2, every: 31, kept: 20, run: "", message: "" },
      "2 new errors naming it, first noted in its first run. Only the first 20 of each run are kept.",
    ],
    [
      "version-cost",
      { before: 1.5, after: 2.25, sameSave: false },
      "1.50% of ticking before it, 2.25% after: a measurement, which moves with what was on screen. The two were made on different saves.",
    ],
    [
      "fault-new",
      { ...boats, run: "", more: 1 },
      "First noted in this run, after Sample Boats 1.2.0 and one other was installed.",
    ],
    [
      "fault-new",
      { product: "", version: "", run: "", more: 0 },
      "First noted in this run.",
    ],
    [
      "fault-since",
      { run: "2026-12-04T12:00:00+00:00", again: 2 },
      "Noted since 4 Dec 2026, new again in 2 later runs.",
    ],
    [
      "fault-before",
      {
        installs: 1,
        lists: 2,
        workshop: -1,
        names: "Sample Boats 1.2.0",
        updates: "",
      },
      "Just before: installed Sample Boats 1.2.0; the mod list changed 2 times. What came first is not always the cause. Workshop updates could not be read.",
    ],
    [
      "fault-mod",
      { mod: "Oars", others: 1, clue: "x" },
      "Names Oars and one other. Named is not the same as at fault.",
    ],
    [
      "mod-in-errors",
      { run: "", runs: 1 },
      "Named by errors in your last run. Named is not the same as at fault.",
    ],
    [
      "mod-tied",
      {
        needs: "Sample Boats",
        optional: "Rafts and Sails",
        needCount: 1,
        optionalCount: 2,
      },
      "Sample Boats needs it; Rafts and Sails tie in with it.",
    ],
  ])("%s", (kind, values, words) => {
    expect(wordsOf(line(kind, values))).toBe(words);
  });

  it("say why a thing can't be told, and never leave it blank", () => {
    const unknown = line(
      "row-log-unknown",
      { why: "no code notes this row" },
      { sure: "unknown" },
    );
    expect(wordsOf(unknown)).toBe("Can't tell: no code notes this row.");
    expect(sureMark(unknown)).toBeNull();
  });

  it("are the kit's own for a kind this window does not know", () => {
    expect(wordsOf(line("something-newer"))).toBe("The kit's own words.");
    expect(wordsOf(line("something-newer", {}, { sure: "unknown" }))).toBe(
      "The kit's own words.",
    );
  });

  it("are fewer in a list where the whole reason would fill it", () => {
    const long = line(
      "fault-start-unknown",
      { why: "no kept run noted it as new" },
      { sure: "unknown" },
    );
    expect(lineWords(long)).toBe("Can't tell when it started");
    expect(wordsOf(long)).toBe("Can't tell: no kept run noted it as new.");
  });

  it("are a few words in a row of the Mod list", () => {
    const touched = {
      count: 4,
      method: "Oar.Row",
      change: "new body",
      when: "",
    };
    expect(shortModWords(line("mod-update-touched", touched))).toBe(
      "changed what we patch",
    );
    expect(wordsOf(line("mod-update-touched", touched))).toBe(
      "Its last update changed 4 methods we patch (Oar.Row: new body).",
    );
  });
});

describe("how sure a statement is", () => {
  it("is said only when it is not exact", () => {
    expect(sureMark(line("row-ready"))).toBeNull();
    expect(sureMark(line("fault-new", {}, { sure: "time" }))).toBe("by time");
    expect(sureMark(line("fault-mod", {}, { sure: "name" }))).toBe("by name");
  });

  it("is drawn plain in a tone this window does not know", () => {
    expect(toneOf(line("x", {}, { tone: "loud" as "warn" }))).toBe("plain");
  });
});
