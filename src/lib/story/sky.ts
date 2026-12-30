import { markOf, type Mark } from "./marks";
import type { RunEvent, Story, StoryEvent, StorySession } from "./types";

/**
 * Where everything in the night sky lies (0.237.0; CC10 to CC13 of `docs/night-story.md`), worked out here from the story with no
 * screen, so it is tested; `Sky.svelte` only draws. Time runs from left to right. Each session is a constellation in a lane of its
 * own, its line solid where it worked and dotted where it did not; what it did are the stars along it. Each check is a hill on the
 * horizon, as wide as it ran and higher the longer it took.
 */
export interface Star {
  mark: Mark;
  x: number;
  y: number;
  /** Times its shape's own size. */
  size: number;
  /** What it stands for: several of one kind at nearly the same moment are one star. */
  events: StoryEvent[];
}

export interface Lane {
  /** Null for what no session is known to have done. */
  session: StorySession | null;
  y: number;
  /** Its name, cut to the room there is; the list below has it whole. */
  name: string;
  nameAt: { x: number; y: number };
  /** The constellation's line: solid where it worked, dotted between. */
  worked: string;
  quiet: string;
  stars: Star[];
}

export interface Hill {
  run: RunEvent;
  /** Its outline as a hill, and as the plain block a stark theme shows. */
  d: string;
  block: { x: number; y: number; width: number; height: number };
}

export interface Tick {
  at: number;
  x: number;
  /** The words are a day rather than a time of day. */
  day: boolean;
}

export interface Sky {
  width: number;
  height: number;
  /** The horizon the hills stand on. */
  ground: number;
  from: number;
  to: number;
  dust: { x: number; y: number; r: number; faint: number }[];
  ticks: Tick[];
  /** Two ranges far away, behind the checks: only scenery. */
  land: [string, string];
  hills: Hill[];
  lanes: Lane[];
  /** Where the first light is, once the person came back. */
  dawn: { x: number; y: number; r: number } | null;
  /** Sessions with no room for a lane: they are in the list below. */
  more: number;
  timesAt: number;
}

export const MOST_LANES = 14;
const NARROW = 720;
const SMALLEST = 320;
/** About the width of one letter of a name at the usual text size. */
const LETTER = 7.4;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Two marks of one kind nearer than this are one star. */
const APART = 11;
const STEPS = [1, 2, 3, 6, 12, 24].map((hours) => hours * HOUR);

const at1 = (n: number) => n.toFixed(1);

/** A number from 0 to 1 that is always the same for the same words, so a constellation never moves between two looks. */
export function steady(words: string): number {
  let sum = 2166136261;
  for (let i = 0; i < words.length; i++)
    sum = Math.imul(sum ^ words.charCodeAt(i), 16777619);
  return ((sum >>> 0) % 1000) / 1000;
}

/** What is no star: the PC itself, and a check that did not fail, which is only a hill. */
const onTheGround = (event: StoryEvent) =>
  event.kind === "pc" || (event.kind === "run" && event.passed !== false);

/** The lanes there is room for: those with the most to tell, in the order they began. */
function chosen(story: Story): {
  shown: (StorySession | null)[];
  more: number;
} {
  const count = new Map<string | null, number>();
  for (const event of story.events)
    if (!onTheGround(event))
      count.set(event.session, (count.get(event.session) ?? 0) + 1);
  const nobodys = (count.get(null) ?? 0) > 0;
  const room = MOST_LANES - (nobodys ? 1 : 0);
  const kept = new Set(
    [...story.sessions]
      .sort(
        (a, b) =>
          (count.get(b.key) ?? 0) - (count.get(a.key) ?? 0) ||
          b.passed + b.edits - (a.passed + a.edits),
      )
      .slice(0, room),
  );
  return {
    shown: [
      ...story.sessions.filter((session) => kept.has(session)),
      ...(nobodys ? [null] : []),
    ],
    more: story.sessions.length - kept.size,
  };
}

