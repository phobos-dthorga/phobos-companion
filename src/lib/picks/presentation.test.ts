import { describe, expect, it } from "vitest";
import {
  allPicks,
  answerFor,
  answeredChoices,
  joinSlots,
  movedChoice,
  rankedAnswerFor,
  toggledChoice,
  keyOf,
  nextWaiting,
  refusedFiles,
  stepped,
  wordsShown,
} from "./presentation";
import type { Pick, PicksList } from "./types";

function pick(id: string, answered = false): Pick {
  return {
    id,
    title: id,
    kind: "picture",
    inUse: null,
    inUseThere: false,
    tries: [{ id: "1", label: "Try 1", path: "a.png", note: "", there: true }],
    context: "",
    from: "",
    asked: "2026-11-23",
    answer: answered ? { pick: "1", words: "", time: "2026-11-23" } : null,
  };
}

const list: PicksList = {
  waiting: 3,
  repositories: [
    {
      repository: "mods",
      root: "/mods",
      grounds: [],
      picks: [pick("kettle", true), pick("tent")],
    },
    {
      repository: "other",
      root: "/other",
      grounds: [],
      picks: [pick("lamp"), pick("heater")],
    },
  ],
};

describe("picks on the page", () => {
  it("puts the waiting ones first and keys each by its repository", () => {
    expect(allPicks(list).map((p) => keyOf(p))).toEqual([
      "mods/tent",
      "other/lamp",
      "other/heater",
      "mods/kettle",
    ]);
  });

  it("steps round, and moves on to the next one still waiting", () => {
    expect(stepped([1, 2, 3], 2, 1)).toBe(1);
    expect(stepped([1, 2, 3], 0, -1)).toBe(3);
    expect(stepped([1, 2, 3], -1, 1)).toBe(1);
    expect(stepped([], 0, 1)).toBeUndefined();
    const placed = allPicks(list);
    expect(nextWaiting(placed, "other/lamp")?.pick.id).toBe("heater");
    expect(nextWaiting(placed, "other/heater")?.pick.id).toBe("tent");
  });

  it("shows the owner's words in the list on one line, cut at a word when long", () => {
    expect(wordsShown(undefined)).toBe("");
    expect(wordsShown("  Offer both\n as alternate models  ")).toBe(
      "Offer both as alternate models",
    );
    const long =
      "Both with varying specs, just like real life, and a second one too ".repeat(
        3,
      );
    const shown = wordsShown(long, 40);
    expect(shown.endsWith("…")).toBe(true);
    expect(shown.length).toBeLessThanOrEqual(41);
    expect(long.replace(/\s+/g, " ").startsWith(shown.slice(0, -1))).toBe(true);
  });
});

describe("picks round two (0.96.0)", () => {
  const card = (
    id: string,
    tries: string[],
    more: Partial<Pick> = {},
  ): Pick => ({
    id,
    title: id,
    kind: "picture",
    inUse: null,
    inUseThere: false,
    tries: tries.map((t) => ({
      id: t,
      label: `Try ${t}`,
      path: `${id}-${t}.png`,
      note: "",
      there: true,
    })),
    context: "",
    from: "",
    asked: "",
    answer: null,
    slot: "mods/Purge.png",
    ...more,
  });

  it("joins the cards of one slot into one pick, each try remembering its card", () => {
    const joined = joinSlots([
      card("a", ["1", "2"]),
      card("b", ["1"]),
      card("c", ["1"], { slot: undefined }),
    ]);
    expect(joined.map((p) => p.id)).toEqual(["a", "c"]);
    expect(joined[0].cards).toBe(2);
    expect(joined[0].tries.map((t) => t.id)).toEqual(["a.1", "a.2", "b.1"]);
    expect(answerFor(joined[0], "b.1")).toEqual({ id: "b", pick: "1" });
    expect(answerFor(joined[0], "none")).toEqual({ id: "a", pick: "none" });
    expect(answerFor(joined[1], "1")).toEqual({ id: "c", pick: "1" });
  });

  it("a slot's pick shows the card that was picked", () => {
    const joined = joinSlots([
      card("a", ["1"], {
        answer: {
          pick: "none",
          words: "The same file was picked in b: 1",
          time: "",
        },
      }),
      card("b", ["1"], { answer: { pick: "1", words: "", time: "" } }),
    ]);
    expect(joined[0].answer?.pick).toBe("b.1");
  });
});

