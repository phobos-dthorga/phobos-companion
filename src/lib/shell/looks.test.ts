import { describe, expect, it } from "vitest";
import { changedIn } from "./looks";

describe("whether what a page reads has changed (0.210.0)", () => {
  it("counts only the parts the page reads", () => {
    const before = { repositories: "a", game: "x" };
    const now = { repositories: "b", game: "x" };
    expect(changedIn(["game"], before, now)).toBe(false);
    expect(changedIn(["repositories", "game"], before, now)).toBe(true);
    expect(changedIn([], before, null)).toBe(false);
  });

  it("takes what cannot be told as changed", () => {
    expect(changedIn(["game"], null, { game: "x" })).toBe(true);
    expect(changedIn(["game"], { game: null }, { game: null })).toBe(true);
    expect(changedIn(["game"], { game: "x" }, null)).toBe(true);
  });
});
