import { ask } from "../shell/desktopClient";
import { joinParts } from "./capture";
import type { Failed } from "../shell/types";

/** Saves a picture into the owner's Pictures, in the Companion's own folder, a long page's in parts (0.187.0); where the first went. */
export async function savePicture(
  parts: Uint8Array[],
  name: string,
): Promise<{ state: "ready"; path: string } | Failed> {
  const { body, sizes } = joinParts(parts);
  return ask<string, { state: "ready"; path: string }>(
    "save_picture",
    body,
    (path) => ({ state: "ready", path }),
    {
      headers: {
        "x-picture-name": encodeURIComponent(name),
        "x-picture-parts": sizes,
      },
    },
  );
}

/** Shows a saved picture in the file manager. */
export async function showPicture(
  path: string,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("show_picture", { path }, () => ({
    state: "ready",
  }));
}

/**
 * The engine's own picture of the window as it shows, PNG bytes (0.194.2), for a plugin's page in its locked frame, which the
 * window cannot draw itself; null where it cannot be had (not on Windows, or the engine refused).
 */
export async function pictureOfView(): Promise<Uint8Array | null> {
  const answer = await ask<ArrayBuffer, { state: "ready"; bytes: Uint8Array }>(
    "picture_of_view",
    {},
    (bytes) => ({ state: "ready", bytes: new Uint8Array(bytes) }),
  );
  return answer.state === "ready" ? answer.bytes : null;
}
