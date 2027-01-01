import { expect, it } from "vitest";
import { agreed, goingOf, madeAt } from "./installCopies";

it("a copy's time is read from its name", () => {
  expect(madeAt("20261231-224909")).toBe("2026-12-31T22:49:09");
  expect(madeAt("20261231-224909-2")).toBe("2026-12-31T22:49:09");
  expect(madeAt("else")).toBe("else");
});

it("only the very number of copies that would go agrees to it", () => {
  expect(agreed("13", 13)).toBe(true);
  expect(agreed(" 13 ", 13)).toBe(true);
  for (const wrong of ["", "1", "130", "13.0", "+13", "yes", "013"])
    expect(agreed(wrong, 13)).toBe(false);
  expect(agreed("0", 0)).toBe(false);
});

it("the copies that would go keep the list's order", () => {
  const copy = (name: string) => ({
    name,
    form: "folder" as const,
    files: 1,
    bytes: 1,
    kept: null,
  });
  expect(
    goingOf([copy("c"), copy("b"), copy("a")], ["a", "b"]).map((c) => c.name),
  ).toEqual(["b", "a"]);
});
