import { describe, expect, it } from "vitest";
import {
  CANVAS_LIMIT_PX,
  framePaste,
  hideSecrets,
  SECRET_IN_PICTURE,
  overlap,
  viewRatio,
  visiblePart,
  joinParts,
  keepWordsWhole,
  LOADING_MARK,
  MAX_PARTS,
  onSeveralLines,
  paintShapes,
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
  it("lays a plugin's page in from the window's picture at the frame's place in the drawing (0.194.2: the bench came out blank)", () => {
    // The frame shows 200 down the window, the page scrolled 300 down, so it sits 500 down the drawing.
    const onScreen = { left: 300, top: 200, width: 800, height: 600 };
    const seen = visiblePart(onScreen, [
      { left: 0, top: 0, width: 1600, height: 900 },
    ]);
    expect(seen).toEqual(onScreen);
    expect(framePaste(onScreen, seen, { left: 40, top: 500 })).toEqual({
      from: onScreen,
      to: { left: 40, top: 500, width: 800, height: 600 },
      whole: { left: 40, top: 500, width: 800, height: 600 },
    });
  });

  it("takes only the part of a frame the window shows, and crosses through the rest", () => {
    // The window ends 700 down, and the page's own scrolling box cuts it off at 250 across.
    const onScreen = { left: 100, top: 400, width: 800, height: 600 };
    const seen = visiblePart(onScreen, [
      { left: 0, top: 0, width: 1600, height: 700 },
      { left: 250, top: 0, width: 2000, height: 2000 },
    ]);
    expect(seen).toEqual({ left: 250, top: 400, width: 650, height: 300 });
    const paste = framePaste(onScreen, seen, { left: 10, top: 1000 });
    expect(paste.to).toEqual({ left: 160, top: 1000, width: 650, height: 300 });
    expect(paste.whole).toEqual({
      left: 10,
      top: 1000,
      width: 800,
      height: 600,
    });
  });

  it("crosses a frame through whole where the window shows none of it, or there is no picture of the window", () => {
    const onScreen = { left: 0, top: 1200, width: 800, height: 600 };
    expect(
      visiblePart(onScreen, [{ left: 0, top: 0, width: 1600, height: 900 }]),
    ).toBeNull();
    expect(
      overlap(onScreen, { left: 800, top: 1200, width: 10, height: 10 }),
    ).toBeNull();
    expect(framePaste(onScreen, null, { left: 0, top: 0 })).toEqual({
      from: null,
      to: null,
      whole: { left: 0, top: 0, width: 800, height: 600 },
    });
  });

  it("reads the window's picture at the screen's own sharpness (0.194.2: the owner's 2752-wide window at 125%)", () => {
    expect(viewRatio(3440, 2752)).toBe(1.25);
    expect(viewRatio(0, 2752)).toBe(1);
    expect(viewRatio(3440, 0)).toBe(1);
  });

  it("keeps a button's word whole in the picture, then puts its own wrapping back (0.194.1: Build drew as Buil over d)", () => {
    const buttons = [
      { style: { whiteSpace: "" } },
      { style: { whiteSpace: "normal" } },
    ];
    const putBack = keepWordsWhole(buttons, () => false);
    expect(buttons.map((b) => b.style.whiteSpace)).toEqual([
      "nowrap",
      "nowrap",
    ]);
    putBack();
    expect(buttons.map((b) => b.style.whiteSpace)).toEqual(["", "normal"]);
  });

  it("leaves a button whose words wrap on screen to wrap in the picture (0.215.1: a changelog entry ran far past its panel)", () => {
    const short = { long: false, style: { whiteSpace: "" } };
    const entry = { long: true, style: { whiteSpace: "" } };
    const putBack = keepWordsWhole([entry, short], (b) => b.long);
    expect([entry.style.whiteSpace, short.style.whiteSpace]).toEqual([
      "",
      "nowrap",
    ]);
    putBack();
    expect([entry.style.whiteSpace, short.style.whiteSpace]).toEqual(["", ""]);
  });

  it("writes the page's looks onto a drawing's shapes and puts back exactly what each had (0.234.1: every scale came out black)", () => {
    const own = (held: Record<string, [string, string]>) => ({
      held,
      style: {
        getPropertyValue: (name: string) => held[name]?.[0] ?? "",
        getPropertyPriority: (name: string) => held[name]?.[1] ?? "",
        setProperty: (name: string, value: string | null, priority = "") => {
          held[name] = [value ?? "", priority];
        },
        removeProperty: (name: string) => {
          delete held[name];
          return "";
        },
      },
    });
    const plain = own({});
    const styled = own({
      fill: ["red", "important"],
      "--tail": ["green", ""],
    });
    const putBack = paintShapes([plain, styled], () => ({
      getPropertyValue: (name) => (name === "fill" ? "rgb(1, 2, 3)" : ""),
    }));
    expect(plain.held).toEqual({ fill: ["rgb(1, 2, 3)", ""] });
    expect(styled.held.fill[0]).toBe("rgb(1, 2, 3)");
    putBack();
    expect(plain.held).toEqual({});
    expect(styled.held).toEqual({
      fill: ["red", "important"],
      "--tail": ["green", ""],
    });
  });

  it("tells words over several lines from words of two sizes side by side", () => {
    expect(onSeveralLines([])).toBe(false);
    expect(onSeveralLines([{ top: 10, bottom: 30 }])).toBe(false);
    expect(
      onSeveralLines([
        { top: 10, bottom: 34 },
        { top: 15, bottom: 31 },
      ]),
    ).toBe(false);
    expect(
      onSeveralLines([
        { top: 10, bottom: 30 },
        { top: 32, bottom: 52 },
      ]),
    ).toBe(true);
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

  it("covers a value that looks like a key while the picture is drawn, and puts the same nodes back (0.220.0)", () => {
    const words = { data: "sk-sample" };
    const box = {
      childNodes: [words] as unknown[],
      replaceChildren(...nodes: unknown[]) {
        this.childNodes = nodes;
      },
    };
    const page = {
      querySelectorAll: (which: string) =>
        which === "[data-secret]" ? [box] : [],
    } as unknown as ParentNode;
    const putBack = hideSecrets(page);
    expect(box.childNodes).toEqual([SECRET_IN_PICTURE]);
    putBack();
    expect(box.childNodes[0]).toBe(words);
  });
});
