import { timeWords } from "../shell/dates";
import type {
  Checkout,
  Doing,
  Line,
  Run,
  Session,
  SessionsAnswer,
  TurnedBack,
  Waiting,
} from "./types";

/** Words from the catalogue, and what goes into them. */
export type Words = { key: string; args?: Record<string, string | number> };

/** The thing nearly every session waits for, whose day the picture shows. */
export const HEAVY_RUN = "PC heavy run";
/** The picture holds the last minutes of running, never more runs than can be told apart (SC50). */
export const SHOWN_MINUTES = 75;
export const SHOWN_RUNS = 10;
/** What was turned back is said on Home for a day, then only by the tool kit. */
const TOLD_FOR_MS = 24 * 60 * 60 * 1000;
const MINUTE = 60_000;

/** The order sessions are listed in: who needs the person comes first. */
export const DOINGS: readonly Doing[] = [
  "you",
  "working",
  "line",
  "idle",
  "off",
  "unknown",
];

export function doingFrom(text: string | undefined): Doing | null {
  return DOINGS.find((one) => one === text) ?? null;
}

const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);

/** The line for the PC, and the others. An empty line for the PC when nobody has it or waits. */
export function linesOf(answer: Pick<SessionsAnswer, "lines">): {
  main: Line;
  others: Line[];
} {
  const main = answer.lines.find((line) => line.what === HEAVY_RUN);
  return {
    main: main ?? { what: HEAVY_RUN, holder: null, waiting: [] },
    others: answer.lines.filter((line) => line !== main),
  };
}

/** One finished run as a stretch of the dragon's body. */
export interface Stretch {
  id: string;
  by: string;
  began: string;
  minutes: number;
  passed: boolean;
  /** Where it lies along the body, from the tail (0) to the head (1): its share of the minutes shown. */
  from: number;
  to: number;
}

function sameDay(one: number, other: Date): boolean {
  return new Date(one).toDateString() === other.toDateString();
}

/**
 * Today's last runs as stretches of the body, oldest at the tail (SC50): up to 75 minutes of running and ten runs. Each is as long as
 * its minutes, never the clock, so a quiet hour takes no room. No run today: none, and the dragon sleeps.
 */
export function stretches(
  runs: readonly Run[],
  now: Date,
  what = HEAVY_RUN,
): Stretch[] {
  const shown: Omit<Stretch, "from" | "to">[] = [];
  let sum = 0;
  const today = runs
    .filter((run) => run.what === what && sameDay(time(run.ended), now))
    .sort((a, b) => time(b.ended) - time(a.ended));
  for (const run of today) {
    const minutes = Math.max(0, (time(run.ended) - time(run.began)) / MINUTE);
    if (
      shown.length === SHOWN_RUNS ||
      (shown.length > 0 && sum + minutes > SHOWN_MINUTES)
    )
      break;
    sum += minutes;
    shown.push({
      // A check run again from the same place in line keeps that place's ID, so its start is part of what it is known by.
      id: `${run.id} ${run.began}`,
      by: run.by,
      began: run.began,
      minutes,
      passed: run.passed,
    });
  }
  const part = (minutes: number) =>
    sum > 0 ? minutes / sum : 1 / shown.length;
  let at = 0;
  return shown.reverse().map((run) => {
    const from = at;
    at += part(run.minutes);
    return { ...run, from, to: at };
  });
}

/** A line as it is at this moment: the run going on is as old as the clock says, not as old as when it was read. */
export function live(line: Line, now: Date): Line {
  const began = time(line.holder?.began);
  return line.holder && !Number.isNaN(began)
    ? {
        ...line,
        holder: {
          ...line.holder,
          minutes: Math.max(0, (now.getTime() - began) / MINUTE),
        },
      }
    : line;
}

/** The sessions, each with a key of its own: two may bear the same name, and a list with one key twice would not draw at all. */
export function keyed(
  sessions: readonly Session[],
): { key: string; session: Session }[] {
  const seen = new Map<string, number>();
  return sessions.map((session) => {
    const name = [session.name, ...session.typed].join(" ");
    const times = (seen.get(name) ?? 0) + 1;
    seen.set(name, times);
    return { key: `${name} ${times}`, session };
  });
}

/** How far the run going on is, of its usual time; null when that is not known, false when nothing runs. */
export function share({ holder }: Line): number | null | false {
  if (!holder) return false;
  return holder.usual && holder.minutes !== null
    ? holder.minutes / holder.usual
    : null;
}

/** The middle of the minutes given: a guess for a run whose own usual time is not known yet. */
export function middle(minutes: readonly number[]): number | null {
  if (minutes.length === 0) return null;
  const sorted = [...minutes].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[half]!
    : (sorted[half - 1]! + sorted[half]!) / 2;
}

/** When one waiting session will have its turn, as well as it can be told. */
export interface Turn {
  waiting: Waiting;
  /** Null: it cannot go yet, or nothing says how long those before it take. */
  at: Date | null;
  /** How long it will take. */
  minutes: number | null;
  /** Its own usual time is not known, so `minutes` is the middle of today's runs that passed. */
  guessed: boolean;
}

