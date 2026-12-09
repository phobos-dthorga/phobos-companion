import { describe, expect, it } from "vitest";
import {
  DEFAULT_SIZE,
  TEXT_SIZES,
  applyTextSize,
  scaledPx,
  sizeFrom,
  textScale,
} from "./textSize";

const root = () =>
  ({ dataset: {}, style: { fontSize: "" } }) as unknown as HTMLElement;

describe("how big the words are", () => {
  it("is 100% unless storage holds another size", () => {
    expect(DEFAULT_SIZE).toBe(100);
    expect(sizeFrom(null)).toBe(100);
    expect(sizeFrom("300")).toBe(100);
    expect(sizeFrom("huge")).toBe(100);
    expect(sizeFrom("150")).toBe(150);
  });

  it("runs from 100 to 200% in round steps", () => {
    expect(TEXT_SIZES).toEqual([100, 125, 150, 175, 200]);
  });

  it("is the root's font size, and none at all at 100%", () => {
    const page = root();
    applyTextSize(175, page);
    expect(page.style.fontSize).toBe("175%");
    expect(textScale(page)).toBe(1.75);
    applyTextSize(100, page);
    expect(page.style.fontSize).toBe("");
    expect(textScale(page)).toBe(1);
  });

  it("scales what draws its own words, to whole pixels", () => {
    expect(scaledPx(13, 1)).toBe(13);
    expect(scaledPx(13, 1.25)).toBe(16);
    expect(scaledPx(13, 2)).toBe(26);
  });
});
