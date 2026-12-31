import { expect, it } from "vitest";
import { place, placeOf } from "../navigation/place";
import { byPage } from "./presentation";
import type { Kept } from "./types";
import { keptAddress } from "./where";

it("a place is kept as its page, game and choices, without the dialog over it", () => {
  const where = place("logs", "rimworld", { mod: "Bäse & Co", tab: "one" });
  const address = keptAddress({
    ...where,
    dialog: { kind: "picture", path: "a.png", name: "a", taken: 1 },
  });
  expect(placeOf(address)).toEqual(where);
});

it("a request is no choice: opening there would do it again", () => {
  expect(
    placeOf(
      keptAddress(place("chat", "rimworld", { note: "n1", repository: "r" })),
    )?.focus,
  ).toEqual({ repository: "r" });
  expect(
    placeOf(
      keptAddress(
        place("explorer", "rimworld", { start: "yes", snapshot: "s", v: "1" }),
      ),
    )?.focus,
  ).toEqual({ v: "1" });
});

it("a choice no address can hold leaves the page", () => {
  const long = place("search", "rimworld", { find: "x".repeat(601) });
  expect(placeOf(keptAddress(long))).toEqual(place("search", "rimworld"));
});

it("a page is named once, at the newest thing on it", () => {
  const one = (key: string, address: string): Kept => ({
    key,
    at: 1,
    address,
    about: key,
    begins: "",
    content: { words: "", part: null },
  });
  const pages = byPage([
    one("a", "dthorga://tests/rimworld?row=2"),
    one("b", "dthorga://chat/rimworld"),
    one("c", "dthorga://tests/rimworld?row=1"),
    one("d", "dthorga://tests/ostranauts"),
    one("e", "nonsense"),
  ]);
  expect(
    pages.map(({ where, count }) => [where.page, where.game, count]),
  ).toEqual([
    ["tests", "rimworld", 2],
    ["chat", "rimworld", 1],
    ["tests", "ostranauts", 1],
  ]);
  expect(pages[0].where.focus).toEqual({ row: "2" });
});
