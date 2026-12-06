import type { Failed, Waiting } from "../shell/types";

/** One code editor the program knows (config/editors.json): whether it is on this computer, and where. */
export type EditorRow = {
  id: string;
  label: string;
  /** Where its program is, or null when it is not on this computer. The system's own choice is always here, with no path. */
  found: string | null;
  /** Whether it can be sent to the line, or only opens the file. */
  goesToLine: boolean;
  system: boolean;
};

export type EditorStatus = {
  editors: EditorRow[];
  /** The person's choice, or null until they choose: the first found is used then. */
  chosen: string | null;
  /** The one a press uses now. */
  inUse: string | null;
};

export type EditorsReading = Waiting | { state: "ready"; status: EditorStatus };

/** What a press of Open in your editor did. */
export type Opened = {
  editor: string;
  label: string;
  /** Whether the editor went to the line, or only opened the file. */
  atLine: boolean;
  line: number;
};

/** A file and a line inside one of the game's repositories: what the button opens. */
export type EditorPlace = {
  game: string;
  repository: string;
  file: string;
  line: number;
  column?: number;
};

export type OpenResult = { state: "opened"; opened: Opened } | Failed;

/** Where the person's editor is (0.147.0), as the kit's language server writes it in `editors/following.json`. */
export type FollowPlace = {
  editor: string;
  at: string;
  seq: number;
  /** The repository's name as the games list holds it, and the game's id. */
  repository: string;
  game: string;
  /** Relative to the repository, with forward slashes; the line and column count from 1. */
  file: string;
  line: number;
  column: number;
  /** The thing of the Code map that holds the line, or null where none does. */
  thing: { id: string; name: string; kind: string } | null;
};

/** What the host tells the window as the editor moves, or asks for a place. */
export type EditorNews =
  | { kind: "following"; place: FollowPlace | null }
  | { kind: "open"; address: string };

/** One editor that takes the D'thorga add-on (0.151.0): whether it is here, and the versions it has and this program came with. */
export type AddonRow = {
  editor: string;
  label: string;
  found: boolean;
  carried: string | null;
  installed: string | null;
  /** Whether the editor's folder says which version it has (Visual Studio's does not). */
  knowsInstalled: boolean;
  /** False for an installer with a window of its own, which the person answers there. */
  waits: boolean;
};

export type AddonStatus = {
  /** Whether this program came with the add-ons: an installed one does; a developer's build does not. */
  carried: boolean;
  /** Whether it carries the Python the add-ons can use. */
  python: boolean;
  rows: AddonRow[];
};

export type AddonsReading = Waiting | { state: "ready"; status: AddonStatus };

/** What a press of Install did. */
export type AddonInstalled = {
  editor: string;
  label: string;
  version: string;
  openedWindow: boolean;
  said: string;
};

export type InstallResult =
  { state: "installed"; installed: AddonInstalled } | Failed;
