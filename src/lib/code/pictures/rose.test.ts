import { describe, expect, it } from "vitest";
import { TAU, type Point } from "../../shell/drawing";
import { changeModel, type ChangeModel } from "../change";
import type { DiffLine, FileChange, Hunk } from "../types";
import { drawRose, type RoseWindow, type Stage } from "./rose";
import { glassOf, hideAt } from "./roseColours";
import { drawFrieze, standForward, type Frieze } from "./roseFrieze";
import { wordsWide, type Name } from "./roseNames";
import type { Pane, PaneMark } from "./rosePanes";

const hunk = (added: number, removed: number): Hunk => {
  const line = (kind: DiffLine["kind"]): DiffLine => ({
    kind,
    old: 1,
    new: 1,
    text: "",
  });
  return {
    header: "",
    lines: [
      line(" "),
      ...Array.from({ length: removed }, () => line("-")),
      ...Array.from({ length: added }, () => line("+")),
    ],
  };
};

const file = (
  path: string,
  additions: number,
  deletions: number,
  more: Partial<FileChange> = {},
): FileChange => ({
  path,
  oldPath: null,
  change: "changed",
  kind: "code",
  language: "plain",
  binary: false,
  additions,
  deletions,
  hunks: additions + deletions > 0 ? [hunk(additions, deletions)] : [],
  truncated: false,
  ...more,
});

const FOLDERS = [
  "src/engine",
  "docs",
  "src/engine/parts",
  "tests/unit",
  "art/pictures",
  "config",
  "tools/a-folder-with-quite-a-long-name",
  "words",
  "",
];
const KINDS: Partial<FileChange>[] = [
  {},
  {},
  { change: "added" },
  {},
  { change: "removed" },
  { change: "renamed" },
  { binary: true, additions: 0, deletions: 0, hunks: [] },
];

/** A change of so many files, of every sort and size, in as many folders as asked. */
function change(count: number, folders = FOLDERS.length): ChangeModel {
  return changeModel(
    Array.from({ length: count }, (_, i) => {
      const folder = FOLDERS[i % folders]!;
      const added = (i * 37) % 180;
      const removed = i % 3 === 0 ? (i * 11) % 60 : 0;
      const parts = 1 + (i % 6);
      return file(`${folder ? `${folder}/` : ""}f${i}.ts`, added, removed, {
        hunks: Array.from({ length: parts }, () =>
          hunk(Math.ceil(added / parts), Math.ceil(removed / parts)),
        ),
        ...KINDS[i % KINDS.length],
      });
    }),
  );
}

const wordsFor = (model: ChangeModel) => ({
  names: model.groups.map((group) => group.folder || "the top folder"),
  facts: model.groups.map((group) => `${group.files.length} files, +593 −101`),
});
const stage = (width: number, height: number, more: Partial<Stage> = {}) => ({
  width,
  height,
  totalsInLine: false,
  letters: 1,
  ...more,
});
/** As the window has it at 1920 wide. */
const WIDE = stage(1480, 520);
const whole = (model: ChangeModel, room: Stage = WIDE) =>
  drawRose(model, wordsFor(model), room);
const panesOf = (scene: RoseWindow): Pane[] =>
  scene.rose.petals.flatMap((petal) => petal.panes);
const archesOf = (scene: Frieze): Pane[] =>
  scene.arches.map((arch) => arch.pane);

/** Every number anywhere in a picture, and every word that could have come of one gone wrong. */
function faults(scene: unknown): string[] {
  const found: string[] = [];
  const look = (value: unknown) => {
    if (typeof value === "number" && !Number.isFinite(value))
      found.push(String(value));
    if (
      typeof value === "string" &&
      /NaN|Infinity|undefined|e[+-]\d/.test(value)
    )
      found.push(value.slice(0, 80));
    if (value !== null && typeof value === "object")
      Object.values(value).forEach(look);
  };
  look(scene);
  return found;
}

