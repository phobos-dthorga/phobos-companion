import { Channel, invoke, isTauri } from "@tauri-apps/api/core";
import type { OnProgress, ProgressMessage } from "./progress";
import type { Failed, Failure, KitReading, KitStatus } from "./types";
import { begin, end, hear } from "./activity.svelte";
import { openings } from "./openings";
import { asPressed } from "./pressed";
import type { Look, Part } from "./looks";
import { scriptsBeganAt } from "./began";

/** What a page shows outside the desktop program, where there is no host to ask. */
export const BROWSER = { state: "browser" } as const;

/** Whether the window runs in a browser rather than the desktop program. */
export function inBrowser(): boolean {
  return !isTauri();
}

/**
 * Asks the host one thing, the one way every page does: the answer, shaped by `ready` into what the page shows, or the host's
 * failure. Only the `desktopClient.ts` files call it, so only they talk to the host. A request may send raw bytes as its body, with
 * headers beside them (a picture of a page, 0.21.0).
 */
export async function ask<T, R>(
  command: string,
  args: Record<string, unknown> | Uint8Array,
  ready: (answer: T) => R,
  options?: { headers: Record<string, string> },
): Promise<R | Failed> {
  // Every request is a job on the activity strip while it runs (0.21.0), hearing the same progress its page hears.
  const ahead = !(args instanceof Uint8Array) && args.ahead === true;
  const job = begin(command, undefined, ahead);
  // And, while a page opens, one of the answers the page waits for (0.208.0, `openings.ts`).
  const answered = openings.asked(command, args);
  const channel = args instanceof Uint8Array ? undefined : args.onProgress;
  if (channel instanceof Channel) {
    const before = channel.onmessage;
    channel.onmessage = (message: ProgressMessage) => {
      before?.(message);
      hear(job, message);
    };
  }
  try {
    return ready(await invoke<T>(command, asPressed(args), options));
  } catch (failure) {
    return { state: "failed", failure: failure as Failure };
  } finally {
    end(job);
    answered();
  }
}

/**
 * The channel a request gives the host so progress can come back while the host works. Every request that can report progress
 * sends one as `onProgress`; a caller that does not listen still sends one, and its messages go nowhere.
 */
export function progressChannel(
  onProgress?: OnProgress,
): Channel<ProgressMessage> {
  const channel = new Channel<ProgressMessage>();
  channel.onmessage = (message) => onProgress?.(message);
  return channel;
}

/** Stops one of the Companion's own readings, on the person's press (0.205.0); whoever asked it hears that it was stopped. */
export async function stopReading(id: number): Promise<void> {
  await ask<boolean, boolean>("stop_reading", { id }, (stopped) => stopped);
}

/** Tells the host how a page's opening goes (0.208.0): the host keeps the times, and the page's opening never waits for this. */
export function tellOpenings(): void {
  if (inBrowser()) return;
  const tell = (command: string, args: Record<string, unknown>) =>
    void ask<null, null>(command, args, () => null);
  openings.listen({
    opening: (id, page, came, before) =>
      tell("page_opening", {
        id,
        page,
        came,
        before,
        started:
          came === "start"
            ? { scriptsAt: scriptsBeganAt, chosenAt: Date.now() }
            : null,
      }),
    opened: (id, readyMs, drawMs, readableMs) =>
      tell("page_opened", { id, readyMs, drawMs, readableMs }),
    aside: (id) => tell("page_put_aside", { id }),
  });
}

/** Asks the host how the tools are. The only place the window talks to the host about them. */
export async function readKit(): Promise<KitReading> {
  if (inBrowser()) return BROWSER;
  return ask<KitStatus, KitReading>("kit_status", {}, (status) => ({
    state: "ready",
    status,
  }));
}

/** A slow reading's last answer and when it was read (0.116.0). */
export type KeptAnswer<T> = KeptMark & { answer: T; slow: boolean };

/** What a page says of the last answer it shows: when it was read, and whether another version of the tool kit made it (0.213.0). */
export type KeptMark = { at: string; olderKit: boolean };

/** A kept answer shaped as its page's own reading. */
export type KeptReading<R> = KeptMark & { reading: R; slow: boolean };

/**
 * The last answer the host kept for a slow reading (0.116.0; the owner's choice of 28 Nov 2026, "Old at once, then fresh"), shaped
 * by `ready` as the reading's own answer is, with when it was read; null when there is none, or outside the program. Only a head
 * start: a page shows it while it reads again, and locks every change until the fresh answer lands.
 */
export async function readKept<T, R>(
  command: string,
  key: string[],
  ready: (answer: T) => R,
): Promise<KeptReading<R> | null> {
  if (inBrowser()) return null;
  const kept = await ask<KeptAnswer<T> | null, KeptAnswer<T> | null>(
    "kept_answer",
    { command, key },
    (answer) => answer,
  );
  if (!kept || "state" in kept) return null;
  const { at, answer, olderKit, slow } = kept;
  return { reading: ready(answer), at, olderKit, slow };
}

