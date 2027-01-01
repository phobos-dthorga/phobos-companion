/**
 * The birds of the night sky (0.256.0): each a body and one wing that beats, in a box of 64 by 44 and facing right. Which one comes, when
 * and how high is drawn by chance: it says nothing about anything.
 */
export interface Bird {
  id: string;
  /** Its name, as a message key. */
  name: string;
  body: string;
  /** A lighter part: its bill, and a crest. */
  light: string;
  /** The wing nearest, and where it joins. */
  wing: string;
  joint: [x: number, y: number];
  eye: [x: number, y: number];
}

export const BIRDS: readonly Bird[] = [
  {
    id: "pelican",
    name: "bird-pelican",
    body: "M4 25C14 18 26 17 35 20C39 21 41 18 41 14C41 9 45 7 48 9C51 10 51 13 50 16C49 22 46 29 36 31C24 33 12 29 4 25Z",
    light: "M49 10L63 20C58 24 50 20 48 15Z",
    wing: "M36 22C30 12 20 3 6 1C10 9 15 20 24 26C29 28 34 27 36 22Z",
    joint: [33, 24],
    eye: [47, 11.5],
  },
  {
    id: "magpie",
    name: "bird-magpie",
    body: "M2 28L20 21C28 17 38 16 44 15C48 12 54 13 55 17C55 21 50 23 46 25C38 30 26 30 18 27L5 32Z",
    light: "M54 15.5L63 18L54 20Z",
    wing: "M40 20C36 10 28 3 16 0C17 9 20 19 28 25C33 27 38 25 40 20Z",
    joint: [36, 22],
    eye: [51, 16.5],
  },
  {
    id: "cockatoo",
    name: "bird-cockatoo",
    body: "M3 31L19 22C27 17 36 17 42 16C45 12 52 11 54 15C56 19 52 23 47 25C39 31 27 31 19 28L7 36Z",
    light:
      "M51 13C49 6 43 2 35 2C40 5 41 10 43 17ZM54 15C59 16 58 21 55 21C55 19 54 18 53 18Z",
    wing: "M40 21C38 11 31 3 20 0C19 10 21 20 28 26C33 28 38 26 40 21Z",
    joint: [36, 23],
    eye: [50, 15.5],
  },
];

export const oneBird = (chance: number): Bird =>
  BIRDS[Math.min(BIRDS.length - 1, Math.floor(chance * BIRDS.length))]!;

/** How long a bird takes to cross, and how long the sky is empty first and between two (agent's choice, for the owner to revise). */
export const CROSSES_MS = 30_000;
const FIRST_MS = [5_000, 20_000] as const;
const BETWEEN_MS = [60_000, 180_000] as const;

export function emptyFor(first: boolean, chance: number): number {
  const [least, most] = first ? FIRST_MS : BETWEEN_MS;
  return least + chance * (most - least);
}

/** The button's own size: a bird is small, and what is pressed is not. */
export const PRESSED_WIDTH = 92;
export const PRESSED_HEIGHT = 64;

/**
 * Where it flies: between the sessions' lanes and the hills, so it never hides a name for long. A bird that sits has its feet on the
 * horizon, where the ground is.
 */
export function heightOf(
  ground: number,
  sits: boolean,
  chance: number,
): number {
  return sits
    ? ground - PRESSED_HEIGHT + 12
    : Math.max(4, ground - 128 + chance * 30);
}