const COUNTS = [1, 2, 3, 9, 40, 71, 300];
const inLine = { totalsInLine: true };
/** From 2560 wide to a narrow window, just before and after the totals go into one line, and with larger words. */
const STAGES: Stage[] = [
  WIDE,
  stage(2050, 560),
  stage(1480, 900),
  stage(1000, 800),
  stage(1000, 400),
  stage(966, 260),
  stage(711, 307),
  stage(528, 307),
  stage(850, 340, inLine),
  stage(668, 340, inLine),
  stage(440, 340, inLine),
  stage(320, 260, inLine),
  stage(1480, 487, { letters: 1.5 }),
  stage(1480, 460, { letters: 2 }),
  stage(966, 340, { letters: 1.5, ...inLine }),
  stage(440, 340, { letters: 2, ...inLine }),
];
const named = ({ width, height, totalsInLine, letters }: Stage) =>
  `${width} by ${height}, words at ${letters}${totalsInLine ? ", totals in a line" : ""}`;
/** Where the page writes its totals, as measured in the program. */
const totalsAt = ({ width, totalsInLine, letters }: Stage) =>
  totalsInLine
    ? {
        left: 0,
        top: 0,
        right: 376 * letters,
        bottom: (width < 376 * letters ? 52 : 38) * letters,
      }
    : {
        left: 0,
        top: 0,
        right: 22 + 150 * letters,
        bottom: 18 + 212 * letters,
      };
const outside = (points: readonly Point[], width: number, height: number) =>
  points.filter(([x, y]) => x < 0 || x > width || y < 0 || y > height).length;

/** The area a path of straight lines goes round. */
function areaIn(d: string): number {
  const points = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(
    ([, x, y]): Point => [Number(x), Number(y)],
  );
  return (
    Math.abs(
      points.reduce((sum, [x, y], i) => {
        const [px, py] = points.at(i - 1)!;
        return sum + px * y - x * py;
      }, 0),
    ) / 2
  );
}

/** For the tests that draw a very long change in every room: a slow computer needs longer than the usual five seconds. */
const LONG = 30_000;

