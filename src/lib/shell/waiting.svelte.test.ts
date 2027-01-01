import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameHome } from "../home/types";

/** Stand-ins for every host request the page list's scan makes, so the test sees which it asks, and whether ahead. */
const host = vi.hoisted(() => {
  const ready = <T>(value: T) => Promise.resolve(value);
  const check = {
    supported: true,
    counts: { problem: 1, warning: 0, info: 0 },
    lists: [{ key: "main" }],
    since: {},
  };
  return {
    gates: [] as Array<() => void>,
    readTestLists: vi.fn(),
    readLedger: vi.fn(() => ready({ state: "ready", ledgers: [] })),
    readInstalls: vi.fn(() => ready({ state: "ready", repositories: [] })),
    readModList: vi.fn(() => ready({ state: "ready", check })),
    sortModList: vi.fn(() =>
      ready({ state: "ready", result: { ok: true, data: { moves: [1, 2] } } }),
    ),
    scanWatched: vi.fn(() => ready(0)),
    readTexts: vi.fn(),
  };
});

vi.mock("../about/desktopClient", () => ({
  readAbout: () => Promise.resolve({ state: "failed" }),
}));
vi.mock("../agents/state.svelte", () => ({ agents: { shown: false } }));
vi.mock("../decisions/desktopClient", () => ({ readDecisions: vi.fn() }));
vi.mock("../picks/desktopClient", () => ({ readPicks: vi.fn() }));
vi.mock("./ahead.svelte", () => ({ aheadOn: () => Promise.resolve(true) }));
vi.mock("../tests/desktopClient", () => ({
  keptTestLists: () => Promise.resolve(null),
  readTestLists: host.readTestLists,
}));
vi.mock("../mods/desktopClient", () => ({
  keptInstalls: () => Promise.resolve(null),
  keptLedger: () => Promise.resolve(null),
  keptTextures: () => Promise.resolve(null),
  readInstalls: host.readInstalls,
  readLedger: host.readLedger,
  readTextures: vi.fn(),
}));
vi.mock("../mods/sinceReading", () => ({
  readSince: vi.fn(),
  readPatches: vi.fn(),
}));
vi.mock("../modlist/desktopClient", () => ({
  keptModList: () => Promise.resolve(null),
  readModList: host.readModList,
  sortModList: host.sortModList,
}));
vi.mock("../modlist/latest.svelte", () => ({ keep: vi.fn() }));
vi.mock("../reports/watched.svelte", () => ({
  scanWatched: host.scanWatched,
}));

vi.mock("../texts/desktopClient", () => ({
  keptTexts: () => Promise.resolve(null),
  readTexts: host.readTexts,
}));

const { heardTexts, readWaiting, waiting } = await import("./waiting.svelte");
const { again } = await import("../texts/again.svelte");

const game = {
  id: "game",
  name: "A game",
  repositories: [],
  kind: "game",
} as unknown as GameHome;

/** Lets every answer already given be heard. */
const settle = () => new Promise((done) => setTimeout(done, 0));

describe("the page list's scan at start-up (0.157.0)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    host.gates = [];
    // The test list answers only when the test says so, so a scan can be caught still reading.
    host.readTestLists.mockImplementation(
      () =>
        new Promise((done) =>
          host.gates.push(() => done({ state: "ready", lists: [] })),
        ),
    );
  });

  it("asks every slow reading ahead, the sort too, so the host takes them one at a time", async () => {
    readWaiting(game);
    await settle();
    host.gates.forEach((open) => open());
    await settle();
    expect(host.readTestLists).toHaveBeenCalledWith("game", true);
    expect(host.readLedger).toHaveBeenCalledWith("game", undefined, true);
    expect(host.readInstalls).toHaveBeenCalledWith("game", undefined, true);
    expect(host.readModList).toHaveBeenCalledWith(
      "game",
      false,
      undefined,
      true,
    );
    expect(host.sortModList).toHaveBeenCalledWith(
      "game",
      "main",
      false,
      false,
      undefined,
      true,
    );
    expect(waiting.counts.modlist).toBe(3);
  });

  it("never starts a second slow scan for a game while the first still reads, and its numbers still land", async () => {
    readWaiting(game);
    await settle();
    readWaiting(game);
    readWaiting(game);
    await settle();
    expect(host.readTestLists).toHaveBeenCalledTimes(1);
    expect(host.scanWatched).toHaveBeenCalledTimes(1);
    host.gates.forEach((open) => open());
    await settle();
    expect(waiting.counts.modlist).toBe(3);
    // Once it has read, asking again reads afresh.
    readWaiting(game);
    await settle();
    expect(host.readTestLists).toHaveBeenCalledTimes(2);
    host.gates.forEach((open) => open());
    await settle();
  });
});

describe("the number beside Texts (0.253.0)", () => {
  const states = {
    doubted: 2,
    wrong: 5,
    changed: 3,
    new: 9000,
    read: 40,
    settled: 1,
  };
  const withTexts = {
    ...game,
    id: "texts",
    repositories: ["mods", "no-table"],
  } as unknown as GameHome;

  it("counts the doubted and the changed, never those nobody answered, and asks as the page opens", async () => {
    host.readTestLists.mockResolvedValue({ state: "ready", lists: [] });
    host.readTexts.mockImplementation((_: string, repository: string) =>
      Promise.resolve({
        state: "ready",
        reading:
          repository === "mods"
            ? { refusal: null, data: { states } }
            : { refusal: "no table says where its texts are", data: null },
      }),
    );
    readWaiting(withTexts);
    await settle();
    expect(waiting.counts.texts).toBe(5);
    expect(again.found.texts).toEqual([
      { repository: "mods", doubted: 2, changed: 3 },
    ]);
    expect(host.readTexts).toHaveBeenCalledWith(
      "texts",
      "mods",
      {
        states: ["doubted", "changed", "new"],
        finding: "",
        folder: "",
        find: "",
        top: 50,
      },
      undefined,
      { opens: true, ahead: true },
    );
  });

  it("follows what the page reads and keeps, and shows nothing at none", () => {
    const after = { states: { ...states, doubted: 0, changed: 0 } };
    heardTexts("texts", "mods", after as never);
    expect(waiting.counts.texts).toBeUndefined();
    heardTexts("another-game", "mods", { states } as never);
    expect(waiting.counts.texts).toBeUndefined();
  });
});
