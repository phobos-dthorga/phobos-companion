import { describe, expect, it } from "vitest";
import {
  ALL_WELL,
  answered,
  beginning,
  countOf,
  findingWords,
  foldersOf,
  NOTHING_SAID,
  OWNER,
  said,
  startingAnswers,
  stateAfter,
  stepped,
} from "./presentation";
import type { Kept, Text, TextsData } from "./types";

function text(id: string, answers: Record<string, Kept> = {}): Text {
  return {
    id,
    group: "words of the code",
    text: "It moors the boat.",
    file: "mods/Boats/Keyed/Boats.xml",
    line: 4,
    state: "new",
    why: "",
    asks: 1,
    fromPieces: false,
    hash: "aa11",
    findings: [],
    proof: [],
    answers,
  };
}

function kept(by: string, time: string, more: Partial<Kept> = {}): Kept {
  return { by, time, text: "aa11", proof: "bb22", ...more };
}

const data: TextsData = {
  total: 3,
  all: 12,
  states: { doubted: 1, wrong: 2, changed: 1, new: 5, read: 2, settled: 1 },
  findings: { figure: 2 },
  folders: { "mods/Boats": 3, "mods/Sails": 9, "": 1 },
  unread: [],
  texts: [],
};

describe("the parts of the list", () => {
  it("count what each holds", () => {
    expect(countOf(data, "look")).toBe(7);
    expect(countOf(data, "wrong")).toBe(2);
    expect(countOf(data, "done")).toBe(3);
    expect(countOf(data, "all")).toBe(12);
  });

  it("offer the fullest folder first, and never one without a name", () => {
    expect(foldersOf(data)).toEqual([
      ["mods/Sails", 9],
      ["mods/Boats", 3],
    ]);
  });
});

describe("a text's answers", () => {
  it("begin with the person's own, for these very words only", () => {
    const own = kept(OWNER, "2026-12-05", { true: "no", plain: "yes" });
    expect(startingAnswers(text("a", { owner: own }))).toEqual({
      true: "no",
      worth: "",
      plain: "yes",
    });
    expect(
      startingAnswers(text("a", { owner: { ...own, text: "other" } })),
    ).toEqual(NOTHING_SAID);
    const session = kept("agent:reader", "2026-12-05", { true: "yes" });
    expect(startingAnswers(text("a", { "agent:reader": session }))).toEqual(
      NOTHING_SAID,
    );
  });

  it("say how the text stands after them, as the kit does", () => {
    expect(stateAfter(ALL_WELL)).toBe("settled");
    expect(stateAfter({ ...ALL_WELL, worth: "unsure" })).toBe("doubted");
    expect(stateAfter({ true: "no", worth: "unsure", plain: "" })).toBe(
      "wrong",
    );
    expect(answered(NOTHING_SAID)).toBe(false);
    expect(answered({ ...NOTHING_SAID, plain: "yes" })).toBe(true);
  });

  it("are listed newest first, marked when they were of other words", () => {
    const all = said(
      text("a", {
        owner: kept(OWNER, "2026-12-01"),
        "agent:reader": kept("agent:reader", "2026-12-04", { text: "cc33" }),
      }),
    );
    expect(all.map((one) => [one.by, one.old])).toEqual([
      ["agent:reader", true],
      [OWNER, false],
    ]);
  });
});

describe("the list", () => {
  it("steps to the next and the one before, and stays at its ends", () => {
    const texts = [text("a"), text("b")];
    expect(stepped(texts, null, 1)?.id).toBe("a");
    expect(stepped(texts, "a", 1)?.id).toBe("b");
    expect(stepped(texts, "b", 1)?.id).toBe("b");
    expect(stepped(texts, "a", -1)?.id).toBe("a");
    expect(stepped([], "a", 1)).toBeUndefined();
  });

  it("shows a long text's beginning on one line, cut at a word", () => {
    expect(beginning("It moors\n\nthe boat.")).toBe("It moors the boat.");
    expect(beginning("It moors the boat.", 12)).toBe("It moors…");
  });

  it("names a finding it knows, and leaves another to the kit's name", () => {
    expect(findingWords("figure")).toBe("texts-finding-figure");
    expect(findingWords("something-newer")).toBeNull();
  });
});
