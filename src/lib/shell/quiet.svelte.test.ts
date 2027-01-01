import { beforeEach, describe, expect, it, vi } from "vitest";

const host = vi.hoisted(() => ({ read: vi.fn(), choose: vi.fn() }));
vi.mock("./desktopClient", () => ({
  readQuiet: host.read,
  chooseQuiet: host.choose,
}));

const { chosen, playsNow, quiet, lessOften, QUIET_TIMES } =
  await import("./quiet.svelte");

describe("quiet while a game runs (0.253.0)", () => {
  beforeEach(() =>
    Object.assign(quiet, { on: true, known: false, game: null }),
  );

  it("knows the game the host names, and never says one runs when the host cannot tell", async () => {
    host.read.mockResolvedValueOnce({ on: true, game: "Sea Boats" });
    expect(await playsNow()).toBe(true);
    expect(quiet).toMatchObject({ known: true, game: "Sea Boats" });
    host.read.mockResolvedValueOnce(null);
    expect(await playsNow()).toBe(false);
    host.read.mockResolvedValueOnce({ on: true, game: null });
    expect(await playsNow()).toBe(false);
    expect(quiet.game).toBeNull();
  });

  it("takes one look in three while a game runs, and every one once it ended", async () => {
    let plays = true;
    const look = vi.fn();
    const tick = lessOften(look, () => Promise.resolve(plays));
    for (let n = 0; n < QUIET_TIMES * 2; n++) await tick();
    expect(look).toHaveBeenCalledTimes(2);
    plays = false;
    await tick();
    await tick();
    expect(look).toHaveBeenCalledTimes(4);
  });

  it("goes by the choice the host kept, and gives a refusal's words", async () => {
    host.choose.mockResolvedValueOnce({
      state: "ready",
      quiet: { on: false, game: null },
    });
    expect(await chosen(false)).toBeNull();
    expect(quiet.on).toBe(false);
    host.choose.mockResolvedValueOnce({
      state: "failed",
      failure: { code: "write-failed", detail: "the disk is full" },
    });
    expect(await chosen(true)).toBe("the disk is full");
    expect(quiet.on).toBe(false);
  });
});
