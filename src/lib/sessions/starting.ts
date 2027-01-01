import type { SessionWay } from "../notes/notes";

/**
 * Handoffs that wait to be started, as the kit's `design-progress queue-page` and `queue-beside` give them (0.244.0; kit 1.382.0;
 * `docs/starting-and-speaking.md`, CC37 to CC45). Nothing here draws or asks.
 */
export interface Handoff {
  id: string;
  /** The repository its session is to work in. */
  repository: string;
  name: string;
  mode: string;
  own: boolean;
  queued: string;
  queuedBy: string;
  /** What next put it there by itself, at the level that prepares (0.252.0). */
  prepared?: boolean;
  /** Its project's folder on this computer; null where nothing here says. */
  folder: string | null;
  /** When it was last opened from here, and nobody has taken it. */
  opened: { time: string } | null;
  /** What its session is given. */
  give: string;
}

/** Which window a handoff opens in, by the person's own setting. */
export type OpensIn = "project" | "front" | "both";

export interface Queue {
  handoffs: Handoff[];
  projects: { name: string; root: string }[];
  opensIn: OpensIn;
  unread: { file: string; why: string }[];
  maxName: number;
  maxWords: number;
  /** Where a press can open one. */
  way: SessionWay;
}

/** What one shares with another: files both change, one that comes after it, or one that waits for it. */
export interface Shared {
  kind: string;
  with: string;
  /** The other's own handoff, where it is in the queue. */
  handoff: string | null;
  /** Who has the other one, where a session took it. */
  taken: string | null;
  words: string;
}

export interface Beside {
  id: string;
  /** Why nobody can tell. */
  unknown: "own" | "unplanned" | "noTouches" | null;
  clashes: Shared[];
  /** What it needs and another session holds, in the kit's words. */
  held: string[];
}

export interface Opened {
  editor: string;
  /** Its project's own window was brought to the front first. */
  ownWindow: boolean;
}

/** What a press the kit may refuse answered. */
export interface Said {
  ok: boolean;
  refusal?: string;
}

/** Who saved one from this program: the person, so the page says "you". */
export const COMPANION = "D'thorga Companion";
/** One nobody took in so long is said to be so. */
export const LONG_OPEN_MS = 24 * 60 * 60 * 1000;

export const longOpen = (
  handoff: Pick<Handoff, "opened">,
  now: Date,
): boolean =>
  handoff.opened !== null &&
  now.getTime() - Date.parse(handoff.opened.time) >= LONG_OPEN_MS;

/** The buttons a handoff has: its project's own window, the one in front, or both. */
export function windowsOf(opensIn: OpensIn): readonly ("own" | "front")[] {
  if (opensIn === "both") return ["own", "front"];
  return opensIn === "front" ? ["front"] : ["own"];
}

/** One sentence on what it shares with another, as a message key and what goes into it. The other goes by its name where it waits here too. */
export function sharedWords(
  shared: Shared,
  waiting: readonly Pick<Handoff, "id" | "name">[] = [],
): {
  key: string;
  args: Record<string, string>;
} {
  const other = waiting.find((one) => one.id === shared.handoff);
  const args = { with: other?.name ?? shared.with, words: shared.words };
  switch (shared.kind) {
    case "after":
      return { key: "handoff-beside-after", args };
    case "waitsForIt":
      return { key: "handoff-beside-before", args };
    default:
      return { key: "handoff-beside-files", args };
  }
}

export const UNKNOWN_WORDS: Record<string, string> = {
  own: "handoff-beside-own",
  unplanned: "handoff-beside-unplanned",
  noTouches: "handoff-beside-no-files",
};
