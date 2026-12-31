import type { Doing } from "../sessions/types";

/** The stretch of time told: the last time the person was away, or the last hours. */
export interface Window {
  from: string;
  to: string;
  why: "away" | "hours";
  /** Still going: they are away now, or it is the last hours. */
  going: boolean;
  /** Nobody looked for a while before the end: they came back some time after this. */
  after: string | null;
  by: string | null;
  hours?: number;
}

export type Night = Pick<Window, "from" | "to" | "going" | "by" | "after">;

interface Happened {
  at: string;
  /** Whose, by a session's key in this answer; null when nothing says. */
  session: string | null;
  repository: string | null;
}

export interface CommitEvent extends Happened {
  kind: "commit";
  hash: string;
  short: string;
  subject: string;
  files: number;
  added: number;
  removed: number;
  tags: string[];
  /** On main, pushed elsewhere, or on this computer only. */
  where: "main" | "branch" | "here";
}

export interface RunEvent extends Happened {
  kind: "run";
  began: string;
  passed: boolean | null;
  minutes: number;
  /** When a later check of the same session in the same repository passed. */
  mended: string | null;
}

export interface StoppedEvent extends Happened {
  kind: "stopped";
  id: string;
  subject: string;
  why: string;
}

export interface TurnedEvent extends Happened {
  kind: "turned";
  what: "question" | "plan" | "permission";
}

export type StopWhy = "limit" | "offline" | "refused" | "fault" | "model";

export interface StopEvent extends Happened {
  kind: "stop";
  why: StopWhy;
  /** When the session went on; null when it has not. */
  again: string | null;
  times: number;
  /** The model it was moved to. */
  to: string | null;
}

export interface PcEvent extends Happened {
  kind: "pc";
}

/** A message left for a session (kit 1.382.0): whose, for whom, and whether it was read. Never a word of it. */
export interface MessageEvent extends Happened {
  kind: "message";
  /** Who left it, by its key; null when it was the person. */
  from: string | null;
  to: string;
  toName: string | null;
  shown: string | null;
  read: string | null;
}

export type StoryEvent =
  | CommitEvent
  | RunEvent
  | StoppedEvent
  | TurnedEvent
  | StopEvent
  | PcEvent
  | MessageEvent;

export interface StorySession {
  key: string;
  /** Its agent program's own ID of it, where one is known (kit 1.374.1): two sessions may have one name. */
  id?: string | null;
  name: string;
  program: string;
  folder: string | null;
  first: string;
  last: string;
  /** Its stretches of work. */
  spans: [string, string][];
  edits: number;
  landed: number;
  elsewhere: number;
  passed: number;
  failed: number;
  /** Failed checks no later check put right. */
  open: number;
  turned: number;
  now: { doing: Doing; words: string } | null;
}

export type Need =
  /** `session` is null where it did nothing in the time told; its `name` stands beside it since kit 1.374.2. */
  | {
      kind: "waits";
      session: string | null;
      name?: string;
      at: string | null;
    }
  | { kind: "turned"; count: number; at: string; repositories: string[] }
  /** Messages no session has read, and for which sessions (kit 1.382.0). */
  | { kind: "unread"; count: number; at: string; sessions: string[] }
  | {
      kind: "stopped";
      session: string | null;
      at: string;
      repository: string | null;
      subject: string;
      why: string;
    }
  | { kind: "stop"; session: string | null; at: string; why: StopWhy }
  | {
      kind: "failed";
      session: string | null;
      at: string;
      repository: string | null;
    };

/** What one session said last (kit 1.375.0): its last message, and those before it where that is short. Kept nowhere. */
export interface LastWords {
  /** Whether it had finished what it was at. */
  finished: boolean;
  /** Whether only the beginning of a very long message is here. */
  cut: boolean;
  messages: { at: string; text: string }[];
}

export interface Story {
  window: Window;
  nights: Night[];
  counts: {
    landed: number;
    elsewhere: number;
    passed: number;
    failed: number;
    mended: number;
    turned: number;
    sessions: number;
  };
  events: StoryEvent[];
  sessions: StorySession[];
  needs: Need[];
  /** Whether it could be told which sessions wait for an answer now (kit 1.374.2). */
  waitingKnown?: boolean;
  repositories: {
    name: string;
    root: string;
    commits: number;
    landed: number;
    /** Commits another person made. */
    others: number;
  }[];
  /** The entry on the list each repository is under (0.240.0), by its name; one that is on none has no code to open here. */
  games?: Record<string, string>;
  programs: string[];
  leftOut: number;
  at: string;
}
