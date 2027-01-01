import { ask, progressChannel, readKept } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { Answers, JudgeResult, TextsReading, Wanted } from "./types";

/** The texts a repository's players read, those most worth looking at first, read by the host through the kit (only reads). */
export async function readTexts(
  game: string,
  repository: string,
  wanted: Wanted,
  onProgress?: OnProgress,
  /** Whether nothing narrows them yet, so the answer is kept for the next opening; whether **Read again** asked; and whether the
   * program asks by itself, behind the pages (0.253.0). */
  how: { opens?: boolean; fresh?: boolean; ahead?: boolean } = {},
): Promise<{ state: "ready"; reading: TextsReading } | Failed> {
  return ask<TextsReading, { state: "ready"; reading: TextsReading }>(
    "texts_list",
    {
      game,
      repository,
      wanted,
      opens: how.opens ?? false,
      fresh: how.fresh ?? false,
      ahead: how.ahead ?? false,
      onProgress: progressChannel(onProgress),
    },
    (reading) => ({ state: "ready", reading }),
  );
}

/** Keeps the person's answer about one text, for the words they read (`hash`); no answer at all takes theirs back. */
export async function judgeText(
  game: string,
  repository: string,
  id: string,
  hash: string,
  answers: Answers,
  note: string,
): Promise<{ state: "done"; result: JudgeResult } | Failed> {
  return ask<JudgeResult, { state: "done"; result: JudgeResult }>(
    "judge_text",
    { game, repository, judged: { id, hash, ...answers, note } },
    (result) => ({ state: "done", result }),
  );
}

/** The texts the page opens with, as last read (0.213.0); null when none were kept. */
export function keptTexts(game: string, repository: string) {
  return readKept<TextsReading, { state: "ready"; reading: TextsReading }>(
    "texts_list",
    [game, repository],
    (reading) => ({ state: "ready", reading }),
  );
}
