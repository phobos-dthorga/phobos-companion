/** A note by e-mail (0.246.0; `docs/notes-by-mail.md`), as the host says it stands. Never the password, only whether there is one. */
export interface MailProvider {
  id: string;
  name: string;
  server: string;
  port: number;
  page: string;
}

export interface MailAccount {
  provider: string;
  server: string;
  port: number;
  /** The name the server knows the person by. */
  login: string;
  from: string;
  to: string;
}

/** The hours without a note, in minutes of the day. */
export interface QuietHours {
  on: boolean;
  from: number;
  until: number;
}

export type MailRefusal =
  "login" | "lock" | "unreachable" | "refused" | "password";

export interface NoteMail {
  /** Its row in Going online is on. */
  on: boolean;
  providers: MailProvider[];
  account: MailAccount | null;
  password: boolean;
  /** The system's key store; null where there is none, and then nothing can be set up. */
  store: string | null;
  quiet: QuietHours;
  last: { at: number; count: number } | null;
  refused: { at: number; why: MailRefusal; detail: string } | null;
}
