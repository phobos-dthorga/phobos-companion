import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { Home, HomeReading, KitPins } from "./types";

/** Asks the host where each game was left. */
export async function readHome(): Promise<HomeReading> {
  if (inBrowser()) return BROWSER;
  return ask<Home, HomeReading>("home_status", {}, (home) => ({
    state: "ready",
    home,
  }));
}

/** Which tool kit version each of a game's repositories pins (cross-links S2), or why it could not be read. */
export async function readKitPins(
  game: string,
): Promise<{ state: "ready"; pins: KitPins } | Failed> {
  return ask<KitPins, { state: "ready"; pins: KitPins }>(
    "kit_pins",
    { game },
    (pins) => ({ state: "ready", pins }),
  );
}

/**
 * What a game's tools have, as the kit's manifest names it (0.253.0), for the page list. Null when it can't be told, so nothing is left out.
 */
export async function readSurfaces(
  game: string,
): Promise<{ game: string; has: string[] } | null> {
  if (inBrowser()) return null;
  const answer = await ask<string[], { state: "ready"; has: string[] }>(
    "game_surfaces",
    { game },
    (has) => ({ state: "ready", has }),
  );
  return answer.state === "ready" && Array.isArray(answer.has)
    ? { game, has: answer.has }
    : null;
}
