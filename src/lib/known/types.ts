/** How sure a joined statement is (`docs/joined-statements.md`): both sides hold one key, by time, by name, or it can't be told. */
export type Sure = "exact" | "time" | "name" | "unknown";

/** What a statement asks of the reader. Its words say it too, so nothing rests on this alone. */
export type Tone = "plain" | "look" | "good" | "warn";

/** What fills a statement's words. */
export type Values = Record<string, string | number | boolean | string[]>;

/** The one line a page shows for a thing (phobos-modkit 1.394.0, `known`). `words` are the kit's own, for a kind not known here. */
export type Line = {
  id: string;
  kind: string;
  words: string;
  values: Values;
  sure: Sure;
  tone: Tone;
};

/** Where a statement leads: its `kind`, and what names the thing there. */
export type Lead = {
  kind: string;
  id?: string;
  repository?: string;
  product?: string;
  version?: string;
  changelog?: string;
  /** A mod of ours, by its folder; another author's, by its package ID. */
  folder?: string;
  package?: string;
  record?: string;
  file?: string;
  line?: number;
};

/** One statement of the full account: the line, where it came from, when that was read and where it leads. */
export type Statement = Line & {
  source: string;
  read: string;
  to: Lead[];
  line: boolean;
};

/** A page of lines: each thing that has one, by its ID, or by its changelog and version. */
export type Lines = {
  repository?: string;
  game?: string | null;
  read: string;
  supported?: boolean;
  things: { id?: string; changelog?: string; version?: string; line: Line }[];
  limits: string[];
};

/** Everything known about one thing. */
export type Account = {
  repository?: string;
  game?: string | null;
  read: string;
  /** False where the game's tools have no reader of its records; `limits` then says why. */
  supported?: boolean;
  thing?: { id?: string; title?: string };
  statements?: Statement[];
  limits?: string[];
};

export type Kind = "rows" | "versions" | "faults" | "mods";

/** The one thing asked about, as the page's address names it. */
export type Thing = {
  kind: Kind;
  repository?: string;
  id?: string;
  changelog?: string;
  version?: string;
};
