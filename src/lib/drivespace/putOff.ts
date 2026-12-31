import type { PutOff } from "./presentation";

/**
 * Which drives' warnings the person put off, in the window's own storage (0.247.0). Only a convenience: storage that is missing or refused
 * means nothing was put off, and Home speaks of the drive again.
 */
const KEY = "companion.drives-put-off";

export function keptPutOff(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function keepPutOff(putOff: PutOff): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(putOff));
  } catch {
    // Storage full or refused: the note shows again next time, which is safe.
  }
}
