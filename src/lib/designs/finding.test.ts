import { describe, expect, it } from "vitest";
import {
  SCALE,
  countStates,
  find,
  hideOf,
  inOrder,
  isAsking,
  layScales,
  markWords,
  orderFrom,
  scalesOf,
  stateOf,
  statesFrom,
  type Wanted,
} from "./finding";
import type { Placed } from "./presentation";
import type { Slice, Wait } from "./types";

function slice(id: string, more: Partial<Slice> = {}): Slice {
  return {
    id,
    name: `Slice ${id}`,
    state: "firm",
    go: { date: "2026-12-30", words: "Go ahead" },
    built: [],
    pieces: [],
    steps: { designed: true, answered: true, built: false, seenInPlay: null },
    notYet: {},
    piecesBuilt: 0,
    piecesLive: 0,
    waitsFor: [],
    needsYou: false,
    ...more,
  };
}

const wait = (words: string, more: Partial<Wait> = {}): Wait => ({
  kind: "slice",
  id: words,
  done: false,
  owner: false,
  words,
  ...more,
});
const steps = (built: boolean, seenInPlay: boolean | null) => ({
  steps: { designed: true, answered: true, built, seenInPlay },
});

function design(
  id: string,
  title: string,
  slices: Slice[],
  repository = "mods",
): Placed {
  return {
    repository,
    project: {
      id,
      title,
      records: [`docs/${id}/plan.md`],
      file: "",
      lastChanged: "2026-12-30",
      slices,
    },
  };
}

const BOAT = design("boat", "The long boat", [
  slice("boat-s1", { name: "The hull", ...steps(true, true) }),
  slice("boat-s2", {
    name: "The galley",
    ...steps(true, false),
    built: [{ mod: "Boats", version: "1.2.0" }],
    tests: ["41"],
  }),
  slice("boat-s3", { name: "The mast" }),
  slice("boat-s4", { name: "The sail", waitsFor: [wait("slice boat-s3")] }),
  slice("boat-s5", {
    name: "The flag",
    go: "waits",
    needsYou: true,
    waitsFor: [wait("a go", { kind: "go", id: null, owner: true })],
  }),
  slice("boat-s6", { name: "The figurehead", state: "sketch" }),
  slice("boat-s7", { name: "The oars", state: "dropped", why: "too slow" }),
]);
const LAMP = design(
  "lamp",
  "A lamp",
  [slice("lamp-s1", { ...steps(true, null) })],
  "tools",
);
const EMPTY = design("later", "Nothing yet", []);
const ALL = [LAMP, BOAT, EMPTY];
const NONE: Wanted = { text: "", states: [], repository: null };
const ids = (wanted: Partial<Wanted>) =>
  find(ALL, { ...NONE, ...wanted }).map(
    (found) =>
      `${found.placed.project.id}: ${found.slices.map((s) => s.id).join(" ")}`,
  );

describe("Where a slice stands", () => {
  it("gives each slice one word, and leaves dropped ones uncounted", () => {
    expect(BOAT.project.slices.map(stateOf)).toEqual([
      "seen",
      "built",
      "ready",
      "waits",
      "needs",
      "sketch",
      "gone",
    ]);
    expect(countStates(BOAT.project.slices)).toEqual({
      needs: 1,
      ready: 1,
      waits: 1,
      sketch: 1,
      built: 1,
      seen: 1,
    });
  });

  it("is ready once all it waits on is done, and never without a go", () => {
    const done = [wait("card x", { done: true })];
    expect(stateOf(slice("a", { waitsFor: done }))).toBe("ready");
    expect(stateOf(slice("a", { go: null }))).toBe("waits");
    expect(stateOf(slice("a", { go: "waits" }))).toBe("waits");
  });
});

