import { beforeEach, describe, expect, it, vi } from "vitest";
import { askOnce, isWhole, together } from "./limits";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({
  Channel: class {
    onmessage: unknown = null;
  },
  invoke,
  isTauri: () => true,
}));

const { askChanged } = await import("../connections/desktopClient");
const { patchTargetsOf } = await import("../connections/patches");

const WHY = "The 2 built assemblies could not be read: held by a build.";

describe("what is missing from an answer", () => {
  it("is told once, however many parts say it, in the order first said", () => {
    expect(together([[WHY], undefined, ["Another."], [WHY], []])).toEqual([
      WHY,
      "Another.",
    ]);
    expect(together([])).toEqual([]);
  });

  it("leaves an answer whole when empty, from an older kit, or refused", () => {
    expect(isWhole({ data: { limits: [] } })).toBe(true);
    expect(isWhole({ data: {} })).toBe(true);
    expect(isWhole({ data: null })).toBe(true);
    expect(isWhole({ data: { limits: [WHY] } })).toBe(false);
  });
});

describe("an answer shared for a window's run", () => {
  beforeEach(() => invoke.mockReset());

  it("is asked once while it is read, and again after a failure", async () => {
    const kept = new Map();
    const ask = vi
      .fn()
      .mockResolvedValueOnce({ state: "failed", failure: {} })
      .mockResolvedValue({ state: "ready", answer: { data: {} } });
    await Promise.all([askOnce(kept, "a", ask), askOnce(kept, "a", ask)]);
    expect(ask).toHaveBeenCalledTimes(1);
    await askOnce(kept, "a", ask);
    await askOnce(kept, "a", ask);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("keeps what a commit changed only once nothing is missing", async () => {
    const answer = (limits: string[]) => ({
      ok: true,
      refusal: null,
      data: {
        commit: { hash: "a", subject: "" },
        things: [],
        files: [],
        limits,
      },
    });
    invoke.mockResolvedValueOnce(answer([WHY])).mockResolvedValue(answer([]));
    const first = await askChanged("one", "mods", "4d332dd");
    expect(first.state === "ready" && first.answer.data.limits).toEqual([WHY]);
    const second = await askChanged("one", "mods", "4d332dd");
    expect(second.state === "ready" && second.answer.data.limits).toEqual([]);
    await askChanged("one", "mods", "4d332dd");
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it("keeps the methods patched only once nothing is missing", async () => {
    const answer = (limits: string[]) => ({
      available: true,
      data: { targets: [], updates: true, updatesNote: null, limits },
    });
    invoke.mockResolvedValueOnce(answer([WHY])).mockResolvedValue(answer([]));
    expect((await patchTargetsOf("one", "mods")).data?.limits).toEqual([WHY]);
    expect((await patchTargetsOf("one", "mods")).data?.limits).toEqual([]);
    await patchTargetsOf("one", "mods");
    expect(invoke).toHaveBeenCalledTimes(2);
  });
});
