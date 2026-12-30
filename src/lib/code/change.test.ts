import { describe, expect, it } from "vitest";
import { changeModel, groupsOf, placeChanged } from "./change";
import type { DiffLine, FileChange } from "./types";

const line = (kind: DiffLine["kind"]): DiffLine => ({
  kind,
  old: 1,
  new: 1,
  text: "",
});

const file = (path: string, more: Partial<FileChange> = {}): FileChange => ({
  path,
  oldPath: null,
  change: "changed",
  kind: "code",
  language: "plain",
  binary: false,
  additions: 0,
  deletions: 0,
  hunks: [],
  truncated: false,
  ...more,
});

const many = (folder: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${folder}/f${i}.ts`);

describe("the files of a change gathered by folder", () => {
  it("puts every file in exactly one group, and never makes more groups than there is room for", () => {
    const paths = [
      ...many("src/lib/story", 8),
      ...many("src/lib/sessions", 4),
      ...many("src/lib/shell", 3),
      "src/lib/notes/a.ts",
      "src/lib/navigation/a.ts",
      ...many("docs", 5),
      ...many("guide", 5),
      ...many("src-tauri/src", 2),
      "locales/en.json",
      "package.json",
      "AGENTS.md",
    ];
    for (const limit of [1, 2, 3, 5, 7, 12]) {
      const groups = groupsOf(paths, limit);
      expect(groups.length).toBeLessThanOrEqual(limit);
      expect(groups.flatMap((g) => g.files).sort((a, b) => a - b)).toEqual(
        paths.map((_, i) => i),
      );
    }
  });

  it("names a group by the deepest folder all its files share", () => {
    expect(groupsOf(many("a/b/c", 3))).toEqual([
      { folder: "a/b/c", rest: false, files: [0, 1, 2] },
    ]);
  });

  it("sets the largest folders apart and says which group is what was left", () => {
    const groups = groupsOf(
      [...many("src/a", 6), ...many("src/b", 3), "src/c/x.ts", "src/d/x.ts"],
      3,
    );
    expect(groups.map((g) => [g.folder, g.rest, g.files.length])).toEqual([
      ["src/a", false, 6],
      ["src/b", false, 3],
      ["src", true, 2],
    ]);
  });

  it("keeps all that was left over in one group, however many folders it came from", () => {
    const lone = (folder: string, count: number) =>
      Array.from({ length: count }, (_, i) => `${folder}/d${i}/x.ts`);
    const paths = [
      ...many("src/a", 9),
      ...lone("src", 10),
      ...many("docs/a", 5),
      ...lone("docs", 6),
    ];
    const groups = groupsOf(paths);
    expect(groups.map((g) => [g.folder, g.rest, g.files.length])).toEqual([
      ["", true, 16],
      ["src/a", false, 9],
      ["docs/a", false, 5],
    ]);
    expect(groups.flatMap((g) => g.files)).toHaveLength(paths.length);
  });

  it("never says files of many folders stand in the top one", () => {
    const flat = Array.from({ length: 8 }, (_, i) => `Mod${i}/mod_info.json`);
    for (const paths of [flat, ["README.md", ...flat]]) {
      const groups = groupsOf(paths);
      expect(groups.map((g) => [g.folder, g.rest, g.files.length])).toEqual([
        ["", true, paths.length],
      ]);
    }
  });

  it("keeps files at the repository's own top together, and has nothing to gather from nothing", () => {
    expect(groupsOf(["README.md", "package.json"])).toEqual([
      { folder: "", rest: false, files: [0, 1] },
    ]);
    expect(groupsOf([])).toEqual([]);
  });
});

describe("a change as its picture shows it", () => {
  it("counts each place changed", () => {
    expect(
      placeChanged({
        header: "",
        lines: ["+", "+", "-", " "].map(line as never),
      }),
    ).toEqual({ added: 2, removed: 1, kept: 1 });
  });

  it("keeps each file's own numbers, knows a test, and sums the whole", () => {
    const model = changeModel([
      file("src/boat.ts", { additions: 9, deletions: 2 }),
      file("tests/boat.spec.ts", { additions: 1 }),
      file("art/boat.png", { kind: "other", binary: true, change: "added" }),
    ]);
    expect([model.additions, model.deletions, model.most]).toEqual([10, 2, 11]);
    expect(model.files.map((f) => f.test)).toEqual([false, true, false]);
    expect(model.files[2]).toMatchObject({
      name: "boat.png",
      folder: "art/",
      binary: true,
      change: "added",
    });
    expect(changeModel([]).most).toBe(1);
  });
});
