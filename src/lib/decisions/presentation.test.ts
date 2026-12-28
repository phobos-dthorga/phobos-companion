import { describe, expect, it } from "vitest";
import {
  byRecord,
  canDecide,
  chosenLabel,
  firstChoice,
  grouped,
  questionId,
} from "./presentation";
import type { Decision } from "./types";

const decision: Decision = {
  id: "page-keys",
  question: "Renumber?",
  context: "",
  options: [
    { id: "renumber", label: "Renumber them", detail: "" },
    { id: "keep", label: "Keep them", detail: "" },
  ],
  lean: "renumber",
  why: "",
  from: "",
  asked: "",
  answer: null,
};

describe("decisions", () => {
  it("groups by the record that asked, in the order first met", () => {
    const from = (id: string, record: string) => ({
      ...decision,
      id,
      from: record,
    });
    const parts = byRecord([
      from("a", "docs/one.md"),
      from("b", "docs/two.md"),
      from("c", " docs/one.md "),
      from("d", ""),
    ]);
    expect(parts.map((p) => p.record)).toEqual([
      "docs/one.md",
      "docs/two.md",
      "",
    ]);
    expect(parts[0].decisions.map((d) => d.id)).toEqual(["a", "c"]);
  });

  it("opens on the owner's answer, else the lean", () => {
    expect(firstChoice(decision)).toBe("renumber");
    expect(
      firstChoice({
        ...decision,
        answer: { option: "keep", words: "", time: "" },
      }),
    ).toBe("keep");
    expect(firstChoice({ ...decision, lean: null })).toBeNull();
  });

  it("names the answer, and something else in words", () => {
    expect(
      chosenLabel(
        { ...decision, answer: { option: "keep", words: "", time: "" } },
        "Something else",
      ),
    ).toBe("Keep them");
    expect(
      chosenLabel(
        { ...decision, answer: { option: "other", words: "x", time: "" } },
        "Something else",
      ),
    ).toBe("Something else");
  });

  it("asks for words with something else", () => {
    expect(canDecide(null, "")).toBe(false);
    expect(canDecide("keep", "")).toBe(true);
    expect(canDecide("other", "  ")).toBe(false);
    expect(canDecide("other", "letters")).toBe(true);
  });

  it("groups by repository, leaving out empty ones", () => {
    const found = grouped({
      waiting: 1,
      repositories: [
        { repository: "a", root: "", decisions: [decision] },
        { repository: "b", root: "", decisions: [] },
      ],
    });
    expect(found.map((r) => r.repository)).toEqual(["a"]);
    expect(found[0].open).toHaveLength(1);
  });

  it("keeps a card open when an older answer under its id was set aside, and opens it on the lean (0.232.0)", () => {
    const reused: Decision = {
      ...decision,
      setAside: {
        option: "keep",
        words: "as they are",
        time: "2026-11-20T09:00:00+00:00",
        why: "from before this card was asked",
      },
    };
    const found = grouped({
      waiting: 1,
      repositories: [{ repository: "a", root: "", decisions: [reused] }],
    });
    expect(found[0].open).toEqual([reused]);
    expect(found[0].answered).toEqual([]);
    expect(firstChoice(reused)).toBe("renumber");
    expect(chosenLabel(reused, "Something else")).toBe("");
  });

  it("keeps a repository whose file was refused, with the reason, beside the others (0.196.1)", () => {
    const found = grouped({
      waiting: 1,
      repositories: [
        {
          repository: "bad",
          root: "",
          decisions: [],
          refusal: "ls-collapse's option id 'x1.5' must be ...",
        },
        { repository: "a", root: "", decisions: [decision] },
      ],
    });
    expect(found.map((r) => [r.repository, r.refusal])).toEqual([
      ["bad", "ls-collapse's option id 'x1.5' must be ..."],
      ["a", ""],
    ]);
    expect(found[1].open).toHaveLength(1);
  });
});

describe("questionId", () => {
  it("makes the kit's id shape from a finding's key", () => {
    expect(questionId("family", "AB12cd")).toBe("family-ab12cd");
    expect(questionId("guard", "Keys in one place!")).toBe(
      "guard-keys-in-one-place",
    );
    expect(questionId("guard", "x".repeat(200)).length).toBeLessThanOrEqual(80);
    expect(questionId("guard", "--x--")).toBe("guard-x");
  });
});
