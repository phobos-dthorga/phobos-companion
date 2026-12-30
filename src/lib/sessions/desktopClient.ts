import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type {
  Checkout,
  ClashesAnswer,
  Pressed,
  SessionsAnswer,
  SetUp,
} from "./types";

type Ready<T> = { state: "ready"; answer: T };

const ready = <T>(answer: T): Ready<T> => ({ state: "ready", answer });

/** Who has the PC, who waits, every agent session and what it holds, and whether the person is away. Only reads. */
export async function readSessions(): Promise<Ready<SessionsAnswer> | Failed> {
  return ask<SessionsAnswer, Ready<SessionsAnswer>>("sessions_show", {}, ready);
}

/** Whose each unfinished file is, in every repository on the games list. Only reads; some seconds. */
export async function readCheckouts(
  onProgress?: OnProgress,
): Promise<Ready<Checkout[]> | Failed> {
  return ask<{ checkouts: Checkout[] }, Ready<Checkout[]>>(
    "sessions_checkouts",
    { onProgress: progressChannel(onProgress) },
    (answer) => ready(answer.checkouts),
  );
}

/** Where two sessions' unfinished work would clash. Only reads; some seconds. */
export async function readClashes(
  onProgress?: OnProgress,
): Promise<Ready<ClashesAnswer> | Failed> {
  return ask<ClashesAnswer, Ready<ClashesAnswer>>(
    "sessions_clashes",
    { onProgress: progressChannel(onProgress) },
    ready,
  );
}

/** What lets sessions work together and is not in Claude Code's settings yet, with the lines to add (0.240.0). Only reads. */
export async function readSetUp(): Promise<Ready<SetUp> | Failed> {
  return ask<SetUp, Ready<SetUp>>("sessions_setup", {}, ready);
}

/** Puts one waiting session next, or takes its mark off again, on the person's press. */
export async function putNext(place: string): Promise<Ready<Pressed> | Failed> {
  return ask<Pressed, Ready<Pressed>>("sessions_put_next", { place }, ready);
}

/** I'm off to sleep, or I'm here, on the person's press. */
export async function sayAway(
  asleep: boolean,
): Promise<Ready<Pressed> | Failed> {
  return ask<Pressed, Ready<Pressed>>("sessions_away", { asleep }, ready);
}
