import { dayOf, dayWords, timeWords } from "../shell/dates";
import { markOf, type Mark } from "./marks";
import type { Need, Night, Story, StoryEvent, StorySession } from "./types";

/** Words from the catalogue, and what goes into them. */
export type Words = { key: string; args?: Record<string, string | number> };

/** Which stretch of time: the last time away, the last hours, or one earlier time away. */
export type Choice =
  | { kind: "last" }
  | { kind: "hours"; hours: number }
  | { kind: "night"; from: string };

/** The stretches offered as buttons beside the last time away. */
export const HOURS = [12, 24, 168] as const;
/** So many events are listed at a time. */
export const EVENTS_PER_PAGE = 40;

/** The choice a place in the trail names: "12", or the beginning of one time away. Anything else is the last time away. */
export function choiceFrom(text: string | undefined): Choice {
  const hours = HOURS.find((one) => String(one) === text);
  if (hours) return { kind: "hours", hours };
  if (text && /^\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)$/.test(text))
    return { kind: "night", from: text };
  return { kind: "last" };
}

/** What the list can be narrowed to. Checks that passed are left out until they are asked for: a busy night has dozens. */
export const FILTERS = ["landed", "failed", "turned", "passed"] as const;
export type Filter = (typeof FILTERS)[number];

export function filterFrom(text: string | undefined): Filter | null {
  return FILTERS.find((one) => one === text) ?? null;
}

const SHOWS: Record<Filter, readonly Mark[]> = {
  landed: ["landed", "elsewhere"],
  failed: ["failed", "mended", "stop"],
  turned: ["turned"],
  passed: ["passed"],
};

/** How many of a kind there are: of one session alone while only that one is shown. */
export function countOf(
  story: Story,
  filter: Filter,
  session: string | null = null,
): number {
  return shownEvents(story, filter, session).length;
}

/** The events the list shows, in order. */
export function shownEvents(
  story: Story,
  filter: Filter | null,
  session: string | null,
): StoryEvent[] {
  return story.events.filter(
    (event) =>
      (filter
        ? SHOWS[filter].includes(markOf(event))
        : markOf(event) !== "passed") &&
      (session === null || event.session === session),
  );
}

/** Whether the list says its days: not where all of it is on the day the story ends. */
export const saysDays = (
  days: readonly { day: string }[],
  pages: number,
  end: string,
): boolean =>
  days.length > 1 || pages > 1 || days.some(({ day }) => day !== dayOf(end));

/** The day each stretch of events happened on. */
export function byDay(
  events: readonly StoryEvent[],
): { day: string; events: StoryEvent[] }[] {
  const days: { day: string; events: StoryEvent[] }[] = [];
  for (const event of events) {
    const day = dayOf(event.at);
    if (days.at(-1)?.day !== day) days.push({ day, events: [] });
    days.at(-1)!.events.push(event);
  }
  return days;
}

/** A moment by the clock, with its day where that is not the day of `near`: "10:55 pm", "Tue, 29 Dec, 10:55 pm". */
export function clock(iso: string, near: string): string {
  return dayOf(iso) === dayOf(near)
    ? timeWords(iso)
    : `${dayShort(iso)}, ${timeWords(iso)}`;
}

/** A moment's day without its year, as no story goes back further than a week: "Tue, 29 Dec". */
export const dayShort = (iso: string) =>
  dayWords(dayOf(iso)).replace(/ \d{4}$/, "");

/** From when to when, with a day said once where both are on it. */
export function fromTo(
  { first, last }: Pick<StorySession, "first" | "last">,
  near: string,
): Words {
  return {
    key: "story-from-to",
    args: {
      from: clock(first, near),
      to: dayOf(first) === dayOf(last) ? timeWords(last) : clock(last, near),
    },
  };
}

/** The stretch of time in one sentence, each day said where it is not the day the story was read. */
export function windowWords({
  window,
  at,
}: Pick<Story, "window" | "at">): Words {
  if (window.why === "hours")
    return window.hours && window.hours > 48
      ? {
          key: "story-last-days",
          args: { count: Math.round(window.hours / 24) },
        }
      : { key: "story-last-hours", args: { count: window.hours ?? 12 } };
  const from = clock(window.from, at);
  const until = (iso: string) =>
    dayOf(iso) === dayOf(window.from) ? timeWords(iso) : clock(iso, at);
  if (window.going) return { key: "story-away-now", args: { from } };
  return window.after
    ? {
        key: "story-away-after",
        args: { from, to: until(window.after) },
      }
    : { key: "story-away", args: { from, to: until(window.to) } };
}

