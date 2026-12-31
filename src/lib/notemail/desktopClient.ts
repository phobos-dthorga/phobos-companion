import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { MailAccount, NoteMail, QuietHours } from "./types";

export type NoteMailRead = { state: "ready"; status: NoteMail } | Failed;
const ready = (status: NoteMail) => ({ state: "ready" as const, status });

export async function readNoteMail(): Promise<NoteMailRead | typeof BROWSER> {
  if (inBrowser()) return BROWSER;
  return ask<NoteMail, NoteMailRead>("note_mail_status", {}, ready);
}

/** Keeps who sends and who receives; a password goes to the system's key store, and an empty one keeps the one there. */
export async function setUpNoteMail(
  account: MailAccount,
  password: string,
): Promise<NoteMailRead> {
  return ask<NoteMail, NoteMailRead>(
    "note_mail_set_up",
    { account, password: password.trim() === "" ? null : password },
    ready,
  );
}

export async function chooseQuietHours(
  quiet: QuietHours,
): Promise<NoteMailRead> {
  return ask<NoteMail, NoteMailRead>("note_mail_quiet", { quiet }, ready);
}

/** Sends one now. A mail server's refusal is an answer too: the status holds it. */
export async function sendNoteNow(): Promise<NoteMailRead> {
  return ask<NoteMail, NoteMailRead>("note_mail_send_now", {}, ready);
}

/** Forgets the password and who sends. */
export async function removeNoteMail(): Promise<NoteMailRead> {
  return ask<NoteMail, NoteMailRead>("note_mail_remove", {}, ready);
}

/** Opens the page where a provider's password is made, in the browser. */
export async function openMailPage(
  provider: string,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("note_mail_page", { provider }, () => ({
    state: "ready",
  }));
}
