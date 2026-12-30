import { afterEach, describe, expect, it, vi } from "vitest";
import { keepPicture, keptPicture, PICTURES } from "./kept";

describe("which picture a change is drawn as", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is the first until one is chosen, then the one chosen", () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
    expect(keptPicture()).toBe("wing");
    for (const [name] of PICTURES) {
      keepPicture(name);
      expect(keptPicture()).toBe(name);
    }
    // One an older or newer version knew by another name.
    for (const key of kept.keys()) kept.set(key, "mosaic");
    expect(keptPicture()).toBe("wing");
  });

  it("is the first where the window's storage is refused", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("refused");
      },
      setItem: () => {
        throw new Error("full");
      },
    });
    keepPicture("rose");
    expect(keptPicture()).toBe("wing");
  });
});
