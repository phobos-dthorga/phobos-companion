import type { StoryEvent } from "./types";

/** What an event is drawn and listed as. Each has a shape of its own, so no meaning rests on colour alone. */
export type Mark =
  | "landed"
  | "elsewhere"
  | "passed"
  | "unknown"
  | "mended"
  | "failed"
  | "turned"
  | "stop"
  | "message"
  | "pc";

export const STAR =
  "M0 -10C1 -3 3 -1 10 0C3 1 1 3 0 10C-1 3 -3 1 -10 0C-3 -1 -1 -3 0 -10Z";

/** Each mark's shape, about its own middle, ten from middle to edge. */
export const SHAPES: Record<Mark, { fill?: string; line?: string }> = {
  landed: { fill: STAR },
  elsewhere: { line: STAR },
  passed: { fill: "M-10 7C-5 7 -4 -7 0 -7C4 -7 5 7 10 7Z" },
  // A hill with nothing in it: the check ended, and nothing kept how.
  unknown: { line: "M-10 7C-5 7 -4 -7 0 -7C4 -7 5 7 10 7Z" },
  // A ring made whole again, and one still broken in two.
  mended: { line: "M0 -6.5A6.5 6.5 0 1 1 0 6.5A6.5 6.5 0 1 1 0 -6.5Z" },
  failed: {
    line: "M-2.6 -5A6.6 6.6 0 0 0 -2.6 8M2.6 -8A6.6 6.6 0 0 1 2.6 5",
  },
  turned: { fill: "M2 -9A9 9 0 1 0 9 3A7.5 7.5 0 0 1 2 -9Z" },
  stop: {
    fill: "M-3.5 -4C-2.6 1.6 -1.6 2.6 4 3.5C-1.6 4.4 -2.6 5.4 -3.5 11C-4.4 5.4 -5.4 4.4 -11 3.5C-5.4 2.6 -4.4 1.6 -3.5 -4Z",
    line: "M1.5 -1.5L11 -11M4 1L9 -4M-1 -4L4 -9",
  },
  // A rolled letter with its seal.
  message: {
    line: "M-9 -4.5H9V4.5H-9Z",
    fill: "M0 -3A3 3 0 1 1 0 3A3 3 0 1 1 0 -3Z",
  },
  pc: { line: "M0 -9V-1M5 -6.5A8 8 0 1 1 -5 -6.5" },
};

export function markOf(event: StoryEvent): Mark {
  switch (event.kind) {
    case "commit":
      return event.where === "main" ? "landed" : "elsewhere";
    case "run":
      return event.passed === false
        ? event.mended
          ? "mended"
          : "failed"
        : event.passed
          ? "passed"
          : "unknown";
    case "turned":
      return "turned";
    case "message":
      return "message";
    case "pc":
      return "pc";
    default:
      return "stop";
  }
}
