/**
 * The names cut into the hoard's stones (0.239.0), each made to fit its stone, so that no two ever run into each other.
 */

/** How wide a text is drawn. */
export type Wide = (text: string) => number;

/** One way to write names. */
export type NameStyle = {
  /** The lines a name is written in, none wider than the room; no lines where there is no room for a word. */
  write: (name: string, room: number, wide: Wide) => string[];
  /** The least room in which no word of it is cut short. */
  uncut: (name: string, wide: Wide) => number;
};

const lastFolder = (name: string): string =>
  name.slice(name.lastIndexOf("/") + 1);

/** In one short line: whole, or its last folder, or as much of that as there is room for. */
const short: NameStyle["write"] = (name, room, wide) => {
  if (wide(name) <= room) return [name];
  const last = lastFolder(name);
  if (wide(last) <= room) return [last];
  for (let letters = last.length - 1; letters > 1; letters--) {
    const cut = `${last.slice(0, letters).trim()}…`;
    if (wide(cut) <= room) return [cut];
  }
  return [];
};

export const inOneLine: NameStyle = {
  write: short,
  uncut: (name, wide) => wide(lastFolder(name)),
};

const widest = (lines: readonly string[], wide: Wide) =>
  Math.max(...lines.map(wide));

/** A name parted at a folder or a word into the two shortest lines it can be. */
const parted = (name: string, wide: Wide): string[] | undefined =>
  [...name.matchAll(/[/ ]/g)]
    .map(({ index }) => [
      name.slice(0, index + 1).trim(),
      name.slice(index + 1).trim(),
    ])
    .filter((lines) => lines.every((line) => line !== ""))
    .sort((a, b) => widest(a, wide) - widest(b, wide))[0];

/** Whole in one line, or in two. */
export const inTwoLines: NameStyle = {
  write(name, room, wide) {
    if (wide(name) <= room) return [name];
    const two = parted(name, wide);
    return two && widest(two, wide) <= room ? two : short(name, room, wide);
  },
  uncut(name, wide) {
    const two = parted(name, wide);
    return Math.min(wide(lastFolder(name)), two ? widest(two, wide) : Infinity);
  },
};
