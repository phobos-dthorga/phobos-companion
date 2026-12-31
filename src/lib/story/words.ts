import type { Mark } from "./marks";
import { clock, minutesOf, type Words } from "./presentation";
import type { StopWhy, StoryEvent } from "./types";

/** Each mark's words, as message keys (written out, so the catalogue check finds each). */
export const MARK_WORDS: Record<Mark, string> = {
  landed: "story-mark-landed",
  elsewhere: "story-mark-elsewhere",
  passed: "story-mark-passed",
  unknown: "story-mark-unknown",
  mended: "story-mark-mended",
  failed: "story-mark-failed",
  turned: "story-mark-turned",
  stop: "story-mark-stop",
  message: "story-mark-message",
  pc: "story-mark-pc",
};

export const STOP_WORDS: Record<StopWhy, string> = {
  limit: "story-stop-limit",
  offline: "story-stop-offline",
  refused: "story-stop-refused",
  fault: "story-stop-fault",
  model: "story-stop-model",
};

const TURNED: Record<string, string> = {
  question: "story-turned-question",
  plan: "story-turned-plan",
  permission: "story-turned-permission",
};

const WHERE: Record<string, string> = {
  main: "story-where-main",
  branch: "story-where-branch",
  here: "story-where-here",
};

/** One event: a commit's or a landing's own words as `text`, else the catalogue's, and what is said beneath it. */
export function eventWords(event: StoryEvent): {
  text: string | null;
  words: Words;
  more: Words[];
} {
  switch (event.kind) {
    case "commit":
      return {
        text: event.subject,
        words: { key: WHERE[event.where] ?? "story-where-here" },
        more: [
          { key: WHERE[event.where] ?? "story-where-here" },
          { key: "story-files", args: { count: event.files } },
        ],
      };
    case "run":
      return {
        text: null,
        words: {
          key:
            event.passed === false
              ? "story-run-failed"
              : event.passed
                ? "story-run-passed"
                : "story-run-unknown",
          args: { count: minutesOf(event.minutes) },
        },
        more:
          event.passed !== false
            ? []
            : [
                event.mended
                  ? {
                      key: "story-run-mended",
                      args: { at: clock(event.mended, event.at) },
                    }
                  : { key: "story-run-open" },
              ],
      };
    case "stopped":
      return {
        text: event.subject,
        words: { key: "story-landing-stopped", args: { why: event.why } },
        more: [{ key: "story-landing-stopped", args: { why: event.why } }],
      };
    case "message": {
      const read: Words = event.read
        ? {
            key: "story-message-read",
            args: { at: clock(event.read, event.at) },
          }
        : { key: event.shown ? "story-message-shown" : "story-message-kept" };
      return {
        text: null,
        words: {
          key: event.from ? "story-message-left" : "story-message-yours",
          args: { to: event.toName ?? "" },
        },
        more: [read],
      };
    }
    case "turned":
      return {
        text: null,
        words: { key: TURNED[event.what] ?? "story-turned-question" },
        more: [],
      };
    case "stop":
      return {
        text: null,
        words: {
          key: STOP_WORDS[event.why] ?? "story-stop-fault",
          args: { to: event.to ?? "" },
        },
        more:
          event.why === "model"
            ? []
            : [
                event.again
                  ? {
                      key: "story-went-on",
                      args: { at: clock(event.again, event.at) },
                    }
                  : { key: "story-not-on" },
              ],
      };
    default:
      return { text: null, words: { key: "story-pc" }, more: [] };
  }
}
