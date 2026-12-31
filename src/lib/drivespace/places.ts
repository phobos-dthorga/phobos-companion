/**
 * The folders opened on Drive space, by a word that says nothing (0.247.0): `f3` goes in a place's address, never the folder's name, since
 * an address is copied, kept in a note and read by agents, and no name of the person's own files may leave this PC by it. A word means
 * something only in this run of the window; one from before opens the drive's top.
 */
const names: string[] = [];

export function wordFor(at: string): string {
  if (at === "") return "";
  let place = names.indexOf(at);
  if (place < 0) place = names.push(at) - 1;
  return `f${place + 1}`;
}

/** The folder a word stands for; the drive's top for no word, or for one of another run. */
export function folderOf(word: string | undefined): string {
  const place = /^f([1-9]\d{0,8})$/.exec(word ?? "");
  return place ? (names[Number(place[1]) - 1] ?? "") : "";
}
