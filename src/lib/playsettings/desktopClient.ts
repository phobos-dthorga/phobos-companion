import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { Between, Changes, PutBack, Saved, SavedList } from "./types";

type Answer<T> = {
  available: boolean;
  ok: boolean;
  refusal: string | null;
  data: T;
};

/** What a reading gave: its data, a refusal in words, or word that this game's tools have none. */
export type Read<T> =
  | { state: "ready"; data: T }
  | { state: "refused"; reason: string }
  | { state: "none" };

function read<T>(answer: Answer<T>): Read<T> {
  if (!answer.available) return { state: "none" };
  if (!answer.ok) return { state: "refused", reason: answer.refusal ?? "" };
  return { state: "ready", data: answer.data };
}

/** Every mod with saved settings, without their values. Only reads. */
export function readSaved(
  game: string,
  onProgress?: OnProgress,
): Promise<Read<SavedList> | Failed> {
  return ask<Answer<SavedList>, Read<SavedList>>(
    "play_settings",
    { game, onProgress: progressChannel(onProgress) },
    read,
  );
}

/** One mod's values, by its package ID or what the list names it by. Only reads. */
export function readOne(
  game: string,
  which: string,
): Promise<Read<{ files: Saved[] }> | Failed> {
  return ask<Answer<{ files: Saved[] }>, Read<{ files: Saved[] }>>(
    "play_settings_one",
    { game, which, onProgress: progressChannel() },
    read,
  );
}

/** One value that looks like a key or a password, on the person's press. */
export function showHidden(
  game: string,
  file: string,
  setting: string,
): Promise<{ state: "ready"; value: string } | Failed> {
  return ask<string, { state: "ready"; value: string }>(
    "play_settings_show",
    { game, file, setting },
    (value) => ({ state: "ready", value }),
  );
}

/** What changed and when, newest first. Only reads. */
export function readChanges(
  game: string,
  onProgress?: OnProgress,
): Promise<Read<Changes> | Failed> {
  return ask<Answer<Changes>, Read<Changes>>(
    "play_settings_changes",
    { game, onProgress: progressChannel(onProgress) },
    read,
  );
}

/** What differs between two days, the later one now when it is empty. Only reads. */
export function readBetween(
  game: string,
  first: string,
  second: string,
  onProgress?: OnProgress,
): Promise<Read<Between> | Failed> {
  return ask<Answer<Between>, Read<Between>>(
    "play_settings_between",
    {
      game,
      first,
      second: second || null,
      onProgress: progressChannel(onProgress),
    },
    read,
  );
}

/** What putting a file back would change; with `expect`, from that preview, putting it back. */
export function putBack(
  game: string,
  file: string,
  from: string,
  expect: string | null,
): Promise<Read<PutBack> | Failed> {
  return ask<Answer<PutBack>, Read<PutBack>>(
    "play_settings_put_back",
    { game, file, from, expect },
    read,
  );
}