/**
 * A kept answer for its page to show at once: null where the reading is usually quick (0.213.0; the owner's card of 23 Dec 2026,
 * "Every page that usually takes over a second"), since a quick page would only flash the old one.
 */
export async function toShowAtOnce<R>(
  kept: Promise<KeptReading<R> | null>,
): Promise<KeptReading<R> | null> {
  const answer = await kept;
  return answer?.slow ? answer : null;
}

/** Lets go of the answers the host holds in memory (0.213.0): the PC runs short of it. */
export async function letAnswersGo(): Promise<void> {
  await ask<null, null>("let_answers_go", {}, () => null);
}

/** How long a look may take before the page counts it as "cannot tell" and reads again. */
const LOOK_MS = 5000;

/**
 * One look at whether anything a page reads has changed (0.210.0), taken without the tools: a fingerprint for each part named; null
 * outside the program, or when it cannot be taken in time.
 */
export async function lookForChanges(
  game: string | null,
  parts: readonly Part[],
): Promise<Look | null> {
  if (inBrowser()) return null;
  const asked = ask<Look, { state: "ready"; look: Look }>(
    "look_for_changes",
    { game, parts },
    (look) => ({ state: "ready", look }),
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((done) => {
    timer = setTimeout(() => done(null), LOOK_MS);
  });
  const answer = await Promise.race([asked, late]);
  clearTimeout(timer);
  return answer?.state === "ready" ? answer.look : null;
}

/** How many pages stay in memory after they are left (0.210.0; 1 by default); null outside the program or when it cannot be read. */
export async function readPagesKept(): Promise<number | null> {
  if (inBrowser()) return null;
  const answer = await ask<number, number>("pages_kept", {}, (n) => n);
  return typeof answer === "number" ? answer : null;
}

/** Keeps the person's choice of how many pages stay in memory; the setting as it now stands, or the failure. */
export async function choosePagesKept(
  pages: number,
): Promise<{ state: "ready"; pages: number } | Failed> {
  return ask<number, { state: "ready"; pages: number }>(
    "choose_pages_kept",
    { pages },
    (kept) => ({ state: "ready", pages: kept }),
  );
}

/** Whether the window reads the slow pages ahead (0.116.0; on by default; outside the program, never). */
export async function readReadingAhead(): Promise<boolean> {
  if (inBrowser()) return false;
  const answer = await ask<boolean, boolean>("reading_ahead", {}, (on) => on);
  return answer === true;
}

/** Whether the program goes quietly while a game runs, and the game that runs now (0.253.0). */
export type Quiet = { on: boolean; game: string | null };

/** How that stands, from the host's memory; null outside the program or when it cannot be read. */
export async function readQuiet(): Promise<Quiet | null> {
  if (inBrowser()) return null;
  const answer = await ask<Quiet, { state: "ready"; quiet: Quiet }>(
    "quiet_status",
    {},
    (quiet) => ({ state: "ready", quiet }),
  );
  return answer.state === "ready" ? answer.quiet : null;
}

/** Keeps the person's choice of going quietly while a game runs; how it now stands, or the failure. */
export async function chooseQuiet(
  on: boolean,
): Promise<{ state: "ready"; quiet: Quiet } | Failed> {
  return ask<Quiet, { state: "ready"; quiet: Quiet }>(
    "choose_quiet",
    { on },
    (quiet) => ({ state: "ready", quiet }),
  );
}

/** How many readings ahead run at once (0.158.0; 2 by default); null outside the program or when it cannot be read. */
export async function readAheadAtOnce(): Promise<number | null> {
  if (inBrowser()) return null;
  const answer = await ask<number, number>("ahead_at_once", {}, (n) => n);
  return typeof answer === "number" ? answer : null;
}

/** Keeps the person's choice of how many readings ahead run at once; the setting as it now stands, or the failure. */
export async function chooseAheadAtOnce(
  atOnce: number,
): Promise<{ state: "ready"; atOnce: number } | Failed> {
  return ask<number, { state: "ready"; atOnce: number }>(
    "choose_ahead_at_once",
    { atOnce },
    (kept) => ({ state: "ready", atOnce: kept }),
  );
}

/** Keeps the person's choice of reading ahead; the setting as it now stands, or the failure. */
export async function chooseReadingAhead(
  on: boolean,
): Promise<{ state: "ready"; on: boolean } | Failed> {
  return ask<boolean, { state: "ready"; on: boolean }>(
    "choose_reading_ahead",
    { on },
    (kept) => ({ state: "ready", on: kept }),
  );
}
