import type { Doing, Session, TurnedBack } from "./types";

/** What a session is doing, as message keys (written out, so the catalogue check finds each). */
export const DOING_WORDS: Record<Doing, string> = {
  you: "sessions-doing-you",
  working: "sessions-doing-working",
  line: "sessions-doing-line",
  idle: "sessions-doing-idle",
  off: "sessions-doing-off",
  unknown: "sessions-doing-unknown",
};

/** The kit's own words that say no more than the page's do. */
const SAYS_NO_MORE = new Set([
  "waits for your answer",
  "working",
  "waits its turn",
  "finished its turn",
  "not running",
]);

/** What the kit adds to what a session is doing: what it has, why it waits, why nobody can tell; null when nothing. */
export function moreWords(session: Session): string | null {
  return SAYS_NO_MORE.has(session.words) ? null : session.words;
}

/** What was turned back while the person was away. */
export const TURNED_WORDS: Record<TurnedBack["kind"], string> = {
  question: "sessions-turned-question",
  plan: "sessions-turned-plan",
  permission: "sessions-turned-permission",
};
