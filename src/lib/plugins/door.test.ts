import { describe, expect, it } from "vitest";
import { asked } from "./door";

describe("what a plugin's page asks", () => {
  it("is passed on only in the shape the host reads", () => {
    expect(
      asked({
        kind: "ask",
        id: 1,
        asked: { command: "sizes", top: 5, input: { of: "one" }, extra: "no" },
      }),
    ).toEqual({
      id: 1,
      asked: { command: "sizes", report: null, top: 5, input: { of: "one" } },
    });
    expect(
      asked({ id: 2, asked: { command: "sizes", report: 4, top: "many" } }),
    ).toEqual({
      id: 2,
      asked: { command: "sizes", report: null, top: null, input: null },
    });
  });

  it("is nothing when it is anything else", () => {
    for (const said of [null, "ask", {}, { id: "1" }, { id: 1, asked: {} }])
      expect(asked(said)).toBeNull();
  });
});
