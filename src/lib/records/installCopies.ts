import type { InstallCopy } from "./types";

/** A copy's moment, from its name (the local time it was made), as a time `formatWhen` reads. */
export function madeAt(name: string): string {
  const [, year, month, day, hour, minute, second] =
    /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)/.exec(name) ?? [];
  return year ? `${year}-${month}-${day}T${hour}:${minute}:${second}` : name;
}

/** Whether what was typed is exactly the number of copies that would go: digits alone, and never nought. */
export function agreed(typed: string, going: number): boolean {
  return going > 0 && typed.trim() === String(going);
}

/** The copies that would go, the newest first, as the list has them. */
export function goingOf(copies: InstallCopy[], going: string[]): InstallCopy[] {
  return copies.filter((copy) => going.includes(copy.name));
}
