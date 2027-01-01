/**
 * What is worth saying once about the agent sessions, as the kit's `sessions notices` gives it less what the person switched off or put
 * away (0.251.0; kit 1.392.0; `docs/what-next.md`, CC84 to CC95). Nothing here draws or asks, and no notice stops anything.
 */
export type NoticeKind =
  "waits" | "question" | "stoppedTwice" | "long" | "notStarted";

export interface Notice {
  kind: NoticeKind;
  /** Stays the same while its cause does: what Not now remembers. */
  key: string;
  session: string | null;
  name: string;
  at: string | null;
  /** Its figures and names, by kind. */
  facts: {
    question?: string;
    times?: number;
    why?: string;
    repository?: string;
    landing?: string;
  };
}

export interface Notices {
  notices: Notice[];
  /** How many that still stand were put away with Not now. */
  putAway: number;
  /** The kinds switched off in Settings. */
  off: NoticeKind[];
  at: string;
}

/** The kinds in the order they are said, each with its words: its name in Settings, what it says of one, and of several. */
export const KINDS: readonly {
  kind: NoticeKind;
  setting: string;
  how: string;
  one: string;
  many: string;
}[] = [
  {
    kind: "waits",
    setting: "notice-waits",
    how: "notice-waits-how",
    one: "notice-waits-one",
    many: "notice-waits-many",
  },
  {
    kind: "question",
    setting: "notice-question",
    how: "notice-question-how",
    one: "notice-question-one",
    many: "notice-question-many",
  },
  {
    kind: "stoppedTwice",
    setting: "notice-stopped",
    how: "notice-stopped-how",
    one: "notice-stopped-one",
    many: "notice-stopped-many",
  },
  {
    kind: "long",
    setting: "notice-long",
    how: "notice-long-how",
    one: "notice-long-one",
    many: "notice-long-many",
  },
  {
    kind: "notStarted",
    setting: "notice-not-started",
    how: "notice-not-started-how",
    one: "notice-not-started-one",
    many: "notice-not-started-many",
  },
];

/** So many of one kind become one line (CC90). */
export const TOGETHER = 3;

export interface NoticeLine {
  kind: NoticeKind;
  /** The notices it stands for: one, or every one of its kind. */
  of: Notice[];
  key: string;
  args: Record<string, string | number>;
}

/** The lines to say, a kind at a time: one for each notice, or one for all of a kind once there are three. */
export function linesFor(notices: readonly Notice[]): NoticeLine[] {
  return KINDS.flatMap(({ kind, one, many }): NoticeLine[] => {
    const all = notices.filter((notice) => notice.kind === kind);
    if (all.length >= TOGETHER)
      return [{ kind, of: all, key: many, args: { count: all.length } }];
    return all.map((notice) => ({
      kind,
      of: [notice],
      key: one,
      args: {
        name: notice.name,
        times: notice.facts.times ?? 0,
        repository: notice.facts.repository ?? "",
      },
    }));
  });
}

/** The questions left standing, the newest first: an old one was more likely settled elsewhere. */
export const questionsOf = (notices: readonly Notice[]): Notice[] =>
  notices
    .filter((notice) => notice.kind === "question" && notice.facts.question)
    .sort((a, b) => Date.parse(b.at ?? "") - Date.parse(a.at ?? ""));

/**
 * What What next says under Worth knowing: not what stands under Needs you already (CC107), which has the sessions that wait, the questions
 * and the finished work that stopped.
 */
export const besideNeeds = (
  notices: readonly Notice[],
  stopped: readonly string[],
): Notice[] =>
  notices.filter(
    (notice) =>
      notice.kind !== "waits" &&
      notice.kind !== "question" &&
      !(notice.kind === "stoppedTwice" && stopped.includes(notice.name)),
  );
