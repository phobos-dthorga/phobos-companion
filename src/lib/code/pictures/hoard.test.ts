import { describe, expect, it } from "vitest";
import { changeModel, type ChangeModel } from "../change";
import type { DiffLine, FileChange, FileKind } from "../types";
import {
  foldedHoard,
  openHoard,
  type Asked,
  type Mark,
  type PlacedGem,
} from "./hoard";
import { curved, traced } from "./hoardPen";

/**
 * Stages as the window has them: at 2560, 1920 and 1366 wide, beside the list just before it goes above, in a low window, in a narrow
 * one, and with the largest letters.
 */
const STAGES = [
  { width: 2050, height: 720, totalsInLine: false, letters: 1 },
  { width: 1480, height: 520, totalsInLine: false, letters: 1 },
  { width: 1000, height: 400, totalsInLine: false, letters: 1 },
  { width: 967, height: 320, totalsInLine: false, letters: 1 },
  { width: 576, height: 307, totalsInLine: false, letters: 1 },
  { width: 1498, height: 260, totalsInLine: false, letters: 1 },
  { width: 1480, height: 520, totalsInLine: false, letters: 1.75 },
  { width: 967, height: 320, totalsInLine: false, letters: 1.75 },
  { width: 860, height: 340, totalsInLine: true, letters: 1 },
  { width: 440, height: 340, totalsInLine: true, letters: 1.75 },
  { width: 440, height: 340, totalsInLine: true, letters: 1 },
];

const hunk = (added: number, removed: number) => {
  const lines = (kind: DiffLine["kind"], count: number): DiffLine[] =>
    Array.from({ length: count }, () => ({ kind, old: 1, new: 1, text: "" }));
  return {
    header: "",
    lines: [...lines("+", added), ...lines("-", removed), ...lines(" ", 3)],
  };
};

const fileOf = (path: string, more: Partial<FileChange> = {}): FileChange => {
  const { additions = 0, deletions = 0 } = more;
  const half = Math.floor(additions / 2);
  return {
    path,
    oldPath: null,
    change: "changed",
    kind: "code",
    language: "plain",
    binary: false,
    additions,
    deletions,
    hunks: [hunk(half, 0), hunk(additions - half, deletions)],
    truncated: false,
    ...more,
  };
};

const KINDS: FileKind[] = ["code", "data", "words", "other"];
const FOLDERS = [
  "src/lib/shell",
  "src/lib/code/pictures",
  "docs",
  "tests/accessibility",
  "",
  "a-folder-with-a-very-long-name-indeed",
  "guide",
];

/** A change of so many files, of every kind and size, in as many folders as there is room to name. */
const changeOf = (count: number, folders = FOLDERS.length): ChangeModel =>
  changeModel(
    Array.from({ length: count }, (_, i) => {
      const folder = FOLDERS[i < folders ? i : (i * i) % folders]!;
      return fileOf(`${folder ? `${folder}/` : ""}file-${i}.ts`, {
        kind: KINDS[i % 4],
        change: (["changed", "added", "renamed", "removed"] as const)[
          (i * 3) % 7 > 3 ? 0 : i % 4
        ],
        binary: i % 11 === 5,
        additions: (i * 37) % 97,
        deletions: i % 3 ? (i * 13) % 41 : 0,
      });
    }),
  );

const measure = (text: string, size: number) => text.length * size * 0.62;
const askedFor = (model: ChangeModel, stage = STAGES[1]!): Asked => ({
  ...stage,
  model,
  names: model.groups.map((group) =>
    group.rest ? "everywhere else" : group.folder || "the top folder",
  ),
  measure,
});
const strip = (asked: Asked): Asked => ({ ...asked, height: 92 });

