/** What the tools give of the settings a game's mods have saved (phobos-modkit 1.336.0, `rimworld-settings`; 0.220.0). */

export type Owner = {
  name: string;
  packageId: string;
  folder: string;
  source: string;
  workshopId: string | null;
};

export type Value = {
  key: string;
  /** What the settings window calls it, where the mod's own code could be read. */
  label: string | null;
  /** The value, or words saying it is hidden. */
  value: string;
  /** It looks like a key or a password: never here until asked for. */
  hidden: boolean;
  default: string | null;
};

/** One mod's saved settings: a file, or its part of a file several mods share. */
export type Saved = {
  key: string;
  file: string;
  folder: string;
  label: string;
  state: "active" | "not active" | "not installed";
  saved: string;
  mod: Owner | null;
  /** For a mod no longer here: the installed one that keeps the same settings under a new folder. */
  likelyOwner: Owner | null;
  problem: string | null;
  count: number;
  within: string | null;
  /** Whether a repository of the person's says what these settings start at. */
  known: boolean;
  values?: Value[];
  atDefault?: { key: string; label: string | null; default: string }[];
};

export type SavedList = {
  files: Saved[];
  others: { name: string; what: string }[];
  notes?: string[];
};

export type ChangedValue = {
  key: string;
  label: string | null;
  /** Null: at its default, so not in the file. */
  before: string | null;
  after: string | null;
  hidden: boolean;
};

export type ChangedMod = {
  key: string;
  label: string;
  mod: Owner | null;
  count: number;
  values: ChangedValue[];
};

export type Change = {
  /** When the safe copies found it, `20261203-120000` in the PC's own time; null for since the last of them. */
  at: string | null;
  file: string;
  gone: boolean;
  /** The time to ask for the older content by. */
  from: string;
  /** When the game wrote what it holds since. */
  written: string | null;
  mods: ChangedMod[];
};

export type Changes = { changes: Change[]; limits: string };

export type Between = {
  mods: (ChangedMod & { file: string; gone: boolean })[];
  /** Files no copy reaches back far enough for. */
  unknown: string[];
  limits: string;
};

export type PutBack = {
  file: string;
  from: string;
  /** The file's state now: what the yes is for. */
  current: string;
  same: boolean;
  /** Why now is no time for it, such as a running game. */
  whyNot: string | null;
  applied: boolean;
  kept: string | null;
  mods: ChangedMod[];
};
