/** One crash dump Windows kept, as the tools name it; never opened by the program (0.105.0). */
export type Dump = {
  file: string;
  program: string;
  /** When Windows wrote it, ISO in UTC. */
  time: string;
  size: number;
};

/** The crash dumps kept and whether a look for zero-filled files is due (phobos-modkit 1.138.0). */
export type CrashStatus = {
  lastShutdown: string | null;
  lastCheck: string | null;
  due: boolean;
  days: number;
  dumps: Dump[];
};

/** One file a crash left empty or filled with zeros, with what the tools say puts it right. */
export type ZeroedFile = {
  path: string;
  kind: string;
  repository: string;
  size: number;
  advice: string;
  restorable: boolean;
  /** What is wrong with it, in the tools' words (phobos-modkit 1.193.0); empty from an older kit. */
  what: string;
  /** The session that claimed it on the claims board, so was writing it at the cut (phobos-modkit 1.192.0). */
  claimedBy: string | null;
};

/** A game whose Steam Workshop folder, or Steam's record of it, went after the cut (0.190.0; phobos-modkit 1.268.0). */
export type WorkshopGone = {
  game: string;
  appId: number;
  folder: string;
  /** The mods in the folder now; null when the folder is gone. */
  items: number | null;
  /** The mods Steam's record lists; null when the record is gone. */
  steamRecord: number | null;
  /** The mods the safe copies hold of it, and when they were last copied. */
  copied: number;
  copiedAt: string | null;
  /** Whether the safe copies can give them back. */
  restorable: boolean;
  /** What is wrong, and how the mods come back, each a sentence in the tools' words. */
  problems: string[];
  recover: string[];
};

/** What a look after a crash found. */
export type CrashLook = {
  lastShutdown: string | null;
  days: number;
  files: ZeroedFile[];
  /** Games whose Workshop went (0.190.0); empty from an older kit. */
  workshop: WorkshopGone[];
};

/** What restoring a game's Workshop mods from the safe copies did (0.191.0). */
export type WorkshopBack = {
  game: string;
  folder: string;
  restored: number;
  same: number;
  kept: number;
  mods: number;
};

/** What Put back did (0.123.0): the files written back from the last commit, and those a fresh look still finds. */
export type PutBack = { restored: string[]; files: ZeroedFile[] };
