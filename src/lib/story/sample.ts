import type {
  CommitEvent,
  RunEvent,
  Story,
  StoryEvent,
  StorySession,
  TurnedEvent,
} from "./types";

/** Invented nights, for the tests only. */
export function session(
  key: string,
  first: string,
  last: string,
  spans: [string, string][] = [[first, last]],
): StorySession {
  return {
    key,
    name: `Session ${key}`,
    program: "Claude Code",
    folder: "first-mods",
    first,
    last,
    spans,
    edits: 0,
    landed: 0,
    elsewhere: 0,
    passed: 0,
    failed: 0,
    open: 0,
    turned: 0,
    now: null,
  };
}

export function commit(
  whose: string,
  at: string,
  files: number,
  where: CommitEvent["where"] = "main",
): CommitEvent {
  return {
    kind: "commit",
    at,
    session: whose,
    repository: "first-mods",
    hash: "0123456789abcdef0123456789abcdef01234567",
    short: "0123456",
    subject: "A lamp that lights the path",
    files,
    added: 1,
    removed: 0,
    tags: [],
    where,
  };
}

export function run(
  whose: string,
  at: string,
  minutes: number,
  passed: boolean | null,
  mended: string | null = null,
): RunEvent {
  return {
    kind: "run",
    at,
    began: new Date(Date.parse(at) - minutes * 60_000).toISOString(),
    session: whose,
    repository: "first-mods",
    passed,
    minutes,
    mended,
  };
}

export function turned(whose: string, at: string): TurnedEvent {
  return {
    kind: "turned",
    at,
    session: whose,
    repository: "first-mods",
    what: "question",
  };
}

export function story(
  told: Partial<Story> & {
    from: string;
    to: string;
    events?: StoryEvent[];
  },
): Story {
  const { from, to, ...rest } = told;
  const events = rest.events ?? [];
  const failed = events.filter(
    (event): event is RunEvent =>
      event.kind === "run" && event.passed === false,
  );
  return {
    window: { from, to, why: "away", going: false, after: null, by: "press" },
    nights: [],
    counts: {
      landed: events.filter((e) => e.kind === "commit" && e.where === "main")
        .length,
      elsewhere: events.filter((e) => e.kind === "commit" && e.where !== "main")
        .length,
      passed: events.filter((e) => e.kind === "run" && e.passed).length,
      failed: failed.length,
      mended: failed.filter((event) => event.mended).length,
      turned: events.filter((e) => e.kind === "turned").length,
      sessions: rest.sessions?.length ?? 0,
    },
    sessions: [],
    needs: [],
    repositories: [],
    programs: ["Claude Code"],
    leftOut: 0,
    at: to,
    ...rest,
    events,
  };
}
