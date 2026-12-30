/**
 * Which picture a change is drawn as (0.239.0; the owner asked to see all three before choosing, 30 Dec 2026): a wing of stained glass,
 * a dragon's hoard or a rose window. Kept in the window's own storage, as the Mods page's choice is; storage that is missing or refused
 * means the first.
 */
export type PictureName = "wing" | "hoard" | "rose";

/** Each picture's button words, written out so the catalogue check can find them; the first is shown until another is chosen. */
export const PICTURES: [PictureName, string][] = [
  ["wing", "code-picture-wing"],
  ["hoard", "code-picture-hoard"],
  ["rose", "code-picture-rose"],
];

const KEY = "companion.code.picture";

export function keptPicture(): PictureName {
  try {
    const kept = localStorage.getItem(KEY);
    return PICTURES.find(([name]) => name === kept)?.[0] ?? PICTURES[0]![0];
  } catch {
    return PICTURES[0]![0];
  }
}

export function keepPicture(name: PictureName): void {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // Storage full or refused: the choice lasts until the window closes.
  }
}
