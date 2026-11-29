import { describe, expect, it } from "vitest";
import {
  AMOUNT_WORDS,
  COLOUR_AMOUNTS,
  DEFAULT_AMOUNT,
  amountFrom,
  applyColourAmount,
} from "./colourAmount";

describe("how much colour the window wears", () => {
  it("is Medium unless storage holds another amount", () => {
    expect(DEFAULT_AMOUNT).toBe("medium");
    expect(amountFrom(null)).toBe("medium");
    expect(amountFrom("loud")).toBe("medium");
    expect(amountFrom("bold")).toBe("bold");
    expect(amountFrom("gentle")).toBe("gentle");
  });

  it("names every amount, gentlest first", () => {
    expect(COLOUR_AMOUNTS).toEqual(["gentle", "medium", "bold"]);
    for (const amount of COLOUR_AMOUNTS)
      expect(AMOUNT_WORDS[amount].name).toBe(`themes-amount-${amount}`);
  });

  it("is one attribute on the root the styles read", () => {
    const root = { dataset: {} as Record<string, string> } as HTMLElement;
    applyColourAmount("bold", root);
    expect(root.dataset.colour).toBe("bold");
  });
});
