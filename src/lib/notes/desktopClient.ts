import { joinParts } from "../pictures/capture";
import { ask } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { NoteRequest, Notes, SavedNote, SessionWay } from "./notes";

/**
 * Saves a screen note: the page's picture as the body, a long page's parts one after another (0.187.0), what the window knows of
 * the page in a header. The note's name and folder.
 */
export async function saveScreenNote(
  parts: Uint8Array[],
  note: NoteRequest,
): Promise<{ state: "ready"; saved: SavedNote } | Failed> {
  const { body, sizes } = joinParts(parts);
  return ask<SavedNote, { state: "ready"; saved: SavedNote }>(
    "save_screen_note",
    body,
    (saved) => ({ state: "ready", saved }),
    {
      headers: {
        "x-screen-note": encodeURIComponent(JSON.stringify(note)),
        "x-picture-parts": sizes,
      },
    },
  );
}

/** The screen notes: open ones newest first, and the newest dealt with. */
export async function readScreenNotes(): Promise<
  { state: "ready"; notes: Notes } | Failed
> {
  return ask<Notes, { state: "ready"; notes: Notes }>(
    "screen_notes_list",
    {},
    (notes) => ({ state: "ready", notes }),
  );
}

/** Shows a note's picture in the file manager. */
export async function showScreenNote(
  id: string,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("show_screen_note", { id }, () => ({
    state: "ready",
  }));
}

type Way = { state: "ready"; way: SessionWay } | Failed;
const way = (found: SessionWay) => ({ state: "ready" as const, way: found });

/** Whether a note can open in a session's panel in the person's editor (0.225.0). Only looks. */
export async function readSessionWay(): Promise<Way> {
  return ask<SessionWay, Way>("note_session_way", {}, way);
}

/** Opens that panel with the note's words in its box, on the person's press. They are not sent. */
export async function startInPanel(id: string): Promise<Way> {
  return ask<SessionWay, Way>("note_session_start", { id }, way);
}

/** A note's words for a session, as the tool kit gives them. */
export async function noteSessionWords(
  id: string,
): Promise<{ state: "ready"; words: string } | Failed> {
  return ask<string, { state: "ready"; words: string } | Failed>(
    "note_session_words",
    { id },
    (words) => ({ state: "ready", words }),
  );
}

/** The person's home folder, hidden in a report's picture (0.100.0); null when it can't be known. */
export async function readHome(): Promise<string | null> {
  const answer = await ask<
    string | null,
    { state: "ready"; home: string | null } | Failed
  >("report_home", {}, (home) => ({ state: "ready", home }));
  return answer.state === "ready" ? answer.home : null;
}

/** The GitHub issue a report would open, built by the host from these words (0.100.0). Nothing leaves. */
export async function previewReport(
  words: string,
  page: string,
  parts = 1,
): Promise<
  { state: "ready"; report: { title: string; body: string } } | Failed
> {
  return ask<
    { title: string; body: string },
    { state: "ready"; report: { title: string; body: string } } | Failed
  >("report_preview", { words, page, parts }, (report) => ({
    state: "ready",
    report,
  }));
}

/**
 * Saves the picture in the Pictures folder, a long page's in parts (0.187.0), and opens GitHub's new-issue page, filled in
 * (0.100.0). Returns the first picture's name.
 */
export async function openReport(
  parts: Uint8Array[],
  words: string,
  page: string,
): Promise<{ state: "ready"; picture: string } | Failed> {
  const { body, sizes } = joinParts(parts);
  return ask<string, { state: "ready"; picture: string } | Failed>(
    "report_open",
    body,
    (saved) => ({ state: "ready", picture: saved }),
    {
      headers: {
        "x-report-words": encodeURIComponent(words),
        "x-report-page": encodeURIComponent(page),
        "x-picture-parts": sizes,
      },
    },
  );
}