/** Who goes when: each starts as the one before it is done. */
export function turns(line: Line, runs: readonly Stretch[], now: Date): Turn[] {
  const guess = middle(runs.filter((r) => r.passed).map((r) => r.minutes));
  const { holder } = line;
  let at: number | null = now.getTime();
  if (holder) {
    const takes = holder.usual ?? guess;
    at =
      holder.byHand || takes === null || holder.minutes === null
        ? null
        : at + Math.max(0, takes - holder.minutes) * MINUTE;
  }
  return line.waiting.map((waiting) => {
    const minutes = waiting.usual ?? guess;
    const guessed = waiting.usual === null && minutes !== null;
    if (waiting.stuck) return { waiting, at: null, minutes, guessed };
    const starts = at === null ? null : new Date(at);
    at = at === null || minutes === null ? null : at + minutes * MINUTE;
    return { waiting, at: starts, minutes, guessed };
  });
}

/** The page's answer in sentences: who has the PC, how many wait, and who goes next, when. */
export function answerWords(line: Line, order: readonly Turn[]): Words[] {
  const next = order.find((turn) => !turn.waiting.stuck);
  const words: Words[] = [
    line.holder
      ? { key: "sessions-has", args: { who: line.holder.by } }
      : { key: "sessions-free" },
    line.waiting.length > 0
      ? { key: "sessions-wait", args: { count: line.waiting.length } }
      : { key: "sessions-nobody-waits" },
  ];
  if (next)
    words.push(
      line.holder && next.at
        ? {
            key: "sessions-next-at",
            args: {
              who: next.waiting.by,
              at: timeWords(next.at.toISOString()),
            },
          }
        : { key: "sessions-next", args: { who: next.waiting.by } },
    );
  else if (line.waiting.length > 0) words.push({ key: "sessions-none-can" });
  return words;
}

/** Each thing a session may be doing, in the order the first sentence tells them, as message keys. */
const STANDS: [Doing, string][] = [
  ["you", "sessions-stand-you"],
  ["working", "sessions-stand-working"],
  ["idle", "sessions-stand-idle"],
  ["unknown", "sessions-stand-unknown"],
];

/**
 * Whether nobody uses the line for the PC (0.240.0): none has it, none waits, and no run of the last week is kept. Then the page speaks
 * of the sessions, and the line is folded to a sentence: a person whose sessions run no long checks never meets it.
 */
export function lineUnused(
  answer: Pick<SessionsAnswer, "lines" | "runs" | "landings">,
): boolean {
  return (
    answer.runs.length === 0 &&
    answer.landings.length === 0 &&
    answer.lines.every((line) => !line.holder && line.waiting.length === 0)
  );
}

/** The page's first sentences: how the sessions stand where nobody uses the line, else who has the PC and who goes next. */
export function leadWords(
  answer: SessionsAnswer,
  line: Line,
  order: readonly Turn[],
): Words[] {
  if (!lineUnused(answer)) return answerWords(line, order);
  const stand = STANDS.filter(([doing]) => answer.counts[doing] > 0).map(
    ([doing, key]) => ({ key, args: { count: answer.counts[doing] } }),
  );
  return stand.length > 0 ? stand : [{ key: "sessions-stand-none" }];
}

/** How long ago a moment was, in minutes, hours or days. */
export function ago(iso: string | null | undefined, now: Date): Words | null {
  const at = time(iso);
  if (Number.isNaN(at)) return null;
  const minutes = Math.max(0, Math.round((now.getTime() - at) / MINUTE));
  if (minutes < 1) return { key: "sessions-ago-now" };
  if (minutes < 90)
    return { key: "sessions-ago-minutes", args: { count: minutes } };
  const hours = Math.round(minutes / 60);
  return hours < 48
    ? { key: "sessions-ago-hours", args: { count: hours } }
    : { key: "sessions-ago-days", args: { count: Math.round(hours / 24) } };
}

/** Minutes as the page writes them: whole, and never none for a run that was quick. */
export function whole(minutes: number): number {
  return Math.max(1, Math.round(minutes));
}

const plain = (text: string) => text.trim().toLowerCase();

/** The place in the line whose session brings what another waits for, by its name or by what it lands. */
export function bringerOf(
  wanted: string,
  waiting: readonly Waiting[],
): Waiting | undefined {
  const name = plain(wanted);
  return waiting.find(
    (one) =>
      plain(one.by) === name ||
      one.lands.some((lands) => plain(lands) === name),
  );
}

/** How many of a checkout's changed files are one session's, nobody's and two sessions'. */
export function filesBy(
  checkout: Checkout,
): Record<"one" | "nobody" | "two", number> {
  const of = (whose: string) =>
    (checkout.files ?? []).filter((file) => file.whose === whose).length;
  return { one: of("one"), nobody: of("nobody"), two: of("two") };
}

/** A checkout with something to say: unfinished files, commits of its own or behind `main`, or a refusal. */
export function speaks(checkout: Checkout): boolean {
  return Boolean(
    checkout.refusal ||
    checkout.files?.length ||
    checkout.behind ||
    checkout.ahead,
  );
}

/** What was turned back in the last day, newest first, for Home to say once the person is back. */
export function toldOnHome(
  turned: readonly TurnedBack[],
  now: Date,
): TurnedBack[] {
  return turned.filter((one) => now.getTime() - time(one.at) < TOLD_FOR_MS);
}
