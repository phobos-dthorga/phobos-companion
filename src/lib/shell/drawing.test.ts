import { describe, expect, it } from "vitest";
import {
  clamp,
  limb,
  mix,
  n1,
  pathOf,
  scattered,
  seedOf,
  smooth,
  through,
  type Point,
} from "./drawing";

describe("the sums a drawn picture needs", () => {
  it("keeps a number between two others, and goes between them", () => {
    expect([clamp(-1, 0, 5), clamp(9, 0, 5), clamp(3, 0, 5)]).toEqual([
      0, 5, 3,
    ]);
    expect(mix(10, 20, 0.25)).toBe(12.5);
    expect([smooth(0, 1, -1), smooth(0, 1, 0.5), smooth(0, 1, 2)]).toEqual([
      0, 0.5, 1,
    ]);
  });

  it("writes a path of short numbers", () => {
    expect(n1(1.2345)).toBe("1.2");
    const points: Point[] = [
      [0, 0],
      [1.26, 2],
    ];
    expect(pathOf(points)).toBe("M0 0L1.3 2Z");
    expect(pathOf(points, false)).toBe("M0 0L1.3 2");
    expect(pathOf([])).toBe("");
  });

  it("scatters the same way for the same words", () => {
    const take = (words: string) => {
      const next = scattered(words);
      return [next(), next(), next()];
    };
    expect(take("a.ts")).toEqual(take("a.ts"));
    expect(take("a.ts")).not.toEqual(take("b.ts"));
    expect(take("a.ts").every((n) => n >= 0 && n < 1)).toBe(true);
    expect(seedOf("")).toBeGreaterThan(0);
  });

  it("curves through every point it is given, its thickness too", () => {
    const points: [number, number, number][] = [
      [0, 0, 1],
      [10, 5, 2],
      [20, 0, 3],
    ];
    const curve = through(points, 4);
    expect(curve).toHaveLength(9);
    expect([curve[0], curve[4], curve[8]]).toEqual(points);
    expect(through([points[0]!], 4)).toEqual([points[0]]);
  });

  it("gives a line of points a width", () => {
    const outline = limb(
      [
        [0, 0],
        [10, 0],
      ],
      () => 2,
    );
    expect(outline.map(([x, y]) => [x, Math.abs(y)])).toEqual([
      [0, 2],
      [10, 2],
      [10, 2],
      [0, 2],
    ]);
  });
});
