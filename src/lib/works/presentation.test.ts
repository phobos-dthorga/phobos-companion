import { describe, expect, it } from "vitest";
import { counts, empty } from "./presentation";

const NONE = { underWay: 0, finished: 0, refitsDue: 0, looks: 0 };

describe("the works report's figures", () => {
  it("are read as whole numbers, and a missing or odd one is none", () => {
    expect(
      counts({
        counts: {
          underWay: 2.9,
          finished: -1,
          refitsDue: Number.NaN,
          looks: 3,
        },
      }),
    ).toEqual({ underWay: 2, finished: 0, refitsDue: 0, looks: 3 });
  });

  it("are none when the report gave none", () => {
    expect(counts({})).toBeNull();
    expect(counts(null)).toBeNull();
  });

  it("say a save is empty only with nothing built in stages and nothing that wears", () => {
    expect(empty({ counts: NONE })).toBe(true);
    expect(empty({ counts: NONE, snapshot: { wear: [] } })).toBe(true);
    expect(empty({ counts: NONE, snapshot: { wear: [{}] } })).toBe(false);
    expect(empty({ counts: { ...NONE, finished: 1 } })).toBe(false);
    expect(empty({ counts: { ...NONE, looks: 1 } })).toBe(false);
    expect(empty(null)).toBe(false);
  });
});
