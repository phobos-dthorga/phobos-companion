import type { Shot } from "../gamefiles/shots";

export type GalleryEntry = {
  index?: number;
  source?: string;
  filename?: string;
  type?: number;
  picture?: string;
  pictureError?: string;
  prepared?: string;
  sourceBytes?: number;
  bytes?: number;
  converted?: boolean;
};
export type Gallery = {
  itemId: string | null;
  base: GalleryEntry[] | null;
  wanted: GalleryEntry[] | null;
  fingerprint?: string;
  hasChanges: boolean;
};
export type OrderEntry = { index: number } | { source: string };

/** Valve's documented userdata/<account>/760/remote/<app>/screenshots folder. The kit gives source as a folder path. */
export function isSteamShot(shot: Shot): boolean {
  return /(?:^|[\\/])760[\\/]remote[\\/]\d+[\\/]screenshots(?:[\\/]|$)/i.test(
    shot.source,
  );
}

export function orderOf(entries: GalleryEntry[]): OrderEntry[] {
  return entries.map((entry) =>
    entry.index !== undefined
      ? { index: entry.index }
      : { source: entry.source ?? "" },
  );
}

export function moved<T>(entries: T[], from: number, to: number): T[] {
  if (from < 0 || from >= entries.length || to < 0 || to >= entries.length)
    return entries;
  const copy = [...entries];
  copy.splice(to, 0, copy.splice(from, 1)[0]);
  return copy;
}

export function pictureOf(entry: GalleryEntry, position: number): Shot | null {
  const path = entry.prepared ?? entry.picture ?? entry.source;
  return path
    ? {
        path,
        name:
          entry.filename ||
          entry.source?.split(/[\\/]/).pop() ||
          path.split(/[\\/]/).pop() ||
          String(position + 1),
        bytes: entry.bytes ?? 0,
        taken: 0,
        source: "gallery",
      }
    : null;
}
