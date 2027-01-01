import { foundFrom, type SecretId } from "./secrets";

/**
 * Which surprises were found (0.256.0): kept in the window's own storage and nowhere else, for the Secrets tab alone. Nothing counts them,
 * and nothing asks about those not found.
 */
const KEY = "companion.play.found";

function read(): SecretId[] {
  try {
    return foundFrom(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

const kept = $state<{ found: SecretId[] }>({ found: read() });

export const isFound = (id: SecretId): boolean => kept.found.includes(id);

export const foundCount = (): number => kept.found.length;

export function find(id: SecretId): void {
  if (isFound(id)) return;
  kept.found = [...kept.found, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(kept.found));
  } catch {
    // Storage full or refused: it is found until the window closes.
  }
}
