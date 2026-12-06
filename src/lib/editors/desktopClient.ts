import { Channel } from "@tauri-apps/api/core";
import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type {
  AddonInstalled,
  AddonStatus,
  AddonsReading,
  InstallResult,
  EditorNews,
  EditorPlace,
  FollowPlace,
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

/**
 * Starts following the person's editor (0.147.0): where it is now, and each change after through `onNews`, as long as the window is
 * open. Outside the desktop program there is nothing to follow.
 */
export async function watchEditors(
  onNews: (news: EditorNews) => void,
): Promise<
  { state: "ready"; place: FollowPlace | null } | Failed | { state: "browser" }
> {
  if (inBrowser()) return BROWSER;
  const channel = new Channel<EditorNews>();
  channel.onmessage = onNews;
  return ask<FollowPlace | null, { state: "ready"; place: FollowPlace | null }>(
    "watch_editors",
    { onEvent: channel },
    (place) => ({ state: "ready", place }),
  );
}

/** Brings the window to the front, for a place the editor asked for that the window has read as its own. */
export async function comeForward(): Promise<void> {
  if (inBrowser()) return;
  await ask<null, null>("editor_come_forward", {}, () => null);
}

/** Whether the window follows the editor (0.147.0; Settings, on by default). Outside the desktop program, never. */
export async function readFollowAlong(): Promise<boolean> {
  if (inBrowser()) return false;
  const answer = await ask<boolean, boolean>("follow_along_on", {}, (on) => on);
  return answer === true;
}

/** Keeps the person's choice of following their editor; the setting as it now stands, or the failure. */
export async function chooseFollowAlong(
  on: boolean,
): Promise<{ state: "ready"; on: boolean } | Failed> {
  return ask<boolean, { state: "ready"; on: boolean }>(
    "choose_follow_along",
    { on },
    (kept) => ({ state: "ready", on: kept }),
  );
}

/** The editors that take the D'thorga add-on, and what this program came with (0.151.0). */
export async function readAddons(): Promise<AddonsReading> {
  if (inBrowser()) return BROWSER;
  return ask<AddonStatus, AddonsReading>(
    "editor_addons_status",
    {},
    (status) => ({
      state: "ready",
      status,
    }),
  );
}

/** Installs the add-on this program came with into one editor, on the person's press; the host checks the file first. */
export async function installAddon(editor: string): Promise<InstallResult> {
  return ask<AddonInstalled, InstallResult>(
    "install_editor_addon",
    { editor },
    (installed) => ({ state: "installed", installed }),
  );
}
