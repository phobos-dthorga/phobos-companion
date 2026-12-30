/** What an agent session is doing, as the kit's `sessions show` tells it (kit 1.371.0). */
export type Doing = "you" | "working" | "line" | "idle" | "off" | "unknown";

/** The session that has the thing a line is for: the PC's one heavy run. */
export interface Holder {
  by: string;
  /** Minutes since it began; null when a claim typed by hand does not say. */
  minutes: number | null;
  /** How long this command usually takes, once it has passed often enough to say. */
  usual: number | null;
  stuck: boolean;
  /** A claim taken by hand rather than a run: nothing says when it ends. */
  byHand: boolean;
  keptUntil: string | null;
  began: string | null;
  repository: string | null;
  note: string | null;
}

/** One session's place in a line, in the order they will go. */
export interface Waiting {
  /** The place's own ID, which Put next names. */
  id: string;
  place: number;
  by: string;
  /** Why it stands where it does, or why it cannot go yet. */
  why: string;
  /** It cannot go yet, whatever its place. */
  stuck: boolean;
  joinedAt: string | null;
  after: string[];
  lands: string[];
  note: string | null;
  usual: number | null;
  repository: string | null;
  /** The person put it next. */
  marked: boolean;
}

export interface Line {
  what: string;
  holder: Holder | null;
  waiting: Waiting[];
}

/** One heavy run that ended, from the line's own records. */
export interface Run {
  /** Its place's ID in the line, which a check run again after it failed has too. */
  id: string;
  what: string;
  by: string;
  began: string;
  ended: string;
  passed: boolean;
  repository?: string | null;
}

export interface Session {
  name: string;
  /** The names it typed on the board. */
  typed: string[];
  program: string;
  folder: string | null;
  doing: Doing;
  words: string;
  /** Since when it has been doing that, where its program says. */
  since: string | null;
  /** What it holds on the claims board. */
  holds: string[];
  place: number | null;
}

/** One claim on the agent sessions' board. */
export interface Claim {
  what: string;
  by: string;
  /** When, in UTC (ISO). */
  taken: string;
  note?: string;
  hours: number | null;
  /** Held for a day or more: perhaps a session that ended without letting go. */
  old: boolean;
}

/** A piece of finished work on its way to `main` that has not got there. */
export interface Landing {
  id: string;
  by: string;
  repository: string;
  what: string;
  /** What stopped it; null while it goes on. */
  stopped: string | null;
  at: string | null;
}

/** A question, a plan or a permission turned back while the person was away. */
export interface TurnedBack {
  at: string;
  kind: "question" | "plan" | "permission";
  by: string;
  repository: string;
}

export interface Away {
  away: boolean;
  by: "press" | "clock" | null;
  since: string | null;
  /** The minutes without a key that count as away; null for never by the clock. */
  afterMinutes: number | null;
  /** Whether this computer says how long ago a key was pressed. */
  canTell: boolean;
  /** Whether Claude Code's settings name the kit's hook, without which nothing is turned back; null when nobody can say. */
  hook: boolean | null;
  turned: TurnedBack[];
}

/** The Sessions page's answer, which Home's line is from too. */
export interface SessionsAnswer {
  lines: Line[];
  runs: Run[];
  sessions: Session[];
  counts: Record<Doing, number>;
  claims: Claim[];
  landings: Landing[];
  /** No session's own file could be read, so names are those typed on the board. */
  namesOnlyAsTyped: boolean;
  away: Away;
  /** The claims board could not be read whole; `copy` when its last good copy is shown, as of `asOf`. */
  trouble: { why: string; asOf: string | null; copy: boolean } | null;
  lineTrouble: string | null;
  at: string;
}

/** A changed file in a checkout, and whose it is. */
export interface CheckoutFile {
  path: string;
  whose: "one" | "nobody" | "two" | string;
  who: string[];
}

export interface Checkout {
  repository: string;
  refusal?: string;
  main?: string;
  behind?: number | null;
  ahead?: number | null;
  files?: CheckoutFile[];
}

/** What a press did: the kit's own answer, with its reason where it refused. */
export interface Pressed {
  ok: boolean;
  refusal?: string;
  by?: string;
  marked?: boolean;
}
