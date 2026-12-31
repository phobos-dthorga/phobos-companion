import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** The store reads the window's storage as it loads, so each case loads it afresh. */
async function loaded(kept: Map<string, string>) {
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  });
  return import("./pictureFolds.svelte");
}

describe("the large picture a page opens on", () => {
  let kept: Map<string, string>;
  beforeEach(() => (kept = new Map()));
  afterEach(() => vi.unstubAllGlobals());

  it("is open until another start is chosen", async () => {
    const store = await loaded(kept);
    expect(store.pictureStart()).toBe("open");
    expect(store.isFolded("changes")).toBe(false);
    store.choosePictureStart("folded");
    expect(store.isFolded("changes")).toBe(true);
    expect((await loaded(kept)).isFolded("timeline")).toBe(true);
  });

  it("is folded or opened by a press, one page at a time, until that page is opened afresh", async () => {
    const store = await loaded(kept);
    store.foldPicture("changes", true);
    expect(store.isFolded("changes")).toBe(true);
    expect(store.isFolded("timeline")).toBe(false);
    store.pictureOpened("changes");
    expect(store.isFolded("changes")).toBe(false);
  });

  it("stays as each page was left, over a restart, where that is chosen", async () => {
    const store = await loaded(kept);
    store.choosePictureStart("as-left");
    store.foldPicture("timeline", true);
    store.pictureOpened("timeline");
    expect(store.isFolded("timeline")).toBe(true);
    const later = await loaded(kept);
    expect(later.isFolded("timeline")).toBe(true);
    expect(later.isFolded("changes")).toBe(false);
  });

  it("follows a new choice on a page where something was pressed", async () => {
    const store = await loaded(kept);
    store.foldPicture("changes", true);
    store.choosePictureStart("open");
    expect(store.isFolded("changes")).toBe(false);
  });

  it("is open where the storage holds a start no version knows, or refuses", async () => {
    kept.set("companion.large-picture.start", "half");
    expect((await loaded(kept)).isFolded("changes")).toBe(false);
    vi.resetModules();
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("refused");
      },
      setItem: () => {
        throw new Error("full");
      },
    });
    const store = await import("./pictureFolds.svelte");
    store.choosePictureStart("folded");
    expect(store.isFolded("changes")).toBe(true);
  });
});
