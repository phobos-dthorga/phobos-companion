import { beforeEach, describe, expect, it, vi } from "vitest";

const host = vi.hoisted(() => ({
  atOnce: vi.fn<() => Promise<number | null>>(),
}));
vi.mock("./desktopClient", () => ({
  readReadingAhead: () => Promise.resolve(true),
  readAheadAtOnce: host.atOnce,
}));

const {
  AT_ONCE_CHOICES,
  AT_ONCE_DEFAULT,
  atOnceChosen,
  readAtOnce,
  readingAhead,
} = await import("./ahead.svelte");

describe("how many readings ahead run at once (0.158.0)", () => {
  beforeEach(() => {
    readingAhead.atOnce = AT_ONCE_DEFAULT;
    readingAhead.atOnceKnown = false;
  });

  it("offers 1, 2 or 3 as buttons, starting at 2", () => {
    expect(AT_ONCE_CHOICES).toEqual([1, 2, 3]);
    expect(AT_ONCE_DEFAULT).toBe(2);
  });

  it("shows the host's kept choice once it answers", async () => {
    host.atOnce.mockResolvedValueOnce(3);
    expect(await readAtOnce()).toBe(3);
    expect(readingAhead).toMatchObject({ atOnce: 3, atOnceKnown: true });
  });

  it("keeps the default, and shows no buttons, when the host cannot say", async () => {
    host.atOnce.mockResolvedValueOnce(null);
    expect(await readAtOnce()).toBe(2);
    expect(readingAhead.atOnceKnown).toBe(false);
  });

  it("takes the choice the host just kept", () => {
    atOnceChosen(1);
    expect(readingAhead).toMatchObject({ atOnce: 1, atOnceKnown: true });
  });
});
