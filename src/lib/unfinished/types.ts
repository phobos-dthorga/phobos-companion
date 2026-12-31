/** What the person chose in Settings → Games, Open where you left off (0.248.0): both start on. */
export type Choice = {
  /** The window opens on the page it closed on. */
  place: boolean;
  /** What is half written is kept. */
  words: boolean;
};

/** One half-written thing as the host keeps it. */
export type Item = {
  /** Where it is written: the place's address. */
  address: string;
  /** What it is, in the window's language as it was typed. */
  about: string;
  /** How its words begin, to know it by. */
  begins: string;
  content: Content;
};

/** The words alone, for Copy the words, and what its own part of the page puts back. */
export type Content = { words: string; part: unknown };

export type Kept = Item & {
  key: string;
  /** When it was last changed, in seconds since 1970. */
  at: number;
};

/** What the host tells a window that opens. */
export type Opened = {
  choice: Choice;
  /** The address to open on. */
  place: string | null;
  /** The page the last window was still opening when it ended: offered, not opened. */
  held: string | null;
  /** The last window did not close: a power cut, a crash, or its process ended. */
  suddenly: boolean;
  items: Kept[];
  /** Files that could not be read. */
  unread: number;
};
