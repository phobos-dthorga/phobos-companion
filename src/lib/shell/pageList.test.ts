import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

async function loaded(kept: Map<string, string>) {
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  });
  return import("./pageList.svelte");
}

describe("which side of the page list is shown (0.253.0)", () => {
  let kept: Map<string, string>;
  beforeEach(() => (kept = new Map()));
  afterEach(() => vi.unstubAllGlobals());

  it("turns to a page's side, stays for a page that is always in view, and is as it was after a restart", async () => {
    const list = await loaded(kept);
    expect(list.sideAsked()).toBeNull();
    list.turnToPage("logs");
    expect(list.sideAsked()).toBe("games");
    list.turnToPage("settings");
    expect(list.sideAsked()).toBe("games");
    expect((await loaded(kept)).sideAsked()).toBe("games");
  });

  it("goes round the sides that have pages", async () => {
    const list = await loaded(kept);
    expect(list.sideAfter("sessions", ["sessions", "games", "code"])).toBe(
      "games",
    );
    expect(list.sideAfter("code", ["games", "code"])).toBe("games");
    expect(list.sideAfter(null, ["games", "code"])).toBe("games");
    expect(list.sideAfter("games", [])).toBeNull();
  });

  it("shows one side until every page is asked for", async () => {
    const list = await loaded(kept);
    expect(list.listShows()).toBe("side");
    list.chooseListShows("all");
    expect((await loaded(kept)).listShows()).toBe("all");
    kept.set("companion.page-list.shows", "some");
    expect((await loaded(kept)).listShows()).toBe("side");
  });
});
