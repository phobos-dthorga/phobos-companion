import { describe, expect, it } from "vitest";
import {
  cardsOf,
  findingWords,
  previewed,
  split,
  type PictureCard,
  type PicturesReading,
} from "./pictures";

const card = (overrides: Partial<PictureCard>): PictureCard => ({
  card: "grid",
  layout: "grid",
  title: "Parts",
  file: "workshop/Base/images/grid.png",
  drawn: "2026-12-08",
  stale: false,
  findings: [],
  preview: null,
  current: "D:/repo/workshop/Base/images/grid.png",
  ...overrides,
});

const reading = (cards: PictureCard[]): PicturesReading => ({
  list: "workshop/Base/cards.json",
  check: {
    ok: true,
    lists: [
      {
        list: "workshop/Base/cards.json",
        changelog: null,
        cards,
        typedFigures: 0,
        untrackedWords: 0,
      },
    ],
    totals: {
      pictures: cards.length,
      stale: 0,
      emptyTiles: 0,
      typedFigures: 0,
      untrackedWords: 0,
    },
  },
});

describe("the Pictures tab's readings", () => {
  it("lists every card, and none when the page has no card list", () => {
    expect(cardsOf(reading([card({}), card({ card: "facts" })]))).toHaveLength(
      2,
    );
    expect(cardsOf({ list: null, check: null })).toEqual([]);
    expect(cardsOf(null)).toEqual([]);
  });
  it("offers only named cards with a preview to Accept", () => {
    const shown = reading([
      card({ card: "grid", preview: "K:/cache/grid.png" }),
      card({ card: "facts" }),
      card({ card: null, preview: "K:/cache/left.png" }),
    ]);
    expect(previewed(shown)).toEqual(["grid"]);
  });
  it("keeps hints apart from what makes a picture out of date", () => {
    const parts = split(
      card({
        findings: [
          { kind: "source-changed", detail: "art/a.png changed" },
          { kind: "empty-tile", detail: "Blank has no picture" },
          { kind: "versions-since", detail: "3 versions" },
        ],
      }),
    );
    expect(parts.stale.map((f) => f.kind)).toEqual(["source-changed"]);
    expect(parts.hints.map((f) => f.kind)).toEqual([
      "empty-tile",
      "versions-since",
    ]);
  });
  it("names words for the kit's kinds and none for a kind it adds later", () => {
    expect(findingWords("words-changed")).toBe(
      "publish-pictures-kind-words-changed",
    );
    expect(findingWords("something-new")).toBeNull();
  });
});
