import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { Days, Family } from "./family";
import type { AiPrepared } from "../ai/types";
import type { Idea, MarkKind, NextWork, SortCheck } from "./nextWork";
import type { NoticeKind, Notices } from "./notices";
import type { Messages } from "./speaking";
import type { Beside, Opened, Queue, Said } from "./starting";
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

/** The handoffs that wait to be started, and the projects one can be written for (0.244.0). Only reads. */
export async function readQueue(): Promise<Ready<Queue> | Failed> {
  return ask<Queue, Ready<Queue>>("handoffs_waiting", {}, ready);
}

/** Which of them cannot run side by side. Only reads; some seconds. */
export async function readBeside(): Promise<Ready<Beside[]> | Failed> {
  return ask<{ handoffs: Beside[] }, Ready<Beside[]>>(
    "handoffs_beside",
    { onProgress: progressChannel() },
    (answer) => ready(answer.handoffs),
  );
}

/** Saves a handoff in the person's own words, for one of the projects listed. */
export async function writeHandoff(
  root: string,
  name: string,
  words: string,
): Promise<Ready<Said> | Failed> {
  return ask<Said, Ready<Said>>("handoff_write", { root, name, words }, ready);
}

/** Opens a new tab with a handoff's words in its box, on the person's press. It sends nothing. */
export async function openHandoff(
  id: string,
  front: boolean,
): Promise<Ready<Opened> | Failed> {
  return ask<Opened, Ready<Opened>>("handoff_open", { id, front }, ready);
}

/** Marks a handoff as needed no more; nothing is deleted. */
export async function notNeeded(id: string): Promise<Ready<Said> | Failed> {
  return ask<Said, Ready<Said>>("handoff_not_needed", { id }, ready);
}

/** Who left whom a message, and whether it was read; never a word of one (0.244.0). Only reads. */
export async function readMessages(): Promise<Ready<Messages> | Failed> {
  return ask<Messages, Ready<Messages>>("messages_list", {}, ready);
}

/** Keeps the person's words for one session, on their press. */
export async function leaveMessage(
  session: string,
  words: string,
): Promise<Ready<Said> | Failed> {
  return ask<Said, Ready<Said>>("message_leave", { session, words }, ready);
}

/** One message's words, as the person opens it. */
export async function messageWords(
  id: string,
): Promise<Ready<Partial<Said> & { words?: string }> | Failed> {
  return ask<
    Partial<Said> & { words?: string },
    Ready<Partial<Said> & { words?: string }>
  >("message_words", { id }, ready);
}

/** Takes one back that no session has read: its words are deleted. */
export async function takeBack(id: string): Promise<Ready<Said> | Failed> {
  return ask<Said, Ready<Said>>("message_take_back", { id }, ready);
}

/**
 * What needs the person, what can be started side by side now, and why the rest is held back (0.250.0). Only reads. Kept: the last reading
 * of the design lists, sorted again with everything else as it is now; otherwise every list is read, which takes some seconds or more.
 */
export async function readNextWork(
  kept: boolean,
  onProgress?: OnProgress,
): Promise<Ready<NextWork> | Failed> {
  return ask<NextWork, Ready<NextWork>>(
    "next_work",
    { kept, onProgress: progressChannel(onProgress) },
    ready,
  );
}

/** Keeps the person's own word about one slice, on their press. */
export async function markSlice(
  kind: MarkKind,
  repository: string,
  slice: string,
  words: string,
): Promise<Ready<{ ok: boolean; refusal?: string }> | Failed> {
  return ask<
    { ok: boolean; refusal?: string },
    Ready<{ ok: boolean; refusal?: string }>
  >("next_work_mark", { kind, repository, slice, words }, ready);
}

type Prepared = { state: "ready"; prepared: AiPrepared } | Failed;
const shown = (prepared: AiPrepared) => ({ state: "ready" as const, prepared });

/** What Sort these for me would send, and the last answer's faults where the person asks again (0.252.0). Nothing is sent. */
export async function prepareSort(again: boolean): Promise<Prepared> {
  return ask<AiPrepared, Prepared>("ai_prepare_sort", { again }, shown);
}

