import type { FailureCode } from "./types";

type FailureWords = { happened: string; next: string };

const FAILURES: Record<FailureCode, FailureWords> = {
  python_missing: {
    happened: "failure-python-missing",
    next: "failure-python-missing-next",
  },
  kit_missing: {
    happened: "failure-kit-missing",
    next: "failure-kit-missing-next",
  },
  tool_failed: {
    happened: "failure-tool-failed",
    next: "failure-tool-failed-next",
  },
  unreadable: {
    happened: "failure-unreadable",
    next: "failure-unreadable-next",
  },
  list_unreadable: {
    happened: "failure-list-unreadable",
    next: "failure-list-unreadable-next",
  },
  refused: {
    happened: "failure-refused",
    next: "failure-refused-next",
  },
  write_failed: {
    happened: "failure-write-failed",
    next: "failure-write-failed-next",
  },
  stopped: {
    happened: "failure-stopped",
    next: "failure-stopped-next",
  },
  took_too_long: {
    happened: "failure-took-too-long",
    next: "failure-took-too-long-next",
  },
};

/** The message keys for a failure: what happened and what to do. An unknown code reads as an unreadable answer. */
export function failureWords(code: string): FailureWords {
  return FAILURES[code as FailureCode] ?? FAILURES.unreadable;
}
