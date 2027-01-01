import type { Tab } from "../shell/tabs";
import type { Shot } from "./shots";
import type { GameExtras, GameFiles, MadeThing, Since } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The moment to send for a choice of how far back; null means since the last launch, Steam's own record. */
export function sinceMoment(since: Since, now: Date): string | null {
  if (since === "launch") return null;
  const back = new Date(now.getTime() - (since === "day" ? 1 : 7) * DAY_MS);
  return `${back.toISOString().slice(0, 19)}+00:00`;
}

/** A save's or a picture's path: the saves folder joined to its file (a grouped save's group comes from its name). */
export function savePath(
  files: GameFiles,
  file: string,
  name: string,
): string | null {
  const folder = files.places.saves;
  if (!folder) return null;
  const separator = folder.includes("\\") ? "\\" : "/";
  const group = name.includes(" / ") ? name.split(" / ")[0] + separator : "";
  return `${folder}${separator}${group}${file}`;
}

/** The space rows, largest first: the install, the Workshop items and the data folder's own entries, each with its share. */
export function spaceRows(
  files: GameFiles,
  install: string,
  workshop: string,
  top: number,
): { name: string; bytes: number; share: number }[] {
  const rows = [
    ...(files.space.install
      ? [{ name: install, bytes: files.space.install }]
      : []),
    ...(files.space.workshop
      ? [{ name: workshop, bytes: files.space.workshop }]
      : []),
    ...files.space.data.map((d) => ({ name: d.name, bytes: d.bytes })),
  ]
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, top);
  const largest = Math.max(1, ...rows.map((r) => r.bytes));
  return rows.map((r) => ({ ...r, share: r.bytes / largest }));
}

/** A start's length in its parts, for "3 min 25 s", or "42 s" under a minute. */
export function startParts(seconds: number): {
  minutes: number;
  seconds: number;
} {
  const whole = Math.round(seconds);
  return { minutes: Math.floor(whole / 60), seconds: whole % 60 };
}

/** Which of the page's tabs this game has (0.253.0): its files always, and each of the others only where the kit found it. */
export function tabsFor(tabs: Tab[], extras: GameExtras | null): Tab[] {
  const has: Record<string, boolean> = {
    starts: extras?.starts != null,
    made: extras?.made != null,
  };
  return tabs.filter((tab) => !tab.sometimes || has[tab.id]);
}

/** What was made, as a picture the page can draw small and open whole; null where the game saved none beside it. */
export function pictureOf(made: MadeThing): Shot | null {
  return made.picture
    ? {
        path: made.picture,
        name: made.name,
        bytes: made.bytes,
        taken: Math.floor(Date.parse(made.saved) / 1000),
        source: made.path,
      }
    : null;
}