/** Whether an AI's sorting holds against the lists. Nothing is kept of it. */
export async function checkSort(
  answer: string,
): Promise<Ready<SortCheck> | Failed> {
  return ask<SortCheck, Ready<SortCheck>>(
    "next_work_sort_check",
    { answer },
    ready,
  );
}

/** Uses it, on the person's press; it is checked once more first. */
export async function useSort(
  answer: string,
  by: string,
): Promise<Ready<SortCheck> | Failed> {
  return ask<SortCheck, Ready<SortCheck>>(
    "next_work_sort_use",
    { answer, by },
    ready,
  );
}

/** Back to the plain sorting, on the person's press. */
export async function plainSort(): Promise<Ready<null> | Failed> {
  return ask<null, Ready<null>>("next_work_sort_plain", {}, ready);
}

/** The ideas that no design list holds (0.252.0). */
export async function readIdeas(): Promise<Ready<{ ideas: Idea[] }> | Failed> {
  return ask<{ ideas: Idea[] }, Ready<{ ideas: Idea[] }>>(
    "ideas_read",
    {},
    ready,
  );
}

/** What Ask for an unlisted idea would send. Nothing is sent. */
export async function prepareIdea(): Promise<Prepared> {
  return ask<AiPrepared, Prepared>("ai_prepare_idea", {}, shown);
}

type Answered = { ok: boolean; refusal?: string };

/** Keeps the idea in an AI's answer, which the person asked for. */
export async function keepAnswer(
  answer: string,
  by: string,
): Promise<Ready<Answered> | Failed> {
  return ask<Answered, Ready<Answered>>(
    "ideas_answered",
    { answer, by },
    ready,
  );
}

/** Keeps one idea past the newest five, or waves it away, on the person's press. */
export async function settleIdea(
  id: string,
  keep: boolean,
): Promise<Ready<Answered> | Failed> {
  return ask<Answered, Ready<Answered>>("ideas_settle", { id, keep }, ready);
}

/** How far What next goes: 0 shows, 1 suggests, 2 prepares. */
export async function askHowFar(): Promise<Ready<number> | Failed> {
  return ask<number, Ready<number>>("how_far", {}, ready);
}

/** Keeps the person's choice of that, on their press. */
export async function chooseHowFar(
  level: number,
): Promise<Ready<number> | Failed> {
  return ask<number, Ready<number>>("choose_how_far", { level }, ready);
}

/** What is worth saying once about the agent sessions, less what is switched off or put away (0.251.0). Only reads. */
export async function readNotices(): Promise<Ready<Notices> | Failed> {
  return ask<Notices, Ready<Notices>>("notices_read", {}, ready);
}

/** Not now: these are not said again for two weeks, on the person's press. */
export async function notNow(
  keys: readonly string[],
): Promise<Ready<null> | Failed> {
  return ask<null, Ready<null>>("notices_not_now", { keys }, ready);
}

/** Says again everything that was put away, on the person's press. */
export async function bringBack(): Promise<Ready<null> | Failed> {
  return ask<null, Ready<null>>("notices_bring_back", {}, ready);
}

/** Which kinds of notice are switched off. */
export async function noticesOff(): Promise<Ready<NoticeKind[]> | Failed> {
  return ask<NoticeKind[], Ready<NoticeKind[]>>("notices_off", {}, ready);
}

/** Switches one kind on or off, on the person's press. */
export async function chooseNotice(
  kind: NoticeKind,
  on: boolean,
): Promise<Ready<NoticeKind[]> | Failed> {
  return ask<NoticeKind[], Ready<NoticeKind[]>>(
    "notices_choose",
    { kind, on },
    ready,
  );
}

/** Opens the session that left a question standing, in the person's editor, on their press. It writes and sends nothing. */
export async function openAsker(
  key: string,
): Promise<Ready<{ editor: string }> | Failed> {
  return ask<{ editor: string }, Ready<{ editor: string }>>(
    "notice_open",
    { key },
    ready,
  );
}

/** Which session came from which, as a tree (0.251.0). Only reads; some seconds the first time. */
export async function readFamily(
  days: Days,
  onProgress?: OnProgress,
): Promise<Ready<Family> | Failed> {
  return ask<Family, Ready<Family>>(
    "sessions_family",
    { days, onProgress: progressChannel(onProgress) },
    ready,
  );
}