describe("refusedFiles", () => {
  it("names a repository whose picks file was refused, with the reason, and keeps the others' picks (0.196.2)", () => {
    const found: PicksList = {
      waiting: 1,
      repositories: [
        {
          repository: "bad",
          root: "",
          grounds: [],
          picks: [],
          refusal: "a pick needs an id of lower-case letters ...",
        },
        { repository: "a", root: "", grounds: [], picks: [pick("kettle")] },
      ],
    };
    expect(refusedFiles(found)).toEqual([
      {
        repository: "bad",
        refusal: "a pick needs an id of lower-case letters ...",
      },
    ]);
    expect(allPicks(found).map((p) => p.repository)).toEqual(["a"]);
    expect(refusedFiles(list)).toEqual([]);
  });
});

describe("several tries, ranked (0.203.0)", () => {
  const card = (id: string, tries: string[], slot?: string): Pick => ({
    ...pick(id),
    slot,
    tries: tries.map((t) => ({
      id: t,
      label: `Try ${t}`,
      path: `${id}-${t}.png`,
      note: "",
      there: true,
    })),
  });

  it("adds a choice at the end, takes it out again, and moves it to a place", () => {
    expect(toggledChoice(["1"], "3")).toEqual(["1", "3"]);
    expect(toggledChoice(["1", "3"], "1")).toEqual(["3"]);
    expect(movedChoice(["1", "2", "3"], "3", 0)).toEqual(["3", "1", "2"]);
    expect(movedChoice(["1", "2", "3"], "1", 1)).toEqual(["2", "1", "3"]);
    expect(movedChoice(["1", "2"], "9", 0)).toEqual(["1", "2"]);
    expect(movedChoice(["1", "2"], "2", 5)).toEqual(["1", "2"]);
  });

  it("sends several tries of one pick best first, and refuses a slot's choices from two cards", () => {
    expect(rankedAnswerFor(card("kettle", ["1", "2"]), ["2", "1"])).toEqual({
      id: "kettle",
      picks: ["2", "1"],
    });
    const [joined] = joinSlots([
      card("a", ["1", "2"], "mods/Purge.png"),
      card("b", ["1"], "mods/Purge.png"),
    ]);
    expect(rankedAnswerFor(joined, ["a.2", "a.1"])).toEqual({
      id: "a",
      picks: ["2", "1"],
    });
    expect(rankedAnswerFor(joined, ["a.2", "b.1"])).toBeNull();
    expect(rankedAnswerFor(joined, [])).toBeNull();
  });

  it("shows an answer's choices again only when it picked several, a slot's with their card", () => {
    const answered = (ranked: string[]): Pick => ({
      ...card("kettle", ["1", "2"]),
      answer: { pick: ranked[0], ranked, use: "all", words: "", time: "" },
    });
    expect(answeredChoices(answered(["2", "1"]))).toEqual(["2", "1"]);
    expect(answeredChoices(answered(["2"]))).toEqual([]);
    expect(answeredChoices(card("kettle", ["1"]))).toEqual([]);
    const [joined] = joinSlots([
      {
        ...card("a", ["1", "2"], "mods/Purge.png"),
        answer: {
          pick: "2",
          ranked: ["2", "1"],
          use: "top",
          words: "",
          time: "",
        },
      },
      card("b", ["1"], "mods/Purge.png"),
    ]);
    expect(answeredChoices(joined)).toEqual(["a.2", "a.1"]);
  });
});
