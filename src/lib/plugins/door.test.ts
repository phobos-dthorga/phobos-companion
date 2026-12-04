import { describe, expect, it } from "vitest";
import { asked, plans } from "./door";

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

describe("a job a plugin's page wants planned", () => {
  it("is passed on only in the shape the host reads", () => {
    expect(
      plans({
        kind: "plan",
        id: 3,
        asked: { command: "sizes", job: "write", input: 5, yes: true },
      }),
    ).toEqual({ id: 3, asked: { command: "sizes", job: "write", input: 5 } });
    for (const said of [
      null,
      { id: 3 },
      { id: 3, asked: { command: "sizes" } },
      { id: 3, asked: { command: "sizes", job: 1 } },
      { id: "3", asked: { command: "sizes", job: "write" } },
    ])
      expect(plans(said)).toBeNull();
  });
});
