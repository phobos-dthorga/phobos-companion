import { describe, expect, it } from "vitest";
import {
  answerWords,
  byDay,
  cardKey,
  choiceFrom,
  clock,
  countOf,
  earlierNights,
  filterFrom,
  leftFor,
  placeOf,
  saysDays,
  sessionNamed,
  shownEvents,
  unknownRuns,
  workedFor,
  workedWords,
} from "./presentation";
import type { MessageEvent } from "./types";
import { markOf } from "./marks";
import { commit, run, session, story, turned } from "./sample";
import { eventWords } from "./words";

const at = (day: number, hour: number, minutes = 0) =>
  new Date(2026, 11, day, hour, minutes).toISOString();
const keys = (told: Parameters<typeof answerWords>[0]) =>
  answerWords(told).map((words) => words.key);

describe("the stretch of time a place names", () => {
  it("is the last time away unless it is hours offered or a time away", () => {
    expect(choiceFrom(undefined)).toEqual({ kind: "last" });
    expect(choiceFrom("24")).toEqual({ kind: "hours", hours: 24 });
    expect(choiceFrom("25")).toEqual({ kind: "last" });
    expect(choiceFrom("2026-12-29T11:55:03+00:00")).toEqual({
      kind: "night",
      from: "2026-12-29T11:55:03+00:00",
    });
    expect(choiceFrom("--json")).toEqual({ kind: "last" });
  });
});

describe("one session's card", () => {
  it("is known by its own ID, never twice by the same one", () => {
    const [a, b, c] = ["s1", "s2", "s3"].map((key) =>
      session(key, at(30, 1), at(30, 2)),
    );
    const both = [{ ...a!, id: "x" }, { ...b!, id: "x" }, c!];
    const night = { from: at(29, 23), to: at(30, 7) };
    const told = story({ ...night, sessions: both });
    const keysOf = (one: typeof told) => both.map((_, i) => cardKey(one, i));
    expect(keysOf(told)).toEqual(
      ["x", "s2", "s3"].map((key) => `${night.from} ${key}`),
    );
    // The last so many hours move with the clock, and are one stretch all the same.
    const hours = {
      ...told,
      window: { ...told.window, why: "hours" as const },
    };
    expect(keysOf(hours)).toEqual([" x", " s2", " s3"]);
  });

  it("counts a check that nobody knows the end of", () => {
    const told = story({
      from: at(29, 23),
      to: at(30, 7),
      events: [
        run("a", at(30, 1), 3, null),
        run("b", at(30, 2), 3, null),
        run("a", at(30, 3), 3, true),
      ],
    });
    expect(unknownRuns(told, session("a", at(30, 1), at(30, 3)))).toBe(1);
  });
});

describe("what is left for the person", () => {
  const night = { from: at(29, 23), to: at(30, 7) };

  it("tells a plan apart from what is on Decisions", () => {
    const plan = { ...turned("b", at(30, 3)), what: "plan" as const };
    const told = story({
      ...night,
      events: [turned("a", at(30, 1)), plan, { ...plan, at: at(30, 4) }],
      needs: [{ kind: "turned", count: 3, at: at(30, 4), repositories: ["x"] }],
    });
    expect(leftFor(told)).toEqual([
      {
        kind: "turned",
        count: 1,
        at: at(30, 1),
        repositories: ["first-mods"],
      },
      {
        kind: "plan",
        session: "b",
        count: 2,
        at: at(30, 4),
        repository: "first-mods",
      },
    ]);
    const plans = story({ ...night, events: [plan], needs: told.needs });
    expect(leftFor(plans).map((one) => one.kind)).toEqual(["plan"]);
  });

  it("says a session waits though nobody worked", () => {
    const told = story({
      ...night,
      needs: [{ kind: "waits", session: null, name: "Boats", at: null }],
    });
    expect(keys(told)).toEqual([
      "story-away",
      "story-nobody",
      "sessions-for-you",
    ]);
  });
});

describe("the night in one sentence", () => {
  const night = { from: at(29, 23), to: at(30, 7) };

  it("says what landed, and that all that failed was put right", () => {
    const told = story({
      ...night,
      sessions: [session("a", at(30, 1), at(30, 2))],
      events: [
        run("a", at(30, 1), 3, false, at(30, 1, 30)),
        commit("a", at(30, 2), 4),
      ],
      needs: [{ kind: "waits", session: "a", at: at(30, 2) }],
    });
    expect(keys(told)).toEqual([
      "story-away",
      "story-landed",
      "story-failed-mended",
      "sessions-for-you",
    ]);
    expect(answerWords(told)[0]!.args!.from).toContain("29 Dec");
    expect(answerWords(told)[0]!.args!.to).not.toContain("Dec");
  });

  it("tells failures apart by whether any was put right", () => {
    const open = run("a", at(30, 3), 3, false);
    const mended = run("a", at(30, 1), 3, false, at(30, 2));
    expect(keys(story({ ...night, events: [open] }))).toContain("story-failed");
    expect(
      answerWords(story({ ...night, events: [open, mended] })).find(
        (words) => words.key === "story-failed-some",
      )!.args,
    ).toEqual({ count: 2, open: 1 });
  });

  it("says the days of a time away that is not from the day it is read", () => {
    const old = story({ from: at(26, 1), to: at(26, 9), at: at(30, 7) });
    const said = answerWords(old)[0]!.args!;
    expect(said.from).toContain("26 Dec");
    expect(said.to).not.toContain("Dec");
    const going = story({ from: at(28, 21), to: at(30, 7) });
    going.window.going = true;
    expect(answerWords(going)[0]!.args!.from).toContain("28 Dec");
  });

  it("says plainly that nothing landed, or that nobody worked", () => {
    expect(keys(story({ ...night, events: [turned("a", at(30, 1))] }))).toEqual(
      ["story-away", "story-landed-none", "story-turned"],
    );
    expect(keys(story(night))).toEqual(["story-away", "story-nobody"]);
  });

  it("never claims to know when the person came back if nobody looked", () => {
    const told = story(night);
    told.window.after = at(30, 5);
    expect(keys(told)[0]).toBe("story-away-after");
    told.window.going = true;
    expect(keys(told)[0]).toBe("story-away-now");
    told.window = { ...told.window, why: "hours", hours: 168 };
    expect(answerWords(told)[0]).toEqual({
      key: "story-last-days",
      args: { count: 7 },
    });
  });
});

