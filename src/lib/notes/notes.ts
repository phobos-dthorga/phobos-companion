/**
 * Screen notes, "something's off" (0.22.0; docs/later.md, item 1): what the window sends with a note's picture, and what Home
 * reads back. The host writes each note into its own folder; agent sessions read them with the kit's `screen-notes list`.
 */

import type { SentEditing } from "./editing";

/** Something that looks wrong, or a question for a session (0.130.0). */
export type NoteKind = "off" | "question";

/** The most text of a part a question carries: it travels in the request's header, and the host refuses more. */
export const SHOWN_MAX = 8000;

/** What the window knows of the page when the note is taken; the host adds the time and the program's version. */
export interface NoteRequest {
  /** The owner's local time, 20261119-101500: the note's name. */
  stamp: string;
  game: string;
  page: string;
  address: string;
  words: string;
  width: number;
  height: number;
  kind: NoteKind;
  /** The text of the part a question is about; empty for a whole page. */
  shown: string;
  /** The text being edited there (0.225.0), where the page has an editor of its own. */
  editing: SentEditing | null;
  mayChange: MayChange | null;
}

/** The files a note's reader may change without asking first (0.225.0): the person's own tick. */
export type MayChange = { repository: string; files: string[] };

/** Whether a note can open in a session's panel in the person's editor (0.225.0), or what is missing. */
export type SessionWay =
  | { state: "ready"; panel: string; editor: string }
  | { state: "no-panel"; panel: string; editor: string }
  | { state: "no-editor" }
  | { state: "off" };

/** A note just saved: its name, and the folder the line for the clipboard names. */
export interface SavedNote {
  id: string;
  folder: string;
}

export interface Note {
  id: string;
  /** When, in UTC (ISO). */
  time: string;
  game: string;
  page: string;
  address: string;
  words: string;
  kind: NoteKind;
  has_picture: boolean;
  /** The files it lets a session change; absent from a host before 0.225.0. */
  may_change?: MayChange | null;
  resolved: { time: string; how: string } | null;
}

export interface Notes {
  open: Note[];
  /** The newest few dealt with. */
  dealt: Note[];
  dealt_count: number;
}

/** A part's text as a question carries it: no empty lines, and cut short, saying so, past the most the host takes. */
export function shownText(text: string): string {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
  const letters = Array.from(lines);
  return letters.length <= SHOWN_MAX
    ? lines
    : `${letters.slice(0, SHOWN_MAX - 1).join("")}…`;
}

/** The most letters a part's name takes where it is a title. */
const NAME_MAX = 80;

/** A fault's or a recording's own words as a name: one line, cut short, saying so. The whole of it goes as the part's text. */
export function nameOf(text: string): string {
  const letters = Array.from(text.replace(/\s+/g, " ").trim());
  return letters.length <= NAME_MAX
    ? letters.join("")
    : `${letters
        .slice(0, NAME_MAX - 1)
        .join("")
        .trimEnd()}…`;
}

/**
 * All the text of a part, the folded-away lines included: each is opened, read and folded again before anything is drawn. A part
 * marked `data-ask="as-shown"` gives only what is on screen.
 */
export function textOf(element: HTMLElement): string {
  if (element.dataset.ask === "as-shown") return shownText(element.innerText);
  const folded = [
    ...element.querySelectorAll<HTMLDetailsElement>("details:not([open])"),
  ];
  for (const part of folded) part.open = true;
  const text = element.innerText;
  for (const part of folded) part.open = false;
  return shownText(text);
}

/** A note's name from the owner's own clock: 20261119-101500, so notes sort by when they were taken. */
export function noteStamp(when: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    `${when.getFullYear()}${two(when.getMonth() + 1)}${two(when.getDate())}-` +
    `${two(when.getHours())}${two(when.getMinutes())}${two(when.getSeconds())}`
  );
}
