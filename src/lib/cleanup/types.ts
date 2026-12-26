/** One group of what the tools, builds and tests left behind (phobos-modkit 1.50.0 cleanup). */
export type CleanupGroup = {
  group: string;
  items: number;
  bytes: number;
  /** What the group holds, when some of it is packed (0.221.0): `bytes` is only what removing it would free. */
  plain?: number | null;
  why: string;
};

/** What could go, by group, largest first, across the repositories with their own rules. */
export type CleanupListing = {
  groups: CleanupGroup[];
  bytes: number;
  daemons: number;
  repositories: string[];
  notes: string[];
};
