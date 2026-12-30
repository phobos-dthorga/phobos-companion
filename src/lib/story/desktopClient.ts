import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { Choice } from "./presentation";
import type { LastWords, Story } from "./types";

type Ready = { state: "ready"; story: Story };
type Said = { state: "ready"; words: LastWords };

/** What one session said last by a moment: a conversation's own words, asked for only on a press, and held only while they show. */
export async function readLastWords(
  session: string,
  until: string,
): Promise<Said | Failed> {
  return ask<LastWords, Said>(
    "story_last_words",
    { session, until },
    (words) => ({ state: "ready", words }),
  );
}

/** What every agent session did in one stretch of time. Only reads; some seconds, longer for a week. */
export async function readStory(
  choice: Choice,
  onProgress?: OnProgress,
): Promise<Ready | Failed> {
  return ask<Story, Ready>(
    "story_show",
    {
      hours: choice.kind === "hours" ? choice.hours : null,
      night: choice.kind === "night" ? choice.from : null,
      onProgress: progressChannel(onProgress),
    },
    (story) => ({ state: "ready", story }),
  );
}
