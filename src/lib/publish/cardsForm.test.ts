import { describe, expect, it } from "vitest";
import {
  changed,
  fileName,
  filtered,
  gaps,
  headingField,
  moved,
  withCard,
  withField,
  withPicture,
  type CardList,
} from "./cardsForm";

const list = (): CardList => ({
  changelog: "mods/Base/CHANGELOG.md",
  cards: [
    {
      name: "grid",
      layout: "grid",
      headline: "Parts",
      tiles: [
        { label: "A", line: "First", icon: "mods/Base/a.png" },
        { label: "B", line: "Second" },
        { label: "Truck", paint: { layers: [] } },
      ],
    },
    {
      name: "facts",
      layout: "facts",
      headline: "Numbers",
      facts: [
        { label: "typed", figure: "7" },
        { label: "counted", count: { files: "defs/*.xml" } },
      ],
    },
  ],
});

describe("the card form", () => {
  it("changes one card and leaves the list it came from as it was", () => {
    const read = list();
    const next = withCard(read, 0, (card) =>
      withField(card, "headline", "Kit"),
    );
    expect(next.cards[0].headline).toBe("Kit");
    expect(read.cards[0].headline).toBe("Parts");
    expect(next.cards[1]).toBe(read.cards[1]);
    expect(next.changelog).toBe("mods/Base/CHANGELOG.md");
    expect(changed(next, read)).toBe(true);
    expect(changed(list(), read)).toBe(false);
  });
  it("takes an emptied line away, but keeps an empty label for the gap to show", () => {
    const tile = { label: "A", line: "First" };
    expect(withField(tile, "line", " ")).toEqual({ label: "A" });
    expect(withField(tile, "label", "")).toEqual({ label: "", line: "First" });
  });
  it("moves a tile within the list and nowhere past its ends", () => {
    const tiles = list().cards[0].tiles!;
    expect(moved(tiles, 2, 0).map((t) => t.label)).toEqual(["Truck", "A", "B"]);
    expect(moved(tiles, 0, -1)).toBe(tiles);
    expect(moved(tiles, 2, 3)).toBe(tiles);
  });
  it("sets or clears a tile's picture, and leaves a painted tile alone", () => {
    const [a, b, truck] = list().cards[0].tiles!;
    expect(withPicture(b, "mods/Base/b.png").icon).toBe("mods/Base/b.png");
    expect(withPicture(a, null)).toEqual({ label: "A", line: "First" });
    expect(withPicture(truck, "mods/Base/b.png")).toBe(truck);
  });
  it("names what stops a save: an empty heading, label or typed figure", () => {
    const next = withCard(list(), 0, (card) => ({
      ...withField(card, "headline", ""),
      tiles: [{ label: " " }],
    }));
    const facts = withCard(next, 1, (card) => ({
      ...card,
      facts: [
        { label: "typed", figure: "" },
        { label: "counted", count: {} },
      ],
    }));
    expect(gaps(facts)).toEqual([
      { card: 0, field: "headline" },
      { card: 0, field: "label" },
      { card: 1, field: "figure" },
    ]);
    expect(gaps(list())).toEqual([]);
  });
  it("reads a header's heading from its title", () => {
    expect(headingField({ name: "h", layout: "header" })).toBe("title");
    expect(headingField({ name: "g", layout: "grid" })).toBe("headline");
  });
  it("filters pictures by every word of the filter, in any order", () => {
    const pictures = [
      { path: "mods/Base/Textures/Radio/Handheld.png", bytes: 1, whole: null },
      { path: "mods/Base/Textures/Radio/Mast.png", bytes: 1, whole: null },
      { path: "mods/Base/Textures/Food/Bread.png", bytes: 1, whole: null },
    ];
    expect(
      filtered(pictures, "radio MAST").map((p) => fileName(p.path)),
    ).toEqual(["Mast.png"]);
    expect(filtered(pictures, "  ")).toBe(pictures);
  });
});
