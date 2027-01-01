import type { ChartBlockData } from "../reports/types";

/** What a game writes and what Steam records about it (the kit's `game-files report`). Times in seconds since 1970, or ISO. */
export interface GameFiles {
  name: string;
  game: {
    appId: number;
    name: string;
    buildId: string | null;
    lastUpdatedAt: string;
    lastPlayedAt: string;
    sizeOnDisk: number | null;
  } | null;
  places: { data: string | null; saves: string | null; screenshots: string[] };
  changed: {
    since: string;
    sinceLastPlayed: boolean;
    gameUpdated: boolean;
    workshop: {
      id: string;
      title: string | null;
      bytes: number;
      updated: number;
      updatedAt: string;
    }[];
    workshopCount: number;
    workshopInstalled: number;
    /** phobos-modkit 1.51.0: compared with the launch before the last, when asked for and known. */
    sincePrevious?: boolean;
    previousLaunchAt?: string;
    launchesSeen?: number;
  };
  saves: {
    list: {
      name: string;
      file: string;
      bytes: number;
      modified: number;
      auto: boolean;
      folder: boolean;
    }[];
    count: number;
    bytes: number;
    autosaves: number;
  };
  screenshots: {
    list: {
      path: string;
      name: string;
      bytes: number;
      taken: number;
      source: string;
    }[];
    count: number;
    bytes: number;
  };
  space: {
    data: { name: string; files: number; bytes: number; folder: boolean }[];
    dataBytes: number;
    install: number | null;
    workshop: number;
  };
}

/** How far back "what changed" looks: since the last launch, or a day or a week. */
export type Since = "launch" | "day" | "week";

/** One start of the game (phobos-modkit 1.394.0's `game-files extras`): when it was ready, and how long it took where that is known. */
export interface GameStart {
  id: string;
  ready: string;
  seconds: number | null;
  /** Why it could not be timed, in the kit's words; empty when it was. */
  why: string;
  mods: number | null;
}

/** Something the person made in the game: a file, or a folder that holds it, with a picture only where the game saved one. */
export interface MadeThing {
  id: string;
  kind: string;
  name: string;
  file: string;
  path: string;
  folder: boolean;
  saved: string;
  bytes: number;
  picture: string | null;
}

/** What only some games have: each is null where this one has none, and the page then shows nothing of it. */
export interface GameExtras {
  starts: {
    measures: string;
    source: string;
    /** When the record of starts begins. */
    since: string;
    count: number;
    timed: number;
    median: number | null;
    /** Newest first. */
    list: GameStart[];
  } | null;
  made: {
    list: MadeThing[];
    count: number;
    bytes: number;
    folders: string[];
  } | null;
  /** The kit's own chart of the starts; null with fewer than two timed. */
  chart: ChartBlockData | null;
}
