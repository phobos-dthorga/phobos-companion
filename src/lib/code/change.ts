import { isTest, pathParts } from "./presentation";
import type { FileChange, FileKind, Hunk } from "./types";

/**
 * A change to the code as its picture shows it (0.239.0): every file with its places changed, gathered by folder. Numbers and names
 * only, so the picture's geometry can be tested without a screen.
 */

/** One place in a file that changed: how many lines it gained and lost, and how many around them stayed. */
export type PlaceChanged = { added: number; removed: number; kept: number };

export type FilePart = {
  /** Its place in the commit's own list of files. */
  index: number;
  path: string;
  name: string;
  folder: string;
  kind: FileKind;
  change: FileChange["change"];
  binary: boolean;
  test: boolean;
  additions: number;
  deletions: number;
  places: PlaceChanged[];
};

/** Files of one folder, or of the folders gathered with it. */
export type FolderGroup = {
  /** The folder all of them are in, with no slash at its end; empty for the repository's own top. */
  folder: string;
  /** Set where this group is what was left over once its larger neighbours were set apart. */
  rest: boolean;
  files: number[];
};

export type ChangeModel = {
  files: FilePart[];
  groups: FolderGroup[];
  additions: number;
  deletions: number;
  /** The most lines any one file gained and lost together; at least 1. */
  most: number;
};

/** The most groups a picture has room to name. */
export const GROUPS_AT_MOST = 7;

export function placeChanged(hunk: Hunk): PlaceChanged {
  const count = (kind: string) =>
    hunk.lines.filter((line) => line.kind === kind).length;
  return { added: count("+"), removed: count("-"), kept: count(" ") };
}

/** A path's folder, no deeper than `depth` names. */
function folderAt(path: string, depth: number): string {
  return path.split("/").slice(0, -1).slice(0, depth).join("/");
}

type Growing = FolderGroup & { depth: number; done: boolean };

/**
 * The files gathered by folder into at most `limit` groups: the group with most files is parted one folder deeper, over and over,
 * until there is no more room. Where parting it would make too many, its largest folders are set apart and the rest stay together.
 * Every file is in exactly one group; the largest group comes first, and files keep their paths' order. What was left over is one
 * group, wherever it came from, so its name ("everywhere else") is true of it.
 */
export function groupsOf(
  paths: readonly string[],
  limit = GROUPS_AT_MOST,
): FolderGroup[] {
  if (paths.length === 0) return [];
  let groups: Growing[] = [
    {
      folder: "",
      rest: false,
      files: paths.map((_, i) => i),
      depth: 0,
      done: false,
    },
  ];
  for (;;) {
    const next = groups
      .filter((group) => !group.done && group.files.length > 1)
      .sort((a, b) => b.files.length - a.files.length)[0];
    if (!next) break;
    const parted = new Map<string, number[]>();
    for (const file of next.files) {
      const folder = folderAt(paths[file]!, next.depth + 1);
      parted.set(folder, [...(parted.get(folder) ?? []), file]);
    }
    if (parted.size === 1) {
      const [folder] = parted.keys();
      if (folder === next.folder) next.done = true;
      else {
        next.folder = folder!;
        next.depth++;
      }
      continue;
    }
    const others = groups.filter((group) => group !== next);
    const room = limit - others.length;
    const bySize = [...parted].sort((a, b) => b[1].length - a[1].length);
    const apart = parted.size <= room ? bySize : bySize.slice(0, room - 1);
    // Setting a lone file apart from a crowd says nothing about where the change was.
    const worth =
      parted.size <= room ? apart : apart.filter(([, f]) => f.length > 1);
    if (room < 2 || worth.length === 0) {
      // Files of many folders with none in common do not stand in the top one.
      if (next.folder === "") next.rest = true;
      next.done = true;
      continue;
    }
    const left = bySize
      .filter((one) => !worth.includes(one))
      .flatMap(([, files]) => files);
    groups = [
      ...others,
      ...worth.map(([folder, files]) => ({
        folder,
        rest: false,
        files,
        depth: next.depth + 1,
        done: folder === next.folder,
      })),
      ...(left.length > 0
        ? [{ ...next, rest: true, files: left, done: true }]
        : []),
    ];
  }
  const left = groups.filter((group) => group.rest);
  if (left.length > 1)
    groups = [
      ...groups.filter((group) => !group.rest),
      { ...left[0]!, folder: "", files: left.flatMap((group) => group.files) },
    ];
  return groups
    .map(({ folder, rest, files }) => ({
      folder,
      rest,
      files: files.sort((a, b) => (paths[a]! < paths[b]! ? -1 : 1)),
    }))
    .sort(
      (a, b) =>
        b.files.length - a.files.length || (a.folder < b.folder ? -1 : 1),
    );
}

export function changeModel(files: readonly FileChange[]): ChangeModel {
  const parts = files.map((file, index) => {
    const { folder, name } = pathParts(file.path);
    return {
      index,
      path: file.path,
      name,
      folder,
      kind: file.kind,
      change: file.change,
      binary: file.binary,
      test: isTest(file.path),
      additions: file.additions,
      deletions: file.deletions,
      places: file.hunks.map(placeChanged),
    };
  });
  const sum = (of: (part: FilePart) => number) =>
    parts.reduce((total, part) => total + of(part), 0);
  return {
    files: parts,
    groups: groupsOf(parts.map((part) => part.path)),
    additions: sum((part) => part.additions),
    deletions: sum((part) => part.deletions),
    most: Math.max(1, ...parts.map((part) => part.additions + part.deletions)),
  };
}
