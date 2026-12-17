import type { Failure, Waiting, Pending } from "../shell/types";

/** One entry of a changelog, as phobos-modkit reads it. */
export type ChangelogEntry = {
  version: string;
  section: string;
  text: string;
  lead: string;
  aboutSaves: boolean;
  /** The commit that wrote it, its hash's first 12 characters, or null when no commit holds it yet (kit 1.26.0). */
  commit?: string | null;
};

export type ChangelogVersion = {
  version: string;
  /** What follows the version in its heading, such as "2026-11-18 - Draft". */
  heading: string;
  summary: string;
  entries: ChangelogEntry[];
};

/** One changelog of a repository: a mod's, or the repository's own. */
export type ChangelogList = {
  changelog: string;
  product: string;
  versionsInAll: number;
  versions: ChangelogVersion[];
};

export type RepositoryChanges = {
  repository: string;
  changelogs: ChangelogList[];
};

/** One line of a diff: added, removed or unchanged, with its line number on each side. */
export type DiffLine = {
  kind: "+" | "-" | " ";
  old: number | null;
  new: number | null;
  text: string;
};

export type Hunk = { header: string; lines: DiffLine[] };

export type FileKind = "code" | "data" | "words" | "other";

export type FileChange = {
  path: string;
  oldPath: string | null;
  change: "added" | "changed" | "removed" | "renamed";
  kind: FileKind;
  /** What the file is (csharp, lua, xml...), named by the kit; never a colour. */
  language: string;
  binary: boolean;
  additions: number;
  deletions: number;
  hunks: Hunk[];
  truncated: boolean;
  /** What a file that isn't text is (phobos-modkit 1.78.0); null for text, absent from an older kit. */
  media?: MediaKind | null;
  /** Its bytes before and after the change; null on the side where it did not exist. */
  sizeBefore?: number | null;
  sizeAfter?: number | null;
  /** The file is a submodule's pin (kit 1.280.0): its commits are listed under Inside. Absent from an older kit. */
  submodule?: boolean;
};

/** One commit inside a submodule whose pin moved (kit 1.280.0). */
export type InsideCommit = {
  hash: string;
  time: string | null;
  author: string;
  subject: string;
  files: number;
  additions: number;
  deletions: number;
  /** The first paths it changed, at most 40. */
  paths: string[];
  /** The changelog entries it wrote, by changelog, first lines as written. */
  changelogs: { changelog: string; entries: string[] }[];
};

/** A submodule whose pin the commit moved, and the submodule's own commits between the pins (kit 1.280.0). */
export type InsideMove = {
  path: string;
  old: string | null;
  new: string | null;
  direction:
    "forward" | "back" | "sideways" | "added" | "removed" | "same" | null;
  commits: InsideCommit[];
  commitsInAll: number;
  /** Why nothing is listed, in words; null when the commits are. */
  reason: string | null;
};

export type MediaKind =
  | "picture"
  | "texture"
  | "sound"
  | "video"
  | "model"
  | "font"
  | "document"
  | "archive"
  | "program"
  | "other";

/** The code behind one changelog entry (phobos-modkit `changes entry`, kit 1.24.0). */
export type EntryCodeData = {
  repository: string;
  changelog: string;
  /** Null when the entry is in no commit yet: the files are then the uncommitted changes. */
  commit: {
    hash: string;
    time: string | null;
    author: string;
    subject: string;
  } | null;
  /** The other entries the same commit wrote, as written. */
  writtenWith: string[];
  files: FileChange[];
  filesLeftOut: number;
  additions: number;
  deletions: number;
  /** Each submodule whose pin the commit moved (kit 1.280.0); absent from an older kit. */
  inside?: InsideMove[];
};

export type EntryCode = {
  found: boolean;
  refusal: string | null;
  code: EntryCodeData;
  command_line: string;
};

/** Which entry's code to show: where its changelog is, and the entry itself. */
export type EntryRequest = {
  repository: string;
  changelog: string;
  product: string;
  entry: Pick<ChangelogEntry, "version" | "section" | "text" | "lead">;
  /** A commit to show whole, with every entry it wrote, instead of looking the entry up: a fact on the Timeline page names one. */
  commit?: string | null;
};

export type ChangesReading =
  Waiting | { state: "ready"; repositories: RepositoryChanges[] };

export type EntryCodeReading = Pending | { state: "ready"; found: EntryCode };
