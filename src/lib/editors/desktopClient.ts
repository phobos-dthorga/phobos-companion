import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type {
  EditorPlace,
  EditorStatus,
  EditorsReading,
  Opened,
  OpenResult,
} from "./types";

/** Every code editor the program knows, which are on this computer, the person's choice and the one in use (0.147.0). */
export async function readEditors(): Promise<EditorsReading> {
  if (inBrowser()) return BROWSER;
  return ask<EditorStatus, EditorsReading>("editors_status", {}, (status) => ({
    state: "ready",
    status,
  }));
}

/** Keeps the person's choice of editor; null goes back to the first found. */
export async function chooseEditor(
  editor: string | null,
): Promise<EditorsReading> {
  return ask<EditorStatus, EditorsReading>(
    "choose_editor",
    { editor },
    (status) => ({ state: "ready", status }),
  );
}

/** Opens a file of one of the game's repositories at a line, in the person's editor. The host checks the file is inside it. */
export async function openInEditor(place: EditorPlace): Promise<OpenResult> {
  return ask<Opened, OpenResult>(
    "open_in_editor",
    {
      game: place.game,
      repository: place.repository,
      file: place.file,
      line: Math.max(1, Math.round(place.line)),
      column: place.column ? Math.max(1, Math.round(place.column)) : null,
    },
    (opened) => ({ state: "opened", opened }),
  );
}