/** Every place a path passes, following its steps. */
function placesOf(d: string): [number, number][] {
  const places: [number, number][] = [];
  let [x, y] = [0, 0];
  for (const [, command, rest] of d.matchAll(/([Mlqz])([^Mlqz]*)/g)) {
    const numbers = (rest!.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const step = command === "q" ? 4 : 2;
    for (let i = 0; i < numbers.length; i += step) {
      const [dx, dy] = [numbers[i + step - 2]!, numbers[i + step - 1]!];
      [x, y] = command === "M" ? [dx, dy] : [x + dx, y + dy];
      places.push([x, y]);
    }
  }
  return places;
}

/** The area of every closed shape in a path. */
const areaDrawn = (d: string): number =>
  (d.match(/M[^M]*/g) ?? []).reduce((sum, shape) => {
    const places = placesOf(shape);
    const twice = places.reduce((total, [x, y], i) => {
      const [nx, ny] = places[(i + 1) % places.length]!;
      return total + x * ny - nx * y;
    }, 0);
    return sum + Math.abs(twice) / 2;
  }, 0);

/** The outline of one gem as it stands on the stage. */
function outlineOf({ piece, x, y }: PlacedGem): [number, number][] {
  const places =
    piece.shape === "stone"
      ? placesOf(piece.edge)
      : piece.shape === "setting"
        ? placesOf(piece.outside + piece.claws)
        : ([
            [-piece.size, -piece.size],
            [piece.size, piece.size],
          ] as [number, number][]);
  return places.map(([dx, dy]) => [x + dx, y + dy]);
}

/** Where a star's rays, or the corners of a tag, end. */
function cornersOf(mark: Mark): [number, number][] {
  const d = mark.kind === "star" ? mark.d : mark.tag.card;
  return placesOf(d).map(([dx, dy]) => [mark.x + dx, mark.y + dy]);
}

/** Every text and number anywhere in a scene. */
function* valuesIn(scene: unknown): Generator<string | number> {
  if (typeof scene === "string" || typeof scene === "number") yield scene;
  else if (scene && typeof scene === "object")
    for (const value of Object.values(scene)) yield* valuesIn(value);
}

/** The same changes on every stage, open and folded, drawn once for all the tests that look at them. */
const COUNTS = [1, 2, 9, 40, 71, 300];
const SCENES = COUNTS.flatMap((count) => {
  const model = changeOf(count);
  const chosen = model.files[count >> 1]!;
  // So many files take a while on every stage: the usual one and the smallest say enough.
  const stages = count > 100 ? [STAGES[1]!, STAGES.at(-1)!] : STAGES;
  return stages.map((stage) => {
    const asked = askedFor(model, stage);
    const open = openHoard(asked);
    const folded = foldedHoard(strip(asked), chosen.path);
    return { count, model, stage, chosen, open, folded };
  });
});

describe("the hoard", () => {
  it.each(COUNTS)(
    "draws each of %i files once, inside every stage",
    (count) => {
      for (const scene of SCENES.filter((one) => one.count === count)) {
        const { model, stage, chosen, open, folded } = scene;
        expect(folded.held?.part).toBe(chosen);
        for (const [gems, marks, height] of [
          [open.gems, open.marks, stage.height],
          [[...folded.gems, folded.held!], folded.marks, 92],
        ] as const) {
          const files = gems.map((gem) => gem.part.index);
          expect(files.sort((a, b) => a - b)).toEqual(
            model.files.map((file) => file.index),
          );
          const outside = gems.filter((gem) =>
            outlineOf(gem).some(
              ([x, y]) => x < 0 || x > stage.width || y < 0 || y > height,
            ),
          );
          expect(outside).toEqual([]);
          // Every new or renamed file has its mark, the one in hand too.
          const marked = model.files.filter((file) =>
            ["added", "renamed"].includes(file.change),
          );
          expect(marks).toHaveLength(marked.length);
          const off = marks.filter((mark) =>
            cornersOf(mark).some(
              ([x, y]) => x < 0 || x > stage.width || y < 0 || y > height,
            ),
          );
          expect(off).toEqual([]);
        }
      }
    },
  );

  it("keeps every gem clear of the totals and of its neighbours", () => {
    for (const { stage, open } of SCENES) {
      const under = open.gems.filter((gem) =>
        outlineOf(gem).some(([x, y]) =>
          stage.totalsInLine
            ? y < 34 * stage.letters
            : x < 12 + 160 * stage.letters && y < 10 + 226 * stage.letters,
        ),
      );
      expect(under).toEqual([]);
      const crossed = open.gems.filter((gem, i) =>
        open.gems.some(
          (other, k) =>
            k > i &&
            Math.hypot(gem.x - other.x, gem.y - other.y) <
              gem.close + other.close - 0.1,
        ),
      );
      expect(crossed).toEqual([]);
    }
  });

  it("draws no file larger than one with more lines, wherever it lies", () => {
    for (const { open, folded } of SCENES)
      for (const gems of [open.gems, folded.gems]) {
        const byLines = [...gems].sort((a, b) => a.weight - b.weight);
        const wrong = byLines.filter(
          (gem, i) => i > 0 && gem.size < byLines[i - 1]!.size - 1e-6,
        );
        expect(wrong).toEqual([]);
      }
  });

  it("stands the gem in hand on its own stone, in the light", () => {
    for (const { folded } of SCENES) {
      const { y } = folded.held!;
      const lowest = Math.max(
        ...outlineOf(folded.held!).map((place) => place[1]),
      );
      expect(lowest).toBeGreaterThan(folded.floor - 6);
      expect(y).toBeLessThan(folded.floor);
    }
  });

  it("writes no path that a screen can't read", () => {
    for (const { open, folded } of SCENES)
      for (const value of valuesIn([open, folded])) {
        const good =
          typeof value === "number"
            ? Number.isFinite(value)
            : !/NaN|Infinity|undefined/.test(value);
        if (!good) expect.unreachable(`a path with ${value}`);
      }
  });

  it("draws the same change the same way every time", () => {
    const [one, other] = [askedFor(changeOf(40)), askedFor(changeOf(40))];
    expect(openHoard(one)).toEqual(openHoard(other));
    const path = one.model.files[7]!.path;
    expect(foldedHoard(strip(one), path)).toEqual(
      foldedHoard(strip(other), path),
    );
  });

  it("gives a file with more lines a larger gem, and one line no boulder", () => {
    const lines = [400, 200, 100, 4, 1];
    const model = changeModel(
      lines.map((additions, i) => fileOf(`src/${i}.ts`, { additions })),
    );
    const { gems } = openHoard(askedFor(model));
    const sizes = gems.map((gem) => gem.size);
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect((sizes[0]! / sizes[1]!) ** 2).toBeCloseTo(402 / 202, 1);

    const alone = changeModel([fileOf("src/one.ts", { additions: 1 })]);
    expect(openHoard(askedFor(alone)).gems[0]!.size).toBeLessThan(55);
  });

  it("marks what is new, renamed, taken away or has no lines to count", () => {
    const pieces = (more: Partial<FileChange>) => {
      const model = changeModel([fileOf("src/a.ts", more)]);
      const { gems, marks } = openHoard(askedFor(model));
      const { piece, colour } = gems[0]!;
      const [bright, dark] =
        piece.shape === "stone"
          ? [piece.lit.length > 0, piece.dark.length > 0]
          : [false, false];
      const mark = marks[0]?.kind ?? null;
      return { shape: piece.shape, colour, bright, dark, mark };
    };
    const stone = { shape: "stone", colour: "code", mark: null };
    expect(pieces({ additions: 5 })).toEqual({
      ...stone,
      bright: true,
      dark: false,
    });
    expect(pieces({ deletions: 5 })).toEqual({
      ...stone,
      bright: false,
      dark: true,
    });
    expect(pieces({ additions: 5, deletions: 5, change: "added" })).toEqual({
      ...stone,
      bright: true,
      dark: true,
      mark: "star",
    });
    expect(pieces({ change: "renamed" })).toMatchObject({
      shape: "pearl",
      mark: "tag",
    });
    expect(pieces({ binary: true })).toMatchObject({
      shape: "pearl",
      colour: "other",
    });
    expect(pieces({ deletions: 9, change: "removed" })).toMatchObject({
      shape: "setting",
      colour: "gone",
      mark: null,
    });
  });

  it("parts a large stone at each place its file changed", () => {
    const model = changeModel([
      fileOf("a.ts", { additions: 90, deletions: 9 }),
    ]);
    const { piece } = openHoard(askedFor(model)).gems[0]!;
    if (piece.shape !== "stone") throw new Error("not a stone");
    expect(piece.grooves.match(/M/g)).toHaveLength(2);
    expect(piece.cracks).not.toBe("");
  });

  it("keeps the true share of what was removed where a long file's lines did not all come", () => {
    // Its 600 first lines, all added, are here; the 600 it lost are only counted.
    const model = changeModel([
      fileOf("a.ts", {
        additions: 600,
        deletions: 600,
        hunks: [hunk(400, 0), hunk(200, 0)],
        truncated: true,
      }),
    ]);
    const { piece } = openHoard(askedFor(model)).gems[0]!;
    if (piece.shape !== "stone") throw new Error("not a stone");
    const [lit, dark] = [piece.lit, piece.dark].map((tones) =>
      tones.reduce((sum, { d }) => sum + areaDrawn(d), 0),
    );
    expect(dark! / (lit! + dark!)).toBeCloseTo(0.5, 1);
  });

  it.each([1, 2, 7])("writes %i names that never run into each other", (n) => {
    const model = changeOf(40, n);
    expect(model.groups).toHaveLength(n);
    for (const stage of STAGES) {
      const asked = askedFor(model, stage);
      for (const scene of [openHoard(asked), foldedHoard(strip(asked), null)]) {
        expect(scene.stones).toHaveLength(n);
        let taken = 0;
        for (const { slab, lines } of scene.stones) {
          const half = Math.max(
            0,
            ...lines.map(({ text }) => measure(text, scene.nameSize) / 2),
          );
          expect(slab.x - half).toBeGreaterThanOrEqual(taken);
          taken = slab.x + half;
          expect(taken).toBeLessThanOrEqual(stage.width);
        }
      }
    }
  });

  it("leaves names whole where there is room for them", () => {
    const asked = askedFor(changeOf(40, 5));
    const written = openHoard(asked).stones.map(({ group, lines }) => [
      asked.names[group],
      lines.map(({ text }) => text).join(" "),
    ]);
    for (const [name, text] of written)
      expect(text!.replaceAll("/ ", "/")).toBe(name);
  });
});

describe("the hoard's pen", () => {
  it("writes steps that end where the places are", () => {
    const places: [number, number][] = [
      [10.04, -0.36],
      [10.5, 3],
      [-7.27, 3],
      [0, 0.5],
    ];
    const near = placesOf(traced(places)).flat();
    places.flat().forEach((value, i) => expect(near[i]).toBeCloseTo(value, 0));
    expect(traced(places)).toBe("M10-.4l.5 3.4-17.8 0 7.3-2.5z");
    expect(
      curved(
        [0, 0],
        [
          [
            [5, 5],
            [10, 0],
          ],
        ],
        false,
      ),
    ).toBe("M0 0q5 5 10 0");
    expect(traced([])).toBe("");
  });
});
