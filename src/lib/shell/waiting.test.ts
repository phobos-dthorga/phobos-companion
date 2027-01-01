import { describe, expect, it, vi } from "vitest";
import {
  counted,
  onceAtATime,
  SCAN_STALE_MS,
  scanIsStale,
  withPart,
  type Parts,
} from "./waiting";

describe("what waits on you", () => {
  it("keeps only numbers above nought, so nothing waiting and unknown show no mark", () => {
    let parts: Parts = {};
    parts = withPart(parts, "decisions", "waiting", 3);
    parts = withPart(parts, "picks", "waiting", 0);
    parts = withPart(parts, "tests", "seen", null);
    expect(counted(parts)).toEqual({ decisions: 3 });
  });

  it("adds a page's parts up, leaving out one that could not be read (0.67.0)", () => {
    let parts: Parts = {};
    parts = withPart(parts, "mods", "settings", 2);
    parts = withPart(parts, "mods", "todo", 1);
    parts = withPart(parts, "mods", "patched", null);
    parts = withPart(parts, "modlist", "faults", 0);
    parts = withPart(parts, "modlist", "moves", 4);
    expect(counted(parts)).toEqual({ mods: 3, modlist: 4 });
  });

  it("scans again once five minutes have passed", () => {
    expect(scanIsStale(1000, 1000 + SCAN_STALE_MS - 1)).toBe(false);
    expect(scanIsStale(1000, 1000 + SCAN_STALE_MS)).toBe(true);
  });
});

describe("a scan never started twice at once (0.157.0)", () => {
  it("joins the one still running for the same key, and starts afresh once it ends", async () => {
    const running = new Set<string>();
    let finish = () => {};
    const work = vi.fn(
      () =>
        new Promise<void>((done) => {
          finish = done;
        }),
    );
    expect(onceAtATime(running, "game", work)).toBe(true);
    expect(onceAtATime(running, "game", work)).toBe(false);
    expect(onceAtATime(running, "other", () => Promise.resolve())).toBe(true);
    expect(work).toHaveBeenCalledTimes(1);
    finish();
    await new Promise((done) => setTimeout(done, 0));
    expect(running.has("game")).toBe(false);
    expect(onceAtATime(running, "game", work)).toBe(true);
  });

  it("lets go of the key when the work fails", async () => {
    const running = new Set<string>();
    onceAtATime(running, "game", () => Promise.reject(new Error("no")));
    await new Promise((done) => setTimeout(done, 0));
    expect(running.has("game")).toBe(false);
  });
});

describe("how old a scan may get (0.253.0)", () => {
  it("is five minutes, and as many times longer as is asked while a game runs", () => {
    const now = 1_795_000_000_000;
    expect(scanIsStale(now - SCAN_STALE_MS, now)).toBe(true);
    expect(scanIsStale(now - SCAN_STALE_MS, now, 3)).toBe(false);
    expect(scanIsStale(now - 3 * SCAN_STALE_MS, now, 3)).toBe(true);
  });
});