/** The hours or days named along the ground: as many as there is room for, each at a whole hour where the person is. */
export function ticksFor(
  from: number,
  to: number,
  left: number,
  right: number,
  each: number,
): Tick[] {
  const room = Math.max(1, Math.floor((right - left) / each));
  const step =
    STEPS.find((one) => (to - from) / one <= room) ??
    Math.ceil((to - from) / (24 * HOUR) / room) * 24 * HOUR;
  const first = new Date(from);
  first.setHours(0, 0, 0, 0);
  const found: Tick[] = [];
  const at = new Date(first);
  const hours = step / HOUR;
  while (at.getTime() <= to) {
    const time = at.getTime();
    if (time >= from) {
      const x = left + ((time - from) / (to - from)) * (right - left);
      // A name needs half its room on each side.
      if (x - left >= each / 4 && right - x >= each / 4)
        found.push({ at: time, x, day: hours >= 24 });
    }
    // By the clock, not by adding hours, so a day the clocks change on keeps its names.
    at.setHours(at.getHours() + hours);
  }
  return found;
}

function starsOf(
  events: readonly StoryEvent[],
  y: number,
  sway: number,
  xOf: (iso: string) => number,
): Star[] {
  const stars: Star[] = [];
  for (const event of events) {
    if (onTheGround(event)) continue;
    const mark = markOf(event);
    const x = xOf(event.at);
    const near = [...stars]
      .reverse()
      .find((star) => star.mark === mark && x - star.x < APART);
    if (near) {
      near.events.push(event);
      continue;
    }
    stars.push({
      mark,
      x,
      y: y + (steady(event.at + event.kind) - 0.5) * 2 * sway,
      size: 1,
      events: [event],
    });
  }
  for (const star of stars) star.size = sizeOf(star);
  return stars;
}

/** A piece of work that touched more files is a brighter star, up to a size that never hides its neighbours. */
function sizeOf({ mark, events }: Star): number {
  if (mark !== "landed" && mark !== "elsewhere") return 0.85;
  const files = events.reduce(
    (sum, event) => sum + (event.kind === "commit" ? event.files : 0),
    0,
  );
  return Math.min(1.35, 0.7 + Math.log10(1 + files) * 0.33);
}

/** The constellation's line through its stars, cut where it starts and stops working. */
function lines(
  session: StorySession,
  stars: readonly Star[],
  y: number,
  xOf: (iso: string) => number,
): { worked: string; quiet: string } {
  const first = xOf(session.first);
  const last = Math.max(first + 6, xOf(session.last));
  const through = [
    { x: first, y },
    ...[...stars].sort((a, b) => a.x - b.x),
    { x: last, y },
  ];
  const heightAt = (x: number) => {
    const next = through.findIndex((one) => one.x >= x);
    if (next <= 0) return through[Math.max(0, next)]!.y;
    const a = through[next - 1]!;
    const b = through[next]!;
    return b.x === a.x ? b.y : a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
  };
  const path = (a: number, b: number) =>
    `M${[
      { x: a, y: heightAt(a) },
      ...through.filter((one) => one.x > a && one.x < b),
      { x: b, y: heightAt(b) },
    ]
      .map((one) => `${at1(one.x)} ${at1(one.y)}`)
      .join("L")}`;
  const worked: string[] = [];
  const quiet: string[] = [];
  let reached = first;
  for (const [from, to] of session.spans) {
    const a = Math.max(first, xOf(from));
    const b = Math.min(last, Math.max(a + 4, xOf(to)));
    if (a > reached + 0.5) quiet.push(path(reached, a));
    if (b > Math.max(a, reached)) worked.push(path(Math.max(a, reached), b));
    reached = Math.max(reached, b);
  }
  if (last > reached + 0.5) quiet.push(path(reached, last));
  return { worked: worked.join(""), quiet: quiet.join("") };
}

/** A range of hills far away: only scenery, and always the same. */
function range(
  width: number,
  ground: number,
  high: number,
  shift: number,
): string {
  const points = Array.from({ length: Math.ceil(width / 16) + 1 }, (_, i) => {
    const x = Math.min(width, i * 16);
    const wave =
      Math.sin(x / 97 + shift) * 0.5 +
      Math.sin(x / 41 + shift * 3) * 0.28 +
      Math.sin(x / 211 + shift * 5) * 0.4;
    return `${x} ${at1(ground - high * (0.62 + wave * 0.38))}`;
  });
  return `M0 ${ground}L${points.join("L")}L${width} ${ground}Z`;
}

