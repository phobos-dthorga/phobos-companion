import { formatTime } from "../shell/dates";
import type { MailRefusal, NoteMail } from "./types";

/** Any server the person names, beside the providers the host lists. */
export const ANOTHER = "another";
export const NOTE_BY_MAIL = "note-by-mail";

const REFUSALS: Record<MailRefusal, string> = {
  login: "notemail-refused-login",
  lock: "notemail-refused-lock",
  unreachable: "notemail-refused-unreachable",
  refused: "notemail-refused-refused",
  password: "notemail-refused-password",
};

/** Why a note did not go, as a message key. */
export function refusalKey(why: MailRefusal): string {
  return REFUSALS[why] ?? REFUSALS.refused;
}

/** Which of the three steps are done. */
export function stepsDone(status: NoteMail): {
  sends: boolean;
  receives: boolean;
  tried: boolean;
} {
  return {
    sends: status.account !== null && status.password,
    receives: status.account !== null,
    tried: status.last !== null && status.refused === null,
  };
}

/** The times quiet hours are chosen from: each whole hour, and whatever is kept already. */
export function quietChoices(kept: number): number[] {
  const hours = Array.from({ length: 24 }, (_, hour) => hour * 60);
  return hours.includes(kept) ? hours : [...hours, kept].sort((a, b) => a - b);
}

/** "10:00 pm" from minutes of the day. */
export function timeOfDay(minute: number): string {
  return formatTime(new Date(2026, 0, 1, Math.floor(minute / 60), minute % 60));
}
