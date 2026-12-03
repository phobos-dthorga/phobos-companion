import { beforeEach, describe, expect, it, vi } from "vitest";
import { inUse, missingFor } from "./gameTools";
import type { GameToolsShown } from "./types";

const host = vi.hoisted(() => ({ read: vi.fn(), keep: vi.fn() }));
vi.mock("./desktopClient", () => ({
  readGameTools: host.read,
  keepGameTools: host.keep,
}));

function shown(version: string | null, wanted = true): GameToolsShown {
  return {
    switched_on: true,
    games: [
      {
        game: "rimworld",
        name: "RimWorld",
        plugin: "rimworld",
        wanted,
        version,
        newer: false,
        bytes: 3,
        problem: null,
        failed: null,
      },
    ],
  };
}
const whole: GameToolsShown = { switched_on: true, games: [] };
const ready = (one: GameToolsShown) => ({ state: "ready", shown: one });

describe("a game's own tools", () => {
  it("are missing only where they are wanted and not here", () => {
    expect(missingFor(shown(null), "rimworld")?.name).toBe("RimWorld");
    expect(missingFor(shown("1.0.0"), "rimworld")).toBeNull();
    expect(missingFor(shown(null, false), "rimworld")).toBeNull();
    expect(missingFor(shown(null), "kenshi")).toBeNull();
    expect(missingFor(null, "rimworld")).toBeNull();
    expect(inUse(shown("1.0.0"))).toBe("rimworld 1.0.0");
    expect(inUse(shown("1.0.0", false))).toBe("");
  });
});

describe("bringing them", () => {
  beforeEach(() => {
    vi.resetModules();
    host.read.mockReset();
    host.keep.mockReset();
  });

  it("asks for nothing where the kit is whole", async () => {
    host.read.mockResolvedValue(ready(whole));
    const { bringGameTools, gameTools } = await import("./gameTools.svelte");
    await bringGameTools();
    expect(host.keep).not.toHaveBeenCalled();
    expect(gameTools.changes).toBe(0);
  });

  it("has the pages read again once they come in, and not when nothing changed", async () => {
    host.read.mockResolvedValue(ready(shown(null)));
    host.keep.mockResolvedValue(ready(shown("1.0.0")));
    const { bringGameTools, gameTools } = await import("./gameTools.svelte");
    await bringGameTools();
    expect([gameTools.changes, gameTools.fetching]).toEqual([1, false]);
    host.read.mockResolvedValue(ready(shown("1.0.0")));
    await bringGameTools();
    expect(gameTools.changes).toBe(1);
  });

  it("asks once more when it was asked while fetching", async () => {
    host.read.mockResolvedValue(ready(shown(null)));
    let answer: (value: unknown) => void = () => {};
    host.keep.mockReturnValueOnce(new Promise((done) => (answer = done)));
    host.keep.mockResolvedValue(ready(shown("1.0.0")));
    const { bringGameTools } = await import("./gameTools.svelte");
    const first = bringGameTools();
    await vi.waitFor(() => expect(host.keep).toHaveBeenCalledTimes(1));
    await bringGameTools();
    await bringGameTools();
    answer(ready(shown(null)));
    await first;
    expect(host.keep).toHaveBeenCalledTimes(2);
  });
});
