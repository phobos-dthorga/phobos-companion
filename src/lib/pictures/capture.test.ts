import { describe, expect, it } from "vitest";
import {
  CANVAS_LIMIT_PX,
  joinParts,
  keepButtonWordsWhole,
  LOADING_MARK,
  MAX_PARTS,
  PART_MIN_PX,
  partScale,
  pictureSlices,
  pictureName,
  problemText,
  UNREADABLE_PICTURE,
  pictureScale,
  SETTLED_LOOKS,
  settledLooks,
  stillLoading,
} from "./capture";

describe("pictures of a page", () => {
  it("keeps a button's word whole in the picture, then puts its own wrapping back (0.194.1: Build drew as Buil over d)", () => {
    const buttons = [
      { style: { whiteSpace: "" } },
      { style: { whiteSpace: "normal" } },
    ];
    const putBack = keepButtonWordsWhole(buttons);
    expect(buttons.map((b) => b.style.whiteSpace)).toEqual([
      "nowrap",
      "nowrap",
    ]);
    putBack();
    expect(buttons.map((b) => b.style.whiteSpace)).toEqual(["", "normal"]);
  });

  it("says a picture that would not load in words, never as [object Event]", () => {
    expect(problemText(new Event("error"), "a picture could not be read")).toBe(
      "a picture could not be read",
    );
    expect(problemText(new Error("the page could not be drawn"), "x")).toBe(
      "the page could not be drawn",
    );
    expect(problemText("refused", "x")).toBe("refused");
  });

  it("marks a picture it cannot read with a crossed box, drawn from data the policy always allows", () => {
    expect(UNREADABLE_PICTURE.startsWith("data:image/svg+xml;base64,")).toBe(
      true,
    );
    expect(atob(UNREADABLE_PICTURE.split(",")[1])).toContain("<path");
  });

  it("names a picture by game, page and when, so pictures sort by when they were taken", () => {
    expect(
      pictureName("RimWorld", "Make-up", new Date(2026, 10, 19, 8, 5, 9)),
    ).toBe("RimWorld Make-up 2026-11-19 08.05.09");
    expect(pictureName("", "Home", new Date(2026, 0, 2, 13, 0, 0))).toBe(
      "Home 2026-01-02 13.00.00",
    );
  });

  it("draws at the screen's sharpness, never past twice", () => {
    expect(pictureScale(1)).toBe(1);
    expect(pictureScale(1.5)).toBe(1.5);
    expect(pictureScale(3)).toBe(2);
    expect(pictureScale(0)).toBe(1);
  });

  it("waits while the page shows a bar or a placeholder, and until it has stayed loaded for two looks", () => {
    const loading = {
      querySelector: (s: string) => (s === LOADING_MARK ? {} : null),
    };
    const loaded = { querySelector: () => null };
    expect(stillLoading(loading)).toBe(true);
    expect(stillLoading(loaded)).toBe(false);
    let looks = settledLooks(0, false);
    expect(looks).toBeLessThan(SETTLED_LOOKS);
    looks = settledLooks(looks, true);
    expect(looks).toBe(0);
    looks = settledLooks(settledLooks(looks, false), false);
    expect(looks).toBe(SETTLED_LOOKS);
  });

  it("keeps a short page in one picture, as before parts (0.187.0)", () => {
    expect(pictureSlices(800, 1600, 2)).toEqual([{ top: 0, height: 800 }]);
    expect(pictureSlices(1600, 1600, 2)).toEqual([{ top: 0, height: 1600 }]);
  });

  it("cuts a long page into even parts about as tall as it is wide, top to bottom, none lost", () => {
    // The owner's Mods page (15 Dec 2026): about 8,000 pixels of page, 1,370 wide.
    const slices = pictureSlices(8062, 1370, 2);
    expect(slices).toHaveLength(6);
    expect(slices[0].top).toBe(0);
    for (let i = 1; i < slices.length; i++)
      expect(slices[i].top).toBe(slices[i - 1].top + slices[i - 1].height);
    const last = slices[slices.length - 1];
    expect(last.top + last.height).toBe(8062);
    const heights = slices.map((slice) => slice.height);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(
      slices.length,
    );
  });

  it("never cuts a part much shorter than its least, nor into more than its most", () => {
    for (const height of [1400, 2000, 2700, 5000, 9999]) {
      const slices = pictureSlices(height, 400, 1);
      expect(slices.every((s) => s.height >= (PART_MIN_PX * 2) / 3)).toBe(true);
      expect(slices.every((s) => s.height <= PART_MIN_PX * 1.5)).toBe(true);
    }
    expect(pictureSlices(2000, 400, 1)).toHaveLength(2);
    expect(pictureSlices(10_000_000, 1000, 1)).toHaveLength(MAX_PARTS);
  });

  it("keeps every part inside the canvas limit, lowering the sharpness only for a page too wide", () => {
    expect(partScale(2, 1600, 1600)).toBe(2);
    expect(partScale(2, 12000, 1600) * 12000).toBeLessThanOrEqual(
      CANVAS_LIMIT_PX,
    );
    const slices = pictureSlices(60_000, 20_000, 2);
    const tallest = Math.max(...slices.map((s) => s.height));
    expect(tallest * partScale(2, 20_000, tallest)).toBeLessThanOrEqual(
      CANVAS_LIMIT_PX,
    );
  });

  it("sends parts as one body with their sizes, for the host to split", () => {
    const joined = joinParts([
      new Uint8Array([1, 2]),
      new Uint8Array([3]),
      new Uint8Array([4, 5, 6]),
    ]);
    expect([...joined.body]).toEqual([1, 2, 3, 4, 5, 6]);
    expect(joined.sizes).toBe("2,1,3");
  });
});
