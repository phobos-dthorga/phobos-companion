import { expect, test } from "vitest";
import { dollars } from "./money";

const plain = (millionths: number) =>
  dollars(millionths).replace(/\s/g, " ").trim();

test("a price has two decimals, and more only where fewer would hide it", () => {
  expect(plain(0)).toBe("USD 0.00");
  expect(plain(160_000)).toBe("USD 0.16");
  expect(plain(1_500_000)).toBe("USD 1.50");
  expect(plain(2_500)).toBe("USD 0.0025");
});

test("a price is rounded up, never down", () => {
  expect(plain(1)).toBe("USD 0.0001");
  expect(plain(52_701)).toBe("USD 0.0528");
});
