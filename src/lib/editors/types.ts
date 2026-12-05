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
