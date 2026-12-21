/** One try of a pick (phobos-modkit 1.83.0 `picks list`): its file, made absolute, and whether it is on this PC. */
export type PickTry = {
  id: string;
  label: string;
  path: string;
  note: string;
  there: boolean;
  /** Up to four other files to look at or hear beside it, never shipped (kit 1.176.0, shown since 0.143.0). */
  also?: { label: string; path: string; there: boolean }[];
  /** For a try shown in a slot's one pick (0.96.0): the card it belongs to, and its id there. */
  card?: string;
  cardTry?: string;
};

/** A picture or a sound waiting for the owner to pick one of its tries. */
export type Pick = {
  id: string;
  title: string;
  kind: "picture" | "sound";
  /** The file a pick would replace, or null for something new. */
  inUse: string | null;
  inUseThere: boolean;
  tries: PickTry[];
  context: string;
  from: string;
  asked: string;
  /**
   * The owner's pick so far: a try's id or "none"; the last one decides. Since kit 1.302.0 (0.203.0) also every try picked, best
   * first (`ranked`, whose first is `pick`), and what they mean (`use`).
   */
  answer: {
    pick: string;
    ranked?: string[];
    use?: Use;
    words: string;
    time: string;
  } | null;
  /** The file it ships as (kit 1.125.0): cards of one slot are one pick (0.96.0). */
  slot?: string;
  /** Its picked try is the file in use, byte for byte (kit 1.125.0). */
  inGame?: boolean;
  /** For a slot's one pick (0.96.0): how many cards it joins. */
  cards?: number;
};

/** A colour a game's pictures are seen on, offered beside the Companion's own grounds. */
export type Ground = { name: string; colour: string };

export type PicksList = {
  waiting: number;
  /** Picks already in the game, settled by themselves as the list was read (0.96.0). */
  settledByItself?: string[];
  repositories: {
    repository: string;
    root: string;
    grounds: Ground[];
    picks: Pick[];
    /** Why the kit could not read this repository's picks file; it then has no picks (kit 1.282.0; absent when read). */
    refusal?: string;
  }[];
};

export type PickResult = { ok: boolean; refusal: string | null };

/** The answer kept when none of the tries will do. */
export const NONE = "none";

/**
 * What several tries picked mean (0.203.0, kit 1.302.0; the owner's choice each time): "top", the first ships and the rest steer
 * the next tries, or "all", every one ships, as variants, in that order.
 */
export type Use = "top" | "all";
export const TOP: Use = "top";
export const ALL: Use = "all";