describe("a change as a rose window", () => {
  it(
    "draws every file once and inside the stage, open and folded, whatever the change and the room",
    () => {
      for (const count of COUNTS) {
        const model = change(count);
        const all = model.files.map((one) => one.index);
        for (const room of STAGES) {
          const { width, height } = room;
          const scene = whole(model, room);
          const strip = drawFrieze(model, width, 92);
          for (const [panes, high] of [
            [panesOf(scene), height],
            [archesOf(strip), 92],
          ] as const) {
            const said = `${count} files, ${named(room)}, ${high} high`;
            expect(panes.map((one) => one.index).sort((a, b) => a - b)).toEqual(
              all,
            );
            const wrong = panes.filter(
              (pane) =>
                outside(pane.edge, width, high) > 0 ||
                !(pane.area > 0) ||
                pane.lit.length + pane.dark.length === 0,
            );
            expect(wrong, said).toEqual([]);
          }
          expect(faults(scene)).toEqual([]);
          expect(faults(strip)).toEqual([]);
        }
      }
    },
    LONG,
  );

  it("gives each file of the strip a part of its own to press, side by side", () => {
    for (const count of COUNTS) {
      const { arches } = drawFrieze(change(count), 1480, 92);
      arches.forEach(({ press }, i) => {
        expect(press.width).toBeGreaterThan(0);
        const next = arches[i + 1];
        if (next) expect(press.x + press.width).toBeCloseTo(next.press.x);
      });
      const last = arches.at(-1)!.press;
      // The head has the end of the strip.
      expect(last.x + last.width).toBeLessThan(1480 - 85);
    }
  });

  it("stands the file shown forward, wide enough to see into", () => {
    const model = change(300);
    const strip = drawFrieze(model, 1000, 92);
    for (const { path, index } of model.files) {
      const standing = standForward(model, strip, path)!;
      expect(standing.pane.index).toBe(index);
      expect(standing.width).toBeGreaterThanOrEqual(17);
      expect(outside(standing.pane.edge, 1000, 92)).toBe(0);
    }
    expect(faults(standForward(model, strip, model.files[7]!.path))).toEqual(
      [],
    );
    expect(standForward(model, strip, "not/here.ts")).toBeNull();
    expect(standForward(model, strip, null)).toBeNull();
  });

  it("is the same picture each time for the same change", () => {
    const model = change(40);
    expect(whole(model)).toEqual(whole(change(40)));
    expect(drawFrieze(model, 1480, 92)).toEqual(
      drawFrieze(change(40), 1480, 92),
    );
  });

  it("gives more glass to a file of more lines", () => {
    const lines = [1, 8, 30, 90, 240, 700];
    const model = changeModel(
      lines.map((count, i) => file(`src/f${i}.ts`, count, 0)),
    );
    const byFile = (panes: Pane[]) =>
      [...panes].sort((a, b) => a.index - b.index).map((pane) => pane.area);
    for (const areas of [
      byFile(panesOf(whole(model))),
      byFile(archesOf(drawFrieze(model, 1480, 92))),
    ])
      areas.slice(1).forEach((area, i) => {
        expect(area).toBeGreaterThan(areas[i]!);
      });
  });

  it("leaves dark glass for the lines removed, in their share of the pane", () => {
    const model = changeModel([
      file("src/gained.ts", 80, 0),
      file("src/both.ts", 60, 20),
      file("src/lost.ts", 0, 80),
    ]);
    const panes = panesOf(whole(model));
    const at = (index: number) => panes.find((pane) => pane.index === index)!;
    expect(at(0)).toMatchObject({ dark: [], cracks: "" });
    expect(at(2)).toMatchObject({ lit: [], growth: "" });
    expect([at(1).lit.length, at(1).dark.length]).toEqual([1, 1]);
    expect(at(1).cracks).not.toBe("");
    // One fine line for every ten lines gained.
    expect(at(1).growth.match(/M/g)).toHaveLength(6);

    expect(areaIn(at(1).dark[0]!.d) / at(1).area).toBeCloseTo(0.25, 1);
  });

  it("counts the lines of a long file that were left out of its places", () => {
    // Of 400 gained and 400 lost, only the first 100 gained came with the change.
    const model = changeModel([
      file("src/long.ts", 400, 400, { hunks: [hunk(100, 0)], truncated: true }),
    ]);
    const [pane] = panesOf(whole(model));
    const dark = pane!.dark.reduce((sum, piece) => sum + areaIn(piece.d), 0);
    expect(dark / pane!.area).toBeCloseTo(0.5, 1);
  });

  it("marks what is new, moved, taken away, a picture, or changed in no line", () => {
    const bare = { hunks: [] };
    const model = changeModel([
      file("src/new.ts", 40, 0, { change: "added" }),
      file("src/empty.ts", 0, 0, { change: "added" }),
      file("src/moved.ts", 0, 0, { change: "renamed" }),
      file("src/gone.ts", 0, 30, { change: "removed" }),
      file("src/mode.ts", 0, 0),
      file("src/a.png", 0, 0, { binary: true, ...bare }),
      file("src/b.png", 0, 0, { binary: true, change: "added", ...bare }),
      file("src/c.png", 0, 0, { binary: true, change: "renamed", ...bare }),
      file("src/d.png", 0, 0, { binary: true, change: "removed", ...bare }),
      file("src/plain.ts", 12, 3),
    ]);
    const kinds: PaneMark["kind"][][] = [
      ["new"],
      ["new"],
      ["moved"],
      ["gone"],
      ["still"],
      ["media"],
      ["media", "new"],
      ["media", "moved"],
      ["gone"],
      [],
    ];
    for (const panes of [
      panesOf(whole(model)),
      archesOf(drawFrieze(model, 1480, 92)),
    ])
      for (const pane of panes)
        expect(
          pane.marks.map((mark) => mark.kind),
          pane.path,
        ).toEqual(kinds[pane.index]);
  });

  it(
    "names every folder once, inside the stage, clear of each other, the totals and the rose",
    () => {
      const apart = (a: Name["box"], b: Name["box"]) =>
        a.right <= b.left ||
        b.right <= a.left ||
        a.bottom <= b.top + 0.01 ||
        b.bottom <= a.top + 0.01;
      for (const [folders, count] of [
        [1, 9],
        [2, 9],
        [4, 40],
        [9, 9],
        [9, 71],
      ] as const)
        for (const room of STAGES) {
          const { width, height } = room;
          const model = change(count, folders);
          const said = `${model.groups.length} folders, ${count} files, ${named(room)}`;
          const { names, rose } = whole(model, room);
          expect(names.map((name) => name.group).sort()).toEqual(
            model.groups.map((_, i) => i),
          );
          names.forEach((name, i) => {
            const { box } = name;
            expect(box.left, said).toBeGreaterThanOrEqual(0);
            expect(box.right, said).toBeLessThanOrEqual(width);
            expect(box.top, said).toBeGreaterThanOrEqual(-0.01);
            expect(box.bottom, said).toBeLessThanOrEqual(height);
            for (const words of name.words)
              expect(wordsWide(words, name.size), said).toBeLessThanOrEqual(
                box.right - box.left + 0.01,
              );
            for (const other of names.slice(i + 1))
              expect(apart(box, other.box), said).toBe(true);
            expect(apart(box, totalsAt(room)), said).toBe(true);
            const [cx, cy] = rose.centre;
            const near: Point = [
              Math.min(box.right, Math.max(box.left, cx)),
              Math.min(box.bottom, Math.max(box.top, cy)),
            ];
            expect(
              Math.hypot(near[0] - cx, near[1] - cy),
              said,
            ).toBeGreaterThan(rose.radius * 1.2);
          });
        }
    },
    LONG,
  );

  it("keeps the glass clear of the page's totals", () => {
    for (const count of [1, 9, 71])
      for (const room of STAGES) {
        const { right, bottom } = totalsAt(room);
        for (const pane of panesOf(whole(change(count), room)))
          expect(
            pane.edge.filter(([x, y]) => x < right && y < bottom).length,
            `${count} files, ${named(room)}`,
          ).toBe(0);
      }
  });

  it("draws the names as large as the person has words drawn, where there is room", () => {
    const sizeAt = (letters: number) =>
      whole(change(9, 2), { ...WIDE, letters }).names[0]!.size;
    expect(sizeAt(2)).toBeCloseTo(sizeAt(1) * 2);
  });

  it("sets each folder's petals side by side, and all of them within one round", () => {
    const { rose } = whole(change(71));
    expect(new Set(rose.runs.map((run) => run.group)).size).toBe(7);
    rose.runs.slice(1).forEach((run, i) => {
      expect(run.from).toBeGreaterThan(rose.runs[i]!.to);
    });
    expect(rose.runs.at(-1)!.to - rose.runs[0]!.from).toBeLessThan(TAU);
  });

  it("stands a plate on the dragon's back for each file, beside its pane and clear of the head", () => {
    for (const count of [9, 71]) {
      const { rose, dragon } = whole(change(count));
      expect(dragon.plates).toHaveLength(count);
      for (const petal of rose.petals)
        for (const { path } of petal.panes) {
          const { angle } = dragon.plates.find((one) => one.path === path)!;
          const from = (turn: number) =>
            (((turn + Math.PI / 2) % TAU) + TAU) % TAU;
          expect(from(angle)).toBeGreaterThan(0.7);
          expect(from(angle)).toBeLessThan(TAU - 0.45);
          const near = from(petal.middle);
          if (near > 2 && near < TAU - 2)
            expect(Math.abs(from(angle) - near)).toBeLessThan(petal.angle / 2);
        }
    }
  });

  it("gives each tall window a light for each folder named on its side", () => {
    const model = change(71);
    const { hall, names } = whole(model);
    expect(hall.lancets.map((one) => one.side)).toEqual(["left", "right"]);
    for (const { side, lights } of hall.lancets)
      expect(lights.map((light) => light.group).sort()).toEqual(
        names
          .filter((name) => name.side === side)
          .map((name) => name.group)
          .sort(),
      );
    // No wall is left for them in a small window.
    expect(whole(model, stage(440, 340, inLine)).hall.lancets).toEqual([]);
  });

  it("gives a folder with no lines to count clear glass in its tall window", () => {
    const model = changeModel([
      file("art/a.png", 0, 0, { binary: true, hunks: [] }),
      file("src/a.ts", 30, 4),
    ]);
    const lights = whole(model).hall.lancets.flatMap((one) => one.lights);
    expect(
      lights.map(({ group, clear }) => [model.groups[group]!.folder, clear]),
    ).toEqual(
      expect.arrayContaining([
        ["art", true],
        ["src", false],
      ]),
    );
  });

  it("gives every folder a glass of its own, and the hide a colour all the way along", () => {
    expect(new Set([0, 1, 2, 3, 4, 5, 6].map((one) => glassOf(one))).size).toBe(
      7,
    );
    expect(
      [0, 0.1, 0.5, 0.99, 1]
        .map(hideAt)
        .filter((one) => /NaN|undefined|-\d+%/.test(one)),
    ).toEqual([]);
    expect(hideAt(1)).toContain("var(--deep) 100%");
  });
});
