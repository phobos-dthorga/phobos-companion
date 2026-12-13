import type { Segment } from "./inline";

/**
 * A tool's printed lines, put in order for reading (0.174.0; the owner's screen note of 14 Dec 2026, "What the tools said can be
 * improved visually ... across the Companion app too"). Nothing is dropped or reworded: every line the tool printed is shown, in
 * its order, only grouped and marked. The text is never treated as markup.
 *
 * What is read is the shape of a line, so it serves any game's tools: a `--- Name` line starts a part, `Label: value` is a
 * labelled line, a short line with no label is a step of work in progress, and a web address or a path is shown as code. The one
 * thing read from the words themselves is a warning or a failure: the tool kit prints English, so those are found by the English
 * words below. A tool printing another language still reads well, its warnings only go unmarked.
 */

/** How a line stands out: a warning, a failure, or not at all. Always said in words beside the colour. */
export type Mark = "warning" | "failure" | null;

export type ToolLine =
  | { kind: "labelled"; label: string; value: Segment[]; mark: Mark }
  | { kind: "text"; text: Segment[]; mark: Mark }
  | { kind: "steps"; steps: string[] };

export type ToolSection = {
  /** The part's name, from its `--- Name` line; null for the lines before the first one. */
  heading: string | null;
  lines: ToolLine[];
  warnings: number;
  failures: number;
};

export type ToolReading = {
  sections: ToolSection[];
  warnings: number;
  failures: number;
};

const HEADING = /^\s*-{3,}\s*(.+?)\s*-*\s*$/;
const LABELLED = /^([^:]{1,48}):\s+(.+)$/;
const WARNING = /^(warning|caution|note well)\b/i;
const FAILURE = /^(error|failed|failure|refused|could not|cannot)\b/i;
/** A value that is wholly an address or a path: shown as code from end to end, spaces and all. */
const WHOLE_PLACE = /^(https?:\/\/|[A-Za-z]:[\\/]|~[\\/]|\\\\)/;
/** Web addresses inside a sentence. Paths inside a sentence may hold spaces, so they are left as words. */
const ADDRESS = /(https?:\/\/[^\s)]+)/;
const LONGEST_STEP = 6;

function markOf(text: string): Mark {
  if (FAILURE.test(text)) return "failure";
  if (WARNING.test(text)) return "warning";
  return null;
}

function segments(text: string): Segment[] {
  if (WHOLE_PLACE.test(text)) return [{ text, style: "code" }];
  const found: Segment[] = [];
  for (const piece of text.split(ADDRESS)) {
    if (!piece) continue;
    found.push({
      text: piece,
      style: /^https?:\/\//.test(piece) ? "code" : "plain",
    });
  }
  return found;
}

/** A label is a few words naming what follows, never the drive of a path or the start of an address. */
function labelOf(line: string): { label: string; value: string } | null {
  const match = LABELLED.exec(line);
  if (!match) return null;
  const label = match[1].trim();
  if (
    /^[A-Za-z]$/.test(label) ||
    /[\\/]/.test(label) ||
    /^https?$/i.test(label)
  )
    return null;
  if (label.split(/\s+/).length > 5) return null;
  return { label, value: match[2].trim() };
}

/**
 * A step of work going on: a few words with no label, such as "Uploading the files." or "Waiting for Steam…". A line with a number
 * or brackets in it says what came of the work ("Recorded version 1.1.0 (private)."), so it is never a step.
 */
function isStep(line: string): boolean {
  if (line.includes(":") || ADDRESS.test(line) || WHOLE_PLACE.test(line))
    return false;
  if (markOf(line) || /[\d()[\]]/.test(line)) return false;
  const words = line.replace(/(\.{3}|…|\.)$/, "").trim();
  return words.length > 0 && words.split(/\s+/).length <= LONGEST_STEP;
}

/** The lines in parts, each line marked; blank lines are left out, as they say nothing. */
export function readToolLines(lines: string[]): ToolReading {
  const sections: ToolSection[] = [];
  let current: ToolSection = {
    heading: null,
    lines: [],
    warnings: 0,
    failures: 0,
  };
  const close = () => {
    if (current.heading !== null || current.lines.length > 0)
      sections.push(current);
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const heading = HEADING.exec(line);
    if (heading) {
      close();
      current = { heading: heading[1], lines: [], warnings: 0, failures: 0 };
      continue;
    }
    let entry: ToolLine;
    const labelled = labelOf(line);
    if (labelled) {
      entry = {
        kind: "labelled",
        label: labelled.label,
        value: segments(labelled.value),
        mark: markOf(labelled.label),
      };
    } else if (isStep(line)) {
      const last = current.lines.at(-1);
      if (last?.kind === "steps") {
        last.steps.push(line);
      } else {
        current.lines.push({ kind: "steps", steps: [line] });
      }
      continue;
    } else {
      entry = { kind: "text", text: segments(line), mark: markOf(line) };
    }
    if (entry.mark === "warning") current.warnings += 1;
    if (entry.mark === "failure") current.failures += 1;
    current.lines.push(entry);
  }
  close();
  return {
    sections,
    warnings: sections.reduce((sum, section) => sum + section.warnings, 0),
    failures: sections.reduce((sum, section) => sum + section.failures, 0),
  };
}
