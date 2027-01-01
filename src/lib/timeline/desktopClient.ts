import {
  ask,
  BROWSER,
  inBrowser,
  progressChannel,
  readKept,
} from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Report } from "../reports/types";
import type { Failed } from "../shell/types";
import type {
  AsItStood,
  CrashReading,
  GameCrash,
  StoodReading,
  StoodRequest,
  Timeline,
  TimelineReading,
} from "./types";

/** Every fact about a game's products over time, read by the host through the kit. */
export async function readTimeline(
  game: string,
  onProgress?: OnProgress,
): Promise<TimelineReading> {
  if (inBrowser()) return BROWSER;
  return ask<Timeline, TimelineReading>(
    "timeline",
    { game, onProgress: progressChannel(onProgress) },
    (timeline) => ({ state: "ready", timeline }),
  );
}

/** A changelog as it stood at a commit, or at a moment. The host checks the request. */
export async function readAsItStood(
  game: string,
  request: StoodRequest,
  onProgress?: OnProgress,
): Promise<StoodReading> {
  return ask<AsItStood, StoodReading>(
    "as_it_stood",
    {
      game,
      repository: request.repository,
      changelog: request.changelog,
      commit: request.commit,
      when: request.commit ? null : request.when,
      onProgress: progressChannel(onProgress),
    },
    (found) => ({ state: "ready", found }),
  );
}

/** The game's crashes that left a file on this PC, read beside the facts (0.253.0). */
export async function readCrashes(
  game: string,
): Promise<{ state: "ready"; crashes: GameCrash[] } | Failed> {
  return ask<
    { crashes: GameCrash[] },
    { state: "ready"; crashes: GameCrash[] }
  >("game_crashes", { game }, (found) => ({
    state: "ready",
    crashes: found.crashes,
  }));
}

/** One listed crash read in full. The host reads only a file the list named. */
export async function readCrash(path: string): Promise<CrashReading> {
  return ask<Report, { state: "ready"; report: Report }>(
    "game_crash",
    { path },
    (report) => ({ state: "ready", report }),
  );
}

/** The timeline as last read (0.213.0); null when none was kept. */
export function keptTimeline(game: string) {
  return readKept<Timeline, TimelineReading>(
    "timeline",
    [game],
    (timeline) => ({
      state: "ready",
      timeline,
    }),
  );
}
