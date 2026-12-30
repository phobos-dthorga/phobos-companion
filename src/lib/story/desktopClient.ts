import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { Choice } from "./presentation";
import type { Story } from "./types";

type Ready = { state: "ready"; story: Story };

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
