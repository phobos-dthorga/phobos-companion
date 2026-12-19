import { describe, expect, it } from "vitest";
import { counts, empty } from "./presentation";

describe("the plans report's figures", () => {
  it("are read as whole numbers, and a missing or odd one is none", () => {
    expect(
      counts({
        counts: {
          plans: 10,
          afoot: 6,
          struck: 0,
          ended: 4,
          facts: 9,
          looks: 0,
        },
      }),
    ).toEqual({ plans: 10, afoot: 6, struck: 0, ended: 4, facts: 9, looks: 0 });
    expect(
      counts({
        counts: {
          plans: -1,
          afoot: Number.NaN,
          struck: 2.7,
          ended: 0,
          facts: 0,
          looks: 0,
        },
      }),
    ).toEqual({ plans: 0, afoot: 0, struck: 2, ended: 0, facts: 0, looks: 0 });
  });

  it("are none when the report gave none", () => {
    expect(counts({})).toBeNull();
    expect(counts(null)).toBeNull();
  });

  it("say a save is empty only with no plan and no fact", () => {
    const none = {
      plans: 0,
      afoot: 0,
      struck: 0,
      ended: 0,
      facts: 0,
      looks: 0,
    };
    expect(empty(none)).toBe(true);
    expect(empty({ ...none, facts: 1 })).toBe(false);
    expect(empty({ ...none, plans: 1 })).toBe(false);
    expect(empty(null)).toBe(false);
  });
});
