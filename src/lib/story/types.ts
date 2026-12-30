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

export type StoryEvent =
  CommitEvent | RunEvent | StoppedEvent | TurnedEvent | StopEvent | PcEvent;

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
  | { kind: "waits"; session: string; at: string }
  | { kind: "turned"; count: number; at: string; repositories: string[] }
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
  repositories: {
    name: string;
    root: string;
    commits: number;
    landed: number;
    /** Commits another person made. */
    others: number;
  }[];
  programs: string[];
  leftOut: number;
  at: string;
}
