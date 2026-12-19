import { ask, progressChannel } from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { DesignsList } from "./types";

/**
 * How far along each design project is, in every repository that keeps design lists. Only reads. Its progress reaches the page's
 * bar since 0.201.0 (the owner's screen note of 20 Dec 2026: "It definitely needs some kind of progress bar").
 */
export async function readDesigns(
  onProgress?: OnProgress,
): Promise<{ state: "ready"; list: DesignsList } | Failed> {
  return ask<DesignsList, { state: "ready"; list: DesignsList }>(
    "designs_list",
    { onProgress: progressChannel(onProgress) },
    (list) => ({ state: "ready", list }),
  );
}