/** The night in one sentence: what landed, what failed and whether it was put right, what was turned back, who waits. */
export function answerWords(story: Story): Words[] {
  const { counts, needs } = story;
  const said: Words[] = [windowWords(story)];
  const waits = needs.filter((need) => need.kind === "waits").length;
  const waiting: Words[] =
    waits > 0 ? [{ key: "sessions-for-you", args: { count: waits } }] : [];
  if (story.events.length === 0 && story.sessions.length === 0)
    return [...said, { key: "story-nobody" }, ...waiting];
  said.push(
    counts.landed > 0
      ? { key: "story-landed", args: { count: counts.landed } }
      : { key: "story-landed-none" },
  );
  if (counts.failed > 0) {
    const open = counts.failed - counts.mended;
    said.push(
      open === 0
        ? { key: "story-failed-mended", args: { count: counts.failed } }
        : open === counts.failed
          ? { key: "story-failed", args: { count: counts.failed } }
          : { key: "story-failed-some", args: { count: counts.failed, open } },
    );
  }
  if (counts.turned > 0)
    said.push({ key: "story-turned", args: { count: counts.turned } });
  return [...said, ...waiting];
}

/**
 * What a session's card is known by from one reading to the next: its own ID, as the kit numbers the keys afresh in every answer. In
 * another night it is another card, so nothing read for one stays in the next.
 */
export function cardKey(
  { sessions, window }: Pick<Story, "sessions" | "window">,
  at: number,
): string {
  const { id, key } = sessions[at]!;
  const night = window.why === "away" ? window.from : "";
  return `${night} ${id && sessions.findIndex((one) => one.id === id) === at ? id : key}`;
}

/** Checks of one session that ended and nobody knows how, which the kit's counts leave out. */
export const unknownRuns = (story: Story, session: StorySession): number =>
  story.events.filter(
    (event) =>
      event.kind === "run" &&
      event.passed === null &&
      event.session === session.key,
  ).length;

/** What is left for the person, as the page lists it: a plan apart, since it is not on Decisions but where its session left it. */
export type Left =
  | Exclude<Need, { kind: "turned" }>
  | { kind: "turned"; count: number; at: string; repositories: string[] }
  | {
      kind: "plan";
      session: string | null;
      count: number;
      at: string;
      repository: string | null;
    };

export function leftFor(story: Story): Left[] {
  return story.needs.flatMap((need): Left[] => {
    if (need.kind !== "turned") return [need];
    const turned = story.events.filter((event) => event.kind === "turned");
    const asked = turned.filter((event) => event.what !== "plan");
    const plans = new Map<string | null, Extract<Left, { kind: "plan" }>>();
    for (const { session, at, repository, what } of turned)
      if (what === "plan")
        plans.set(session, {
          kind: "plan",
          session,
          count: (plans.get(session)?.count ?? 0) + 1,
          at,
          repository,
        });
    return [
      ...(asked.length > 0
        ? [
            {
              kind: "turned" as const,
              count: asked.length,
              at: asked.at(-1)!.at,
              repositories: [
                ...new Set(asked.flatMap((event) => event.repository ?? [])),
              ].sort(),
            },
          ]
        : []),
      ...plans.values(),
    ];
  });
}

/** The kit tells the last time away by itself while it goes on, and for so long after it ended. */
const RECENT_MS = 24 * 60 * 60 * 1000;

/** The times away that need a button of their own: all but the one "The last time you were away" shows. */
export function earlierNights(
  nights: readonly Night[],
  at: string,
): readonly Night[] {
  const [last, ...earlier] = nights;
  if (!last) return [];
  return last.going || Date.parse(at) - Date.parse(last.to) <= RECENT_MS
    ? earlier
    : nights;
}

/** One time away as a button says it: its evening's day, and from when to when. */
export function nightWords(night: Night): Words {
  return {
    key: night.going ? "story-night-going" : "story-night",
    args: {
      day: dayShort(night.from),
      from: timeWords(night.from),
      to: timeWords(night.to),
    },
  };
}

export const nameOf = (story: Story, key: string | null): string | null =>
  story.sessions.find((session) => session.key === key)?.name ?? null;

/** The entry on the list a commit's repository is under, whose code window can open it; null where it is on none. */
export const gameOf = (story: Story, event: StoryEvent): string | null =>
  (event.kind === "commit" && story.games?.[event.repository ?? ""]) || null;

/** What a place in the trail names a session by: a key is only good for one answer, and two sessions may have one name. */
export const placeOf = (session: StorySession): string =>
  session.id ?? session.name;

export function sessionNamed(
  story: Story,
  place: string | undefined,
): StorySession | null {
  return place
    ? (story.sessions.find((session) => placeOf(session) === place) ?? null)
    : null;
}

/** A length of time in whole minutes, never "0 minutes". */
export const minutesOf = (minutes: number) => Math.max(1, Math.round(minutes));

/** How long a session worked in all, in minutes. */
export function workedFor(session: Pick<StorySession, "spans">): number {
  return session.spans.reduce(
    (sum, [from, to]) =>
      sum + Math.max(0, Date.parse(to) - Date.parse(from)) / 60_000,
    0,
  );
}

export function workedWords(minutes: number): Words {
  return minutes < 60
    ? { key: "story-worked-minutes", args: { count: minutesOf(minutes) } }
    : {
        key: "story-worked-hours",
        args: {
          hours: Math.floor(Math.round(minutes) / 60),
          minutes: Math.round(minutes) % 60,
        },
      };
}
