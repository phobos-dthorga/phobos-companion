import { describe, expect, it } from "vitest";
import { quietChoices, refusalKey, stepsDone, timeOfDay } from "./presentation";
import type { NoteMail } from "./types";

const nothing: NoteMail = {
  on: true,
  providers: [],
  account: null,
  password: false,
  store: "Sample store",
  quiet: { on: true, from: 1320, until: 480 },
  last: null,
  refused: null,
};
const account = {
  provider: "gmail",
  server: "smtp.example.com",
  port: 465,
  login: "sender@example.com",
  from: "sender@example.com",
  to: "reader@example.com",
};

describe("a note by e-mail", () => {
  it("ticks a step only once it is done", () => {
    expect(stepsDone(nothing)).toEqual({
      sends: false,
      receives: false,
      tried: false,
    });
    // The account was changed, so its old password is gone.
    expect(stepsDone({ ...nothing, account })).toEqual({
      sends: false,
      receives: true,
      tried: false,
    });
    const went = {
      ...nothing,
      account,
      password: true,
      last: { at: 1, count: 2 },
    };
    expect(stepsDone(went).tried).toBe(true);
    const refused = { at: 2, why: "login" as const, detail: "a reason" };
    expect(stepsDone({ ...went, refused }).tried).toBe(false);
  });

  it("offers each hour, and a kept time between two of them", () => {
    expect(quietChoices(480)).toHaveLength(24);
    expect(quietChoices(485)).toHaveLength(25);
    expect(quietChoices(485)[9]).toBe(485);
  });

  it("writes a time of day as every other time is written", () => {
    expect(timeOfDay(1320).replace(/\s/g, " ")).toBe("10:00 pm");
    expect(timeOfDay(0).replace(/\s/g, " ")).toBe("12:00 am");
  });

  it("has words for a reason this window does not know", () => {
    expect(refusalKey("login")).toBe("notemail-refused-login");
    expect(refusalKey("another" as never)).toBe("notemail-refused-refused");
  });
});