describe("Finding slices", () => {
  it("shows every design when nothing is asked for, an empty one too", () => {
    expect(isAsking(NONE)).toBe(false);
    expect(ids({})).toEqual([
      "lamp: lamp-s1",
      "boat: boat-s1 boat-s2 boat-s3 boat-s4 boat-s5 boat-s6",
      "later: ",
    ]);
  });

  it("looks for every word in the slice or its design, ignoring case", () => {
    expect(ids({ text: "BOAT galley" })).toEqual(["boat: boat-s2"]);
    expect(ids({ text: "long" })[0]).toContain("boat-s1 boat-s2");
    expect(ids({ text: "galley mast" })).toEqual([]);
  });

  it("finds by a version, a test row, a wait, a record's folder and an empty design's name", () => {
    expect(ids({ text: "1.2.0" })).toEqual(["boat: boat-s2"]);
    expect(ids({ text: "41" })).toEqual(["boat: boat-s2"]);
    expect(ids({ text: "a go flag" })).toEqual(["boat: boat-s5"]);
    expect(ids({ text: "docs/lamp" })).toEqual(["lamp: lamp-s1"]);
    expect(ids({ text: "nothing" })).toEqual(["later: "]);
  });

  it("finds a dropped slice by its words, and never by a state", () => {
    expect(ids({ text: "oars" })).toEqual(["boat: boat-s7"]);
    expect(ids({ text: "oars", states: ["sketch"] })).toEqual([]);
  });

  it("shows any of the states pressed, within one repository", () => {
    expect(ids({ states: ["built", "seen"] })).toEqual([
      "lamp: lamp-s1",
      "boat: boat-s1 boat-s2",
    ]);
    expect(ids({ states: ["built"], repository: "tools" })).toEqual([
      "lamp: lamp-s1",
    ]);
    expect(ids({ repository: "tools" })).toEqual(["lamp: lamp-s1"]);
  });

  it("reads states and an order from an address, and nothing that is neither", () => {
    expect(statesFrom("ready,needs,nonsense")).toEqual(["needs", "ready"]);
    expect(statesFrom("")).toEqual([]);
    expect(orderFrom("most")).toBe("most");
    expect(orderFrom("nonsense")).toBe("needs");
  });
});

describe("The order designs come in", () => {
  const order = (by: Parameters<typeof inOrder>[1]) =>
    inOrder(find(ALL, NONE), by).map((one) => one.placed.project.id);

  it("puts what needs you first, then what is ready, then the newest", () => {
    expect(order("needs")).toEqual(["boat", "lamp", "later"]);
  });
  it("keeps the newest first as given, and sorts by name", () => {
    expect(order("newest")).toEqual(["lamp", "boat", "later"]);
    expect(order("name")).toEqual(["lamp", "later", "boat"]);
  });
  it("puts the nearest finished first, a finished design and one with nothing firm last", () => {
    expect(order("nearest")).toEqual(["boat", "later", "lamp"]);
    expect(order("most")).toEqual(["boat", "lamp", "later"]);
  });
});

describe("The tail of scales", () => {
  it("draws one scale a slice, dims those that do not match, and leaves dropped ones out", () => {
    const lit = new Set([BOAT.project.slices[1]!]);
    const scales = scalesOf(BOAT.project.slices, lit);
    expect(scales).toHaveLength(6);
    expect(scales.map((scale) => scale.lit)).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(scales[0]!.along).toBe(0);
    expect(scales[5]!.along).toBe(1);
    expect(scalesOf(BOAT.project.slices, null).every((s) => s.lit)).toBe(true);
  });

  it("lays the hide with what is done first, each slice once under a key of its own", () => {
    const hide = hideOf(ALL, null);
    expect(hide.map((scale) => scale.state)).toEqual([
      "seen",
      "built",
      "built",
      "ready",
      "needs",
      "waits",
      "sketch",
    ]);
    expect(new Set(hide.map((scale) => scale.key)).size).toBe(hide.length);
  });

  it("hangs each row over the one below, half a scale along, inside the picture", () => {
    const laid = layScales(5, 3);
    expect(laid.places[3]).toEqual({ x: SCALE.across / 2, y: SCALE.down });
    for (const place of laid.places) {
      expect(place.x + SCALE.width).toBeLessThanOrEqual(laid.width);
      expect(place.y + SCALE.height).toBeLessThanOrEqual(laid.height);
    }
    expect(layScales(0, 3).places).toEqual([]);
  });
});

describe("Marking the words found", () => {
  it("cuts a text at each word typed, keeping its own letters", () => {
    expect(markWords("The Galley's galley", "galley")).toEqual([
      { text: "The ", marked: false },
      { text: "Galley", marked: true },
      { text: "'s ", marked: false },
      { text: "galley", marked: true },
    ]);
    expect(markWords("The hull", "")).toEqual([
      { text: "The hull", marked: false },
    ]);
    expect(markWords("", "x")).toEqual([{ text: "", marked: false }]);
  });
});
