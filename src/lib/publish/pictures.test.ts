import { describe, expect, it } from "vitest";
import {
  cardsOf,
  findingWords,
  inState,
  previewed,
  readable,
  sendable,
  split,
  subjectFits,
  textToWrite,
  tileKey,
  type NightTile,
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

describe("the text under each picture (0.179.0)", () => {
  it("names only the cards whose text differs or is missing", () => {
    const words = ["[h3]Parts[/h3]", "[list]", "[/list]"];
    const cards = [
      card({
        card: "same",
        text: { wanted: words, onPage: words, state: "same" },
      }),
      card({
        card: "old",
        text: { wanted: words, onPage: ["[h3]Old[/h3]"], state: "differs" },
      }),
      card({
        card: "none",
        text: { wanted: words, onPage: null, state: "missing" },
      }),
      card({
        card: "unplaced",
        text: { wanted: words, onPage: null, state: "no-picture" },
      }),
      card({ card: "header", text: null }),
    ];
    expect(textToWrite(reading(cards))).toEqual(["old", "none"]);
    expect(textToWrite(null)).toEqual([]);
  });

  it("reads the page's lines for showing, without their tags", () => {
    expect(
      readable([
        "[h3]Parts[/h3]",
        "[list]",
        "[*][b]Lime kiln:[/b] Stone and wood make quicklime.",
        "[*][b]5[/b] working machines.",
        "[/list]",
        "A caption.",
      ]),
    ).toEqual([
      { kind: "heading", words: "Parts" },
      {
        kind: "bullet",
        lead: "Lime kiln:",
        rest: "Stone and wood make quicklime.",
      },
      { kind: "bullet", lead: "5", rest: "working machines." },
      { kind: "other", words: "A caption." },
    ]);
  });

  it("counts the text findings as hints, not as an out-of-date picture", () => {
    const parts = split(
      card({
        findings: [
          { kind: "text-differs", detail: "" },
          { kind: "lead-too-long", detail: "" },
        ],
      }),
    );
    expect(parts.stale).toEqual([]);
    expect(parts.hints.map((f) => f.kind)).toEqual([
      "text-differs",
      "lead-too-long",
    ]);
    expect(findingWords("text-missing")).toBe(
      "publish-pictures-kind-text-missing",
    );
  });
});

describe("the night queue (0.180.0)", () => {
  const tile = (overrides: Partial<NightTile>): NightTile => ({
    card: "grid",
    index: 1,
    label: "Coast station",
    line: "",
    state: "gap",
    request: null,
    entry: null,
    subject: null,
    shipsAs: null,
    tries: 0,
    references: [],
    ...overrides,
  });
  const reading = (tiles: NightTile[]): PicturesReading => ({
    list: "workshop/Base/cards.json",
    check: null,
    gaps: {
      list: "workshop/Base/cards.json",
      settings: "config/workshop-night.json",
      nextNight: 32,
      nextFile: "requests/night-32-workshop.json",
      tiles,
      counts: { gap: 0, waiting: 0, tried: 0, declined: 0, arrived: 0 },
    },
  });

  it("sends only gaps whose subject says what is seen", () => {
    const held = tile({ label: "Held towns" });
    const waiting = tile({ label: "Mulch", state: "waiting" });
    const subjects = {
      [tileKey(tile({}))]: "  a small white hut   with a tall mast ",
      [tileKey(held)]: "Held towns.",
      [tileKey(waiting)]: "a heap of brown wood chips",
    };
    expect(sendable(reading([tile({}), held, waiting]), subjects)).toEqual([
      {
        card: "grid",
        label: "Coast station",
        subject: "a small white hut with a tall mast",
      },
    ]);
  });

  it("sends a tile whose every try was turned down, but only in new words", () => {
    const chart = tile({
      label: "Ships on a chart",
      state: "declined",
      subject: "a pale blue sea chart with three ship marks",
    });
    const tried = tile({ label: "Held towns", state: "tried" });
    const again = {
      [tileKey(chart)]: "A pale blue sea chart with  three ship marks",
      [tileKey(tried)]: "three grey houses behind a wall",
    };
    expect(sendable(reading([chart, tried]), again)).toEqual([]);
    const reworded = {
      [tileKey(chart)]:
        "a cream sea chart with steel dividers and a parallel ruler",
    };
    expect(sendable(reading([chart, tried]), reworded)).toEqual([
      {
        card: "grid",
        label: "Ships on a chart",
        subject: "a cream sea chart with steel dividers and a parallel ruler",
      },
    ]);
  });

  it("refuses a subject too short or too long", () => {
    expect(subjectFits("hut", "Coast station")).toBe(false);
    expect(subjectFits("x".repeat(301), "Coast station")).toBe(false);
    expect(subjectFits("a grey stone wall", "Coast station")).toBe(true);
  });

  it("finds the tiles in each state, and none without a reading", () => {
    const arrived = tile({ state: "arrived", shipsAs: "a.png" });
    expect(inState(reading([tile({}), arrived]), "arrived")).toEqual([arrived]);
    expect(inState(null, "gap")).toEqual([]);
  });
});
