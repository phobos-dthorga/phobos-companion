import { t } from "../i18n/runtime";
import type { AddonRow, EditorRow, Opened } from "./types";

/** An editor's name as the window shows it: the system's own choice in words, the others by their own names. */
export function editorName(row: Pick<EditorRow, "label" | "system">): string {
  return row.system ? t("editors-system") : row.label;
}

/** What a press did, in words: at the line, or only opened where the editor cannot be sent to one. */
export function openedWords(opened: Opened): string {
  const editor =
    opened.editor === "system" ? t("editors-system") : opened.label;
  return opened.atLine
    ? t("editors-opened", { editor, line: opened.line })
    : t("editors-opened-top", { editor, line: opened.line });
}

/** The file's name alone, from a path written with either kind of slash. */
export function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/**
 * The line to open for a frame of a fault's stack, once the frame was matched to a thing of ours: the frame's own line when it is in
 * the thing's file (the stack names the file as it was built, so only its name is compared), else the thing's first line.
 */
export function frameLine(
  frame: { file: string; line: number },
  thing: { file: string | null; line: number | null },
): number {
  const sameFile =
    !!frame.file &&
    !!thing.file &&
    fileName(frame.file).toLowerCase() === fileName(thing.file).toLowerCase();
  return sameFile && frame.line > 0 ? frame.line : (thing.line ?? 1);
}

/**
 * The line a changed file opens at in the editor: the first line the change added, else the first line of its first part, as the
 * file now stands. Null for a file the change removed: there is nothing to open.
 */
export function changedLine(file: {
  change: string;
  hunks: { lines: { kind: string; new: number | null }[] }[];
}): number | null {
  if (file.change === "removed") return null;
  const lines = file.hunks.flatMap((hunk) => hunk.lines);
  const added = lines.find((line) => line.kind === "+" && line.new != null);
  return added?.new ?? lines.find((line) => line.new != null)?.new ?? 1;
}

/** Versions compared number by number, as the host does: 1.198.0 is newer than 1.99.0. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((p) => Number.parseInt(p, 10) || 0);
  const pb = b.split(".").map((p) => Number.parseInt(p, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** The words of an editor's Install button (0.151.0), as a message key; null when it carries no add-on for it. */
export function addonAction(
  row: Pick<AddonRow, "carried" | "installed" | "knowsInstalled">,
): "addons-install" | "addons-update" | "addons-again" | null {
  if (!row.carried) return null;
  if (!row.knowsInstalled || !row.installed) return "addons-install";
  return compareVersions(row.installed, row.carried) < 0
    ? "addons-update"
    : "addons-again";
}