describe("the list", () => {
  const told = story({
    from: at(29, 23),
    to: at(30, 7),
    sessions: [
      session("a", at(29, 23), at(30, 2)),
      session("b", at(29, 23), at(30, 2)),
    ],
    events: [
      commit("a", at(29, 23, 30), 1),
      run("a", at(30, 1), 3, true),
      run("b", at(30, 1), 3, false),
      commit("b", at(30, 2), 1, "here"),
    ],
  });

  it("leaves checks that passed out until they are asked for", () => {
    expect(shownEvents(told, null, null)).toHaveLength(3);
    expect(shownEvents(told, "passed", null)).toHaveLength(1);
    expect(countOf(told, "landed")).toBe(2);
    expect(shownEvents(told, "landed", "b")).toHaveLength(1);
    expect(filterFrom("anything")).toBeNull();
  });

  it("is grouped by the day where the person is", () => {
    expect(byDay(told.events).map((day) => day.events.length)).toEqual([1, 3]);
  });

  it("says its day where all of it is on another day than the story's end", () => {
    const days = byDay(told.events.slice(0, 1));
    expect(saysDays(days, 1, at(30, 7))).toBe(true);
    expect(saysDays(days, 1, at(29, 23, 50))).toBe(false);
    expect(saysDays(days, 2, at(29, 23, 50))).toBe(true);
  });

  it("finds a session by its program's ID, so two of one name are told apart, else by its name", () => {
    const [a, b] = told.sessions as [
      (typeof told.sessions)[0],
      (typeof told.sessions)[0],
    ];
    const twins = {
      ...told,
      sessions: [
        { ...a, id: "id-a", name: "Lamps" },
        { ...b, id: "id-b", name: "Lamps" },
      ],
    };
    expect(sessionNamed(twins, placeOf(twins.sessions[1]!))?.key).toBe("b");
    expect(sessionNamed(told, "Session b")?.key).toBe("b");
    expect(sessionNamed(told, "Somebody else")).toBeNull();
  });

  it("never says that a check passed when nobody knows", () => {
    const lost = run("a", at(30, 1), 3, null);
    const one = story({ from: at(29, 23), to: at(30, 7), events: [lost] });
    expect(markOf(lost)).toBe("unknown");
    expect(eventWords(lost).words.key).toBe("story-run-unknown");
    expect(countOf(one, "passed")).toBe(0);
    expect(shownEvents(one, null, null)).toHaveLength(1);
  });
});

describe("a message left for a session", () => {
  const left = (more: Partial<MessageEvent>): MessageEvent => ({
    kind: "message",
    at: at(30, 2, 14),
    session: "a",
    repository: null,
    from: "a",
    to: "b",
    toName: "Boats",
    shown: null,
    read: null,
    ...more,
  });
  it("is told with whether it was read, and never a word of it", () => {
    expect(markOf(left({}))).toBe("message");
    expect(eventWords(left({}))).toEqual({
      text: null,
      words: { key: "story-message-left", args: { to: "Boats" } },
      more: [{ key: "story-message-kept" }],
    });
    expect(eventWords(left({ from: null })).words.key).toBe(
      "story-message-yours",
    );
    expect(eventWords(left({ shown: at(30, 2, 15) })).more[0]!.key).toBe(
      "story-message-shown",
    );
    expect(eventWords(left({ read: at(30, 2, 15) })).more[0]!.key).toBe(
      "story-message-read",
    );
  });
});

describe("the times away with a button of their own", () => {
  const night = (from: string, to: string, going = false) => ({
    from,
    to,
    going,
    by: "press",
    after: null,
  });
  it("are all but the one the first button shows", () => {
    const newest = night(at(28, 23), at(29, 7));
    const older = night(at(27, 23), at(28, 7));
    expect(earlierNights([newest, older], at(29, 20))).toEqual([older]);
    expect(earlierNights([newest, older], at(30, 9))).toEqual([newest, older]);
    expect(earlierNights([{ ...newest, going: true }], at(30, 9))).toEqual([]);
    expect(earlierNights([], at(30, 9))).toEqual([]);
  });
});

it("says the day a failure was put right on, where that is a later one", () => {
  const args = eventWords(run("a", at(29, 23), 3, false, at(30, 9))).more[0]!
    .args!;
  expect(args.at).toContain("30 Dec");
});

it("says a moment's day only where it is not the same day", () => {
  expect(clock(at(30, 6), at(30, 7))).not.toContain("Dec");
  expect(clock(at(29, 6), at(30, 7))).toContain("29 Dec");
});

it("says how long a session worked", () => {
  const one = session("a", at(30, 1), at(30, 5), [
    [at(30, 1), at(30, 2)],
    [at(30, 4), at(30, 4, 35)],
  ]);
  expect(workedWords(workedFor(one))).toEqual({
    key: "story-worked-hours",
    args: { hours: 1, minutes: 35 },
  });
  expect(workedWords(0.2)).toEqual({
    key: "story-worked-minutes",
    args: { count: 1 },
  });
});
