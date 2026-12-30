import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import type { Point } from "../../shell/drawing";
import { changeModel } from "../change";
import type { DiffLine, FileChange } from "../types";
import type { PictureProps } from "./types";
import { openWing, type OpenWing } from "./wing";
import { foldedWing, raisedStrip } from "./wingFolded";
import type { Strip } from "./wingGlass";
import Wing from "./Wing.svelte";

const lines = (kind: DiffLine["kind"], count: number): DiffLine[] =>
  Array.from({ length: count }, () => ({ kind, old: 1, new: 1, text: "" }));

/** A file of one place changed for each pair of lines added and removed. */
function file(
  path: string,
  places: [added: number, removed: number][] = [[3, 1]],
  more: Partial<FileChange> = {},
): FileChange {
  const sum = (which: 0 | 1) =>
    places.reduce((total, place) => total + place[which], 0);
  return {
    path,
    oldPath: null,
    change: "changed",
    kind: "code",
    language: "plain",
    binary: false,
    additions: sum(0),
    deletions: sum(1),
    hunks: places.map(([added, removed]) => ({
      header: "",
      lines: [
        ...lines(" ", 3),
        ...lines("-", removed),
        ...lines("+", added),
        ...lines(" ", 3),
      ],
    })),
    truncated: false,
    ...more,
  };
}

const FOLDERS = [
  "docs",
  "guide",
  "src/lib/shell",
  "src/lib/code",
  "tests",
  "scripts",
];
/** Files of every size and kind, in as many folders as a change of that many would have. */
const many = (count: number): FileChange[] =>
  Array.from({ length: count }, (_, i) => {
    const folder = i % 9 === 8 ? "" : `${FOLDERS[(i * i) % FOLDERS.length]}/`;
    const places = Array.from(
      { length: 1 + (i % 5) },
      (_, place): [number, number] => [(i * 7 + place) % 40, (i * 3) % 9],
    );
    const kinds: Partial<FileChange>[] = [
      {},
      {},
      { change: "added" },
      {},
      { change: "renamed" },
      {},
      { change: "removed" },
      { binary: true, hunks: [], additions: 0, deletions: 0 },
    ];
    return file(`${folder}file-${i}.ts`, places, kinds[i % kinds.length]);
  });

const COUNTS = [1, 2, 9, 40, 71, 300];
const STAGES: [number, number][] = [
  [1480, 520],
  [2050, 560],
  [1000, 400],
  [966, 321],
  [577, 285],
  [440, 340],
];

const wingOf = (
  files: FileChange[],
  [width, height]: [number, number] = [1480, 520],
): OpenWing => {
  const model = changeModel(files);
  return openWing(
    model,
    model.groups.map((group) => group.folder || "the top folder"),
    width,
    height,
  );
};

const drawn = (files: FileChange[], more: Partial<PictureProps> = {}) => {
  const model = changeModel(files);
  const words = model.groups.map((group) => group.folder || "the top folder");
  return render(Wing, {
    props: {
      model,
      groupNames: words,
      groupFacts: words,
      width: 1480,
      height: more.folded ? 92 : 520,
      folded: false,
      chosen: null,
      over: null,
      onopen: () => {},
      onover: () => {},
      ...more,
    },
  }).body;
};
const filesIn = (html: string) =>
  [...html.matchAll(/data-file="(\d+)"/g)]
    .map((found) => Number(found[1]))
    .sort((a, b) => a - b);

/** Every number written in a path. */
const numbersIn = (d: string) =>
  [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((found) => Number(found[0]));
const pointsIn = (d: string): Point[] => {
  const numbers = numbersIn(d);
  return numbers.flatMap((x, i) => (i % 2 ? [] : [[x, numbers[i + 1]!]]));
};
const areaOf = (points: Point[]) =>
  Math.abs(
    points.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = points[(i + 1) % points.length]!;
      return sum + x * nextY - nextX * y;
    }, 0) / 2,
  );
const inside = (points: Point[], width: number, height: number) =>
  points.every(
    ([x, y]) =>
      x >= -0.05 && y >= -0.05 && x <= width + 0.05 && y <= height + 0.05,
  );
/** Whether a point lies within an outline. */
const within = ([x, y]: Point, outline: Point[]) =>
  outline.reduce((odd, [ax, ay], i) => {
    const [bx, by] = outline.at(i - 1)!;
    const cuts =
      ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay);
    return cuts ? !odd : odd;
  }, false);
