import { isObject } from "../unfinished/keepUnfinished.svelte";
import type { Theme } from "./types";

/** A theme being made, as it is kept until it is used or let go (0.248.0). */
export type Made = {
  from: Theme;
  name: string;
  author: string;
  colours: Record<string, string>;
};

/** One at a time, as the maker is. */
export const MADE_THEME = "theme";

const isColours = (held: unknown): held is Record<string, string> =>
  isObject(held) &&
  Object.values(held).every((colour) => typeof colour === "string");

export function isMade(held: unknown): held is Made {
  return (
    isObject(held) &&
    typeof held.name === "string" &&
    typeof held.author === "string" &&
    isColours(held.colours) &&
    isObject(held.from) &&
    typeof held.from.id === "string" &&
    typeof held.from.name === "string" &&
    isColours(held.from.colours)
  );
}
