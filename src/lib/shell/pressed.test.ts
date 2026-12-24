import { describe, expect, it } from "vitest";
import { asPressed, whilePressed } from "./pressed";

describe("what is asked while a page is read again on a press (0.217.0)", () => {
  it("is asked fresh until everything is in, but never what the program reads ahead", async () => {
    let answer = () => {};
    const pressed = whilePressed(
      () => new Promise<void>((done) => (answer = done)),
    );
    expect(asPressed({ game: "one", fresh: false })).toEqual({
      game: "one",
      fresh: true,
    });
    expect(asPressed({ game: "one", ahead: true })).toEqual({
      game: "one",
      ahead: true,
    });
    const bytes = new Uint8Array(2);
    expect(asPressed(bytes)).toBe(bytes);
    answer();
    await pressed;
    expect(asPressed({ game: "one" })).toEqual({ game: "one" });
  });

  it("ends when a reading fails too", async () => {
    await expect(
      whilePressed(() => Promise.reject(new Error("no"))),
    ).rejects.toThrow();
    expect(asPressed({})).toEqual({});
  });
});