const pathsOf = (strip: Strip & { hit: string }) => [
  strip.hit,
  ...strip.lit.map((pane) => pane.d),
  ...strip.broken,
  strip.cracks,
];

/** For the tests that draw a very long change in every room: a slow computer needs longer than the usual five seconds. */
const LONG = 30_000;

describe("a change drawn as a wing", () => {
  it.each(COUNTS)(
    "draws each of %i files once, open and folded",
    (count) => {
      const files = many(count);
      const all = files.map((_, i) => i);
      const open = drawn(files);
      const folded = drawn(files, { folded: true, chosen: files.at(-1)!.path });
      expect(filesIn(open)).toEqual(all);
      expect(filesIn(folded)).toEqual(all);
      expect(open + folded).not.toMatch(/NaN|undefined|Infinity/);
    },
    LONG,
  );

  it.each(COUNTS)(
    "keeps every piece of %i files inside the stage",
    (count) => {
      const files = many(count);
      // What lies outside is gathered and looked at once for each stage: a call of expect for each of many thousand paths is
      // what made this slow.
      const straying = (
        strips: (Strip & { hit: string })[],
        width: number,
        height: number,
      ) =>
        strips
          .flatMap(pathsOf)
          .filter((d) => !inside(pointsIn(d), width, height));
      for (const [width, height] of STAGES) {
        const { strips } = wingOf(files, [width, height]);
        expect(straying(strips, width, height)).toEqual([]);
        const marks = strips.flatMap((strip) =>
          strip.marks.map(({ x, y }): Point => [x, y]),
        );
        expect(inside(marks, width, height)).toBe(true);
        expect(
          strips.filter((strip) => !(areaOf(pointsIn(strip.hit)) > 1)),
        ).toEqual([]);
        const model = changeModel(files);
        for (const { path } of files.filter((_, i) => i % 60 === 0)) {
          const folded = foldedWing(model, width, 92, path);
          const raised = raisedStrip(folded, path)!;
          expect(straying([...folded.strips, raised], width, 92)).toEqual([]);
        }
      }
    },
    LONG,
  );

  it("draws the same change the same way, and another change another way", () => {
    expect(drawn(many(40))).toBe(drawn(many(40)));
    const other = many(40);
    other[3] = file("docs/other.ts");
    expect(drawn(other)).not.toBe(drawn(many(40)));
  });

  it("gives a file of more lines more glass, wherever in its folder it lies", () => {
    const sizes = [1, 4, 16, 60, 240];
    for (const order of [sizes, [...sizes].reverse()]) {
      const files = order.map((size, i) => file(`src/f${i}.ts`, [[size, 0]]));
      const { strips } = wingOf(files);
      const area = (size: number) =>
        areaOf(strips.find((strip) => strip.file.additions === size)!.outline);
      sizes.slice(1).forEach((size, i) => {
        expect(area(size)).toBeGreaterThan(area(sizes[i]!) * 1.2);
      });
      const folded = foldedWing(changeModel(files), 1480, 92, null).strips;
      const wide = (size: number) => {
        const { from, to } = folded.find(
          (strip) => strip.file.additions === size,
        )!;
        return to - from;
      };
      sizes.slice(1).forEach((size, i) => {
        expect(wide(size)).toBeGreaterThan(wide(sizes[i]!) * 1.2);
      });
    }
  });

  it("lights what was added, breaks out what was removed, and says each kind of file with a mark of its own", () => {
    const files = [
      file("src/plain.ts", [[8, 0]]),
      file("src/lost.ts", [[4, 4]]),
      file("src/new.ts", [[9, 0]], { change: "added" }),
      file("src/moved.ts", [], { change: "renamed" }),
      file("src/gone.ts", [[0, 12]], { change: "removed" }),
      file("src/picture.png", [], { binary: true }),
      file("src/still.ts", []),
    ];
    const model = changeModel(files);
    for (const strips of [
      wingOf(files).strips,
      foldedWing(model, 1480, 92, null).strips,
    ]) {
      const strip = (name: string) =>
        strips.find((one) => one.file.name === name)!;
      const marks = (name: string) =>
        strip(name).marks.map((mark) => mark.kind);
      expect(marks("plain.ts")).toEqual([]);
      expect(strip("plain.ts").broken).toEqual([]);
      expect(strip("lost.ts").broken).toHaveLength(1);
      expect(strip("lost.ts").lit).toHaveLength(1);
      expect(strip("lost.ts").cracks).not.toBe("");
      expect(marks("new.ts")).toEqual(["added"]);
      expect(marks("moved.ts")).toEqual(["renamed"]);
      expect(marks("gone.ts")).toEqual(["removed"]);
      expect(strip("gone.ts").lit).toEqual([]);
      expect(marks("picture.png")).toEqual(["binary"]);
      expect(strip("picture.png").lit[0]!.clear).toBe(true);
      expect(strip("still.ts").lit[0]!.clear).toBe(true);
      expect(strip("plain.ts").lit[0]!.clear).toBe(false);
    }
  });

  it("draws one bone for each folder, and names each where there is room", () => {
    const folders = Array.from({ length: 7 }, (_, i) =>
      [0, 1, 2].map((n) => file(`folder-${i}/f${n}.ts`)),
    );
    for (const files of [folders[0]!, folders.flat()]) {
      const { groups } = changeModel(files);
      const wing = wingOf(files);
      expect(wing.skins).toHaveLength(groups.length);
      expect(wing.fingers.filter((finger) => !finger.rib)).toHaveLength(
        groups.length,
      );
      expect(wing.names.map((name) => name.group).sort()).toEqual(
        groups.map((_, i) => i),
      );
    }
  });

  it(
    "keeps the names apart, off the glass, in the stage and clear of the totals",
    () => {
      for (const count of COUNTS)
        for (const [width, height] of STAGES) {
          const { names, strips } = wingOf(many(count), [width, height]);
          expect(names.length).toBeGreaterThan(0);
          const totals = width < 500 ? [width, 40] : [150, 230];
          names.forEach(({ box: [x0, y0, x1, y1] }, i) => {
            expect(x0 >= 0 && y0 >= 0 && x1 <= width && y1 <= height).toBe(
              true,
            );
            expect(x0 < totals[0]! && y0 < totals[1]!).toBe(false);
            const corners: Point[] = [
              [x0, y0],
              [x1, y0],
              [x0, y1],
              [x1, y1],
            ];
            expect(
              strips.filter(({ outline }) =>
                corners.some((corner) => within(corner, outline)),
              ),
            ).toEqual([]);
            for (const { box } of names.slice(i + 1))
              expect(
                x0 < box[2] && x1 > box[0] && y0 < box[3] && y1 > box[1],
              ).toBe(false);
          });
        }
    },
    LONG,
  );

  it("keeps the glass clear of the totals in the corner", () => {
    for (const [width, height] of STAGES) {
      const [right, bottom] = width < 500 ? [width, 40] : [150, 220];
      for (const { outline } of wingOf(many(71), [width, height]).strips)
        expect(outline.some(([x, y]) => x < right! && y < bottom!)).toBe(false);
    }
  });

  it("lights the file pointed at, and slides the one shown out of the folded wing", () => {
    const files = many(9);
    const halos = (html: string) => html.match(/class="halo/g)?.length ?? 0;
    expect(halos(drawn(files))).toBe(0);
    expect(halos(drawn(files, { over: files[4]!.path }))).toBe(2);
    const wing = foldedWing(changeModel(files), 1480, 92, null);
    expect(raisedStrip(wing, null)).toBeNull();
    expect(drawn(files, { folded: true, chosen: files[4]!.path })).toContain(
      'class="raised',
    );
  });

  it("parts the folded wing for the file shown, so it is seen and every other can still be pressed", () => {
    // At 300 files a strip is thinner than any pointer.
    for (const count of COUNTS.filter((one) => one < 300))
      for (const width of [457, 966, 1480]) {
        const files = many(count);
        const model = changeModel(files);
        for (const { path } of files.filter((_, i) => i % 7 === 0)) {
          const wing = foldedWing(model, width, 92, path);
          const raised = raisedStrip(wing, path)!;
          const across = raised.outline.map(([x]) => x);
          expect(Math.max(...across) - Math.min(...across)).toBeGreaterThan(25);
          for (const strip of wing.strips)
            expect(within(strip.place(0.5, 0.5), raised.outline)).toBe(
              strip.file.path === path,
            );
        }
      }
  });

  it("stays a small drawing", () => {
    expect(drawn(many(40)).length).toBeLessThan(300 * 1024);
  });
});
