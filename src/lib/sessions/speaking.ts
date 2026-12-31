import type { Doing, Session } from "./types";

/**
 * Messages left for sessions, as the kit's `messages list` gives them (0.244.0; kit 1.382.0; `docs/starting-and-speaking.md`, CC46 to
 * CC59). Never a word of one: those are read when the person opens it. Nothing here draws or asks.
 */
export type MessageState = "kept" | "shown" | "read" | "takenBack";

export interface Message {
  id: string;
  from: { kind: "person" | "session"; name?: string };
  to: { id: string; name: string };
  kept: string;
  shown: string | null;
  read: string | null;
  takenBack: string | null;
  state: MessageState;
}

export interface Messages {
  messages: Message[];
  unread: { file: string; why: string }[];
  maxLetters: number;
}

/** Why no message can be left for a session: no hook of ours runs in its program, the lines are not set up, or its ID is not known. */
export type Deaf = "program" | "lines" | "id";

export const DEAF_WORDS: Record<Deaf, string> = {
  program: "message-deaf-program",
  lines: "message-deaf-lines",
  id: "message-deaf-id",
};

/** When a session hears of one, by what it is doing. */
export const HEARD_WORDS: Record<Doing, string> = {
  you: "message-heard-you",
  working: "message-heard-step",
  line: "message-heard-step",
  idle: "message-heard-idle",
  off: "message-heard-off",
  unknown: "message-heard-unknown",
};

export const STATE_WORDS: Record<MessageState, string> = {
  kept: "message-state-kept",
  shown: "message-state-shown",
  read: "message-state-read",
  takenBack: "message-state-taken-back",
};

/** The moment its state began. */
export const since = (message: Message): string =>
  message[message.state] ?? message.kept;

/** Whether the person can still take it back: the session was given none of its words. */
export const mayTakeBack = (message: Pick<Message, "state">): boolean =>
  message.state === "kept" || message.state === "shown";

/** Whether some session could be told if the lines were set up. */
export const deafForLines = (sessions: readonly Session[]): boolean =>
  sessions.some((session) => session.deaf === "lines");