/** `text` is how large the person's text is, against the usual: the lanes and the names grow with it. */
export function drawSky(story: Story, asked: number, text = 1): Sky {
  const width = Math.max(SMALLEST, Math.round(asked));
  const narrow = width < NARROW * Math.min(text, 1.5);
  const { shown, more } = chosen(story);
  const from = Date.parse(story.window.from);
  const to = Math.max(from + HOUR, Date.parse(story.window.to));
  const longest = Math.max(
    14,
    ...shown.map((session) => session?.name.length ?? 0),
  );
  const nameWidth = narrow
    ? 0
    : Math.min(width * 0.26, 230 * text, longest * LETTER * text);
  const left = narrow ? 18 : nameWidth + 26;
  const right = width - 26;
  const xOf = (iso: string) =>
    left +
    Math.min(1, Math.max(0, (Date.parse(iso) - from) / (to - from))) *
      (right - left);

  const top = 30;
  const lane = (narrow ? 50 : 40) * (narrow ? text : Math.max(1, text * 0.8));
  const sway = narrow ? 6 : 12;
  const hillRoom = 92;
  const ground = Math.round(
    top + Math.max(2, shown.length) * lane + hillRoom + 6,
  );
  const letters = Math.max(
    8,
    Math.floor((narrow ? width - 40 : nameWidth) / (LETTER * text)),
  );
  const cut = (name: string) =>
    name.length > letters ? `${name.slice(0, letters - 1).trimEnd()}…` : name;

  const lanes = shown.map((session, i): Lane => {
    const y = top + i * lane + (narrow ? lane * 0.72 : lane / 2);
    const own = story.events.filter(
      (event) => event.session === (session?.key ?? null),
    );
    const stars = starsOf(own, y, sway, xOf);
    return {
      session,
      y,
      name: session ? cut(session.name) : "",
      nameAt: narrow
        ? { x: left, y: y - lane * 0.32 }
        : { x: 18, y: y + 4.5 * text },
      ...(session ? lines(session, stars, y, xOf) : { worked: "", quiet: "" }),
      stars,
    };
  });

  const runs = story.events.filter(
    (event): event is RunEvent => event.kind === "run",
  );
  const hills = runs.map((run): Hill => {
    const a = xOf(run.began);
    const b = Math.max(a + 3, xOf(run.at));
    const high = Math.min(hillRoom - 12, 16 + run.minutes * 3.4);
    // A hill's foot is wider than its run, or a short one would be a needle.
    const foot = Math.max(16, (b - a) * 0.9);
    const mid = (a + b) / 2;
    return {
      run,
      d: `M${at1(a - foot)} ${ground}C${at1(a)} ${ground} ${at1(mid - (b - a) / 3)} ${at1(ground - high)} ${at1(mid)} ${at1(ground - high)}C${at1(mid + (b - a) / 3)} ${at1(ground - high)} ${at1(b)} ${ground} ${at1(b + foot)} ${ground}Z`,
      block: { x: a, y: ground - high, width: b - a, height: high },
    };
  });

  const { why, going } = story.window;
  return {
    width,
    height: Math.round(ground + 22 + 14 * text),
    ground,
    from: left,
    to: right,
    dust: Array.from({ length: Math.round(width / 7) }, (_, i) => ({
      x: steady(`x${i}`) * width,
      y: 6 + steady(`y${i}`) * (ground - 40),
      r: 0.4 + Math.pow(steady(`r${i}`), 3) * 1.3,
      faint: 0.2 + steady(`f${i}`) * 0.5,
    })),
    ticks: ticksFor(from, to, left, right, 86 * text),
    land: [range(width, ground, 46, 0.4), range(width, ground, 26, 2.1)],
    hills,
    lanes,
    dawn:
      why === "away" && !going
        ? { x: right, y: ground, r: Math.min(260, width * 0.3) }
        : null,
    more,
    timesAt: Math.round(ground + 8 + 12 * text),
  };
}
