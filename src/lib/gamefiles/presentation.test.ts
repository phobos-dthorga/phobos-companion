import { describe, expect, it } from "vitest";
import { PAGE_TABS } from "../shell/tabs";
import {
  pictureOf,
  savePath,
  sinceMoment,
  spaceRows,
  startParts,
  tabsFor,
} from "./presentation";
import type { GameExtras, GameFiles, MadeThing } from "./types";

const files = {
  places: { data: "C:\\Data", saves: "C:\\Data\\Saves", screenshots: [] },
  space: {
    data: [
      { name: "Saves", files: 2, bytes: 500, folder: true },
      { name: "Cache", files: 1, bytes: 100, folder: true },
    ],
    dataBytes: 600,
    install: 1000,
    workshop: 0,
  },
} as unknown as GameFiles;

describe("game files", () => {
  it("sends no moment for the last launch, and a day or a week back otherwise", () => {
    const now = new Date("2026-11-19T10:00:00Z");
    expect(sinceMoment("launch", now)).toBeNull();
    expect(sinceMoment("day", now)).toBe("2026-11-18T10:00:00+00:00");
    expect(sinceMoment("week", now)).toBe("2026-11-12T10:00:00+00:00");
  });

  it("finds a save's file, a grouped one inside its group", () => {
    expect(savePath(files, "Colony.rws", "Colony")).toBe(
      "C:\\Data\\Saves\\Colony.rws",
    );
    expect(savePath(files, "Phobos-1", "Sandbox / Phobos-1")).toBe(
      "C:\\Data\\Saves\\Sandbox\\Phobos-1",
    );
  });

  it("puts the install beside the data folder, largest first, each with its share", () => {
    const rows = spaceRows(files, "The game", "Workshop", 10);
    expect(rows.map((r) => r.name)).toEqual(["The game", "Saves", "Cache"]);
    expect(rows[0].share).toBe(1);
    expect(rows[2].share).toBeCloseTo(0.1);
  });
});

/** As phobos-modkit 1.394.0's `game-files extras` answers, for a made-up game. */
const thing: MadeThing = {
  id: "own",
  kind: "Own item",
  name: "Long Bridge",
  file: "one",
  path: "C:\\Sample\\wip\\one",
  folder: true,
  saved: "2026-12-31T06:53:20+00:00",
  bytes: 19,
  picture: "C:\\Sample\\wip\\one\\preview.png",
};
const made: GameExtras["made"] = {
  list: [thing],
  count: 1,
  bytes: 19,
  folders: ["C:\\Sample\\wip"],
};
const starts: GameExtras["starts"] = {
  measures: "From the log's first line to the menu.",
  source: "The game's own log.",
  since: "2026-12-28T22:02:54+00:00",
  count: 1,
  timed: 1,
  median: 174,
  list: [
    {
      id: "20261228-220000",
      ready: "2026-12-28T22:02:54+00:00",
      seconds: 174,
      why: "",
      mods: null,
    },
  ],
};

describe("what only some games have (0.253.0)", () => {
  const ids = (extras: GameExtras | null) =>
    tabsFor(PAGE_TABS.gamefiles ?? [], extras).map((tab) => tab.id);

  it("gives a tab to each thing the chosen game has, and none to what it lacks or nothing is known of", () => {
    expect(ids(null)).toEqual(["files"]);
    expect(ids({ starts: null, made: null, chart: null })).toEqual(["files"]);
    expect(ids({ starts, made: null, chart: null })).toEqual([
      "files",
      "starts",
    ]);
    expect(ids({ starts: null, made, chart: null })).toEqual(["files", "made"]);
    expect(ids({ starts, made, chart: null })).toEqual([
      "files",
      "starts",
      "made",
    ]);
  });

  it("says a start in whole minutes and seconds", () => {
    expect(startParts(205)).toEqual({ minutes: 3, seconds: 25 });
    expect(startParts(41.6)).toEqual({ minutes: 0, seconds: 42 });
    expect(startParts(119.7)).toEqual({ minutes: 2, seconds: 0 });
  });

  it("has a picture of a thing only where the game saved one", () => {
    expect(pictureOf(thing)).toMatchObject({
      path: "C:\\Sample\\wip\\one\\preview.png",
      name: "Long Bridge",
      taken: 1798700000,
    });
    expect(pictureOf({ ...thing, picture: null })).toBeNull();
  });
});
