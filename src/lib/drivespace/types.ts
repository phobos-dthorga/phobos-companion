/** The kit's `drive-space` answers (phobos-modkit 1.385.0, `docs/drive-space.md`), as the page reads them. Sizes are bytes on the disk. */
export type DriveState = "fine" | "low" | "nearly";

export type Drive = {
  root: string;
  name: string;
  /** Stays the same when its letter changes; it names nothing of the person's, so a place's address may hold it. */
  id: string;
  label: string;
  total: number;
  free: number;
  state: DriveState;
  /** When it was last looked at, in Unix seconds; null for never. */
  lastLook: number | null;
};

/** One folder or file of a level, or one of the largest files. */
export type Thing = {
  name: string;
  path: string;
  folder: boolean;
  bytes: number;
  files: number;
  kind: string | null;
  /** What it is, for one thing: "a video". */
  one?: string;
  /** What is known of its kind: whether it can come back. */
  says?: string;
  /** It has a level of its own. */
  opens?: boolean;
  /** Clean up knows it. */
  cleanup?: boolean;
};

export type Crumb = { name: string; at: string };

export type Level = {
  at: string;
  path: string;
  crumbs: Crumb[];
  bytes: number;
  files: number;
  items: Thing[];
  /** Folders and files left out of `items`, and what they hold. */
  more: number;
  moreBytes: number;
  /** Everything too small to be kept by name. */
  restBytes: number;
  /** Where its room first divides, when nearly all of it is in one folder. */
  branchesAt: (Crumb & { bytes: number }) | null;
};

export type Kind = { kind: string; label: string; says: string; bytes: number };

export type Change = {
  path: string;
  folder: boolean;
  before: number;
  after: number;
  change: number;
  kind: string | null;
};

export type Changed = {
  since: number;
  /** How much more is free now; below nothing for less. */
  free: number;
  items: Change[];
  more: number;
};

export type LevelAnswer = {
  drive: Drive;
  takenAt: number;
  seconds: number;
  /** The smallest thing kept by name. */
  least: number;
  level: Level;
  /** What the drive says is taken and the look did not find. */
  gap: number;
  gapMatters: boolean;
  onlineFiles: number;
  notKept?: string;
  // Only with the drive's top.
  kinds?: Kind[];
  largest?: Thing[];
  unread?: { path: string; why: string }[];
  unreadCount?: number;
  changed?: Changed | null;
};
