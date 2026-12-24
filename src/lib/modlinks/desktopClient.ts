import { ask } from "../shell/desktopClient";
import type { Failed } from "../shell/types";

export type LinkKind = "steam" | "browser" | "own";

/** Opens a mod's page: its Workshop number in Steam or the browser, or the address its own files give. Only what the tools named. */
export async function openModLink(
  kind: LinkKind,
  what: string,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("mod_link_open", { kind, what }, () => ({
    state: "ready",
  }));
}

/** A Workshop item's public address, as Copy link gives it. */
export function workshopAddress(number: string): string {
  return `https://steamcommunity.com/sharedfiles/filedetails/?id=${number}`;
}
