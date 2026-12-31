import type { Deaf } from "./speaking";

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
  /** Its agent program's own ID of it; null where only a name was typed (kit 1.382.0). */
  id?: string | null;
  /** Why no message can be left for it; null where one can (kit 1.382.0). */
  deaf?: Deaf | null;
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
  /** Its folder: two repositories may go by one name. */
  root: string;
  refusal?: string;
  main?: string;
  behind?: number | null;
  ahead?: number | null;
  files?: CheckoutFile[];
}

/** One side of a clash: a checkout, a worktree or a kept landing, and whose the file is there. */
export interface ClashSide {
  where: "checkout" | "worktree" | "landing";
  name: string;
  folder: string;
  /** Whether it has commits of its own (kit 1.374.1). */
  ahead?: boolean;
  /** `claim`: it only holds a claim there, and nothing shows a change of its own (kit 1.374.1). */
  who: {
    name: string;
    id: string | null;
    state: string;
    claim?: boolean;
    /** `stands`: nobody noted or claimed the file, and this is the one session running in that folder (kit 1.376.0). It is not told. */
    stands?: boolean;
  }[];
  at: string | null;
}

/** A place where two pieces of unfinished work, or one and `main`, would not join (kit 1.374.0). */
export interface Clash {
  kind: "clash" | "main" | "shared";
  path: string;
  /** Where in the file, in the kit's words; null for one file of two sessions. */
  place: string | null;
  sides: ClashSide[];
  /** Which side changes its work; null where the rules cannot say. */
  changes: number | null;
  why: string;
  /** With main, every file of that piece that would clash. */
  files?: string[];
}

export interface RepositoryClashes {
  repository: string;
  root: string;
  /** How many pieces of unfinished work were tried. */
  pieces: number;
  /** How many nobody touched for seven days, and so left out. */
  old: number;
  clashes: Clash[];
  refusal: string | null;
}

/** The whole answer, and when it was read: this part is not read again each half minute. */
export interface ClashesAnswer {
  repositories: RepositoryClashes[];
  at: string;
}

/** One thing that lets sessions work together, and whether Claude Code's settings have it (kit 1.376.0). */
export interface SetUpPart {
  id: string;
  words: string;
  /** Null where the settings could not be read. */
  set: boolean | null;
}

/** What is set up in Claude Code's settings, and the lines for what is not. */
export interface SetUp {
  /** The settings file. */
  file: string;
  parts: SetUpPart[];
  /** Every hook is turned off there, whichever are written down. */
  off?: boolean;
  lines: string | null;
  /** What every command of the tool kit begins with on this PC (kit 1.377.1). */
  begins?: string;
  /** Words for the person's own CLAUDE.md, with this PC's commands: a claim, and a turn in the line (kit 1.377.0). */
  told?: string;
  /** That file. */
  toldFile?: string;
  /** The same parts as a Claude Code plugin (kit 1.384.0). */
  plugin?: SetUpPlugin;
}

/** The lines for working together, as a plugin of Claude Code's own (0.246.0; `docs/session-plugin.md`). */
export interface SetUpPlugin {
  /** Installed and switched on. */
  on: boolean;
  /** It was told where the Companion is, and that is still there. */
  works: boolean;
  /** Its name, as Claude Code lists it. */
  name: string;
  /** What installs it on this PC; null where the kit runs from somewhere it can't name. */
  command: string | null;
  /** The parts the person also has as lines, so each runs twice. */
  twice: string[];
  /** What takes it out. */
  remove: string;
  /** Its public page. */
  page: string;
}

/** What a press did: the kit's own answer, with its reason where it refused. */
export interface Pressed {
  ok: boolean;
  refusal?: string;
  by?: string;
  marked?: boolean;
}
