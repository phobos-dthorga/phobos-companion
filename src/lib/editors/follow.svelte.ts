import { go } from "../navigation/navigation.svelte";
import { placeOf } from "../navigation/place";
import { comeForward, readFollowAlong, watchEditors } from "./desktopClient";
import type { EditorNews, FollowPlace } from "./types";

/**
 * Follow along (0.147.0; the owner, 5 Dec 2026, by card; phobos-modkit docs/editors.md): where the person's editor is, as the kit's
 * language server writes it and the host passes it on, and whether the window follows it. Started once as the window starts.
 * `paused` is the Follow along panel's own switch, for this run only; Settings keeps whether the host follows at all.
 */
export const following = $state<{
  place: FollowPlace | null;
  /** Settings' Follow along: the host follows the editor only while it is on. */
  on: boolean;
  paused: boolean;
  /** An address the editor asked for that the window does not know, to say so. */
  refused: string | null;
}>({ place: null, on: true, paused: false, refused: null });

let started = false;
/** The newest place the host told, kept while paused. */
let latest: FollowPlace | null = null;

/** What the host said: a new place, unless paused, or a request to open one of the window's own places. */
export function hear(news: EditorNews): void {
  if (news.kind === "following") {
    latest = news.place;
    if (!following.paused) following.place = latest;
    return;
  }
  const where = placeOf(news.address);
  if (!where) {
    following.refused = news.address;
    return;
  }
  following.refused = null;
  go(where);
  void comeForward();
}

/** Starts following, once a window's run; outside the desktop program there is nothing to follow. */
export async function startFollowing(): Promise<void> {
  if (started) return;
  started = true;
  const [now, on] = await Promise.all([watchEditors(hear), readFollowAlong()]);
  following.on = on;
  if (now.state !== "ready") return;
  latest = now.place;
  if (!following.paused) following.place = latest;
}

/** The setting as the host just kept it: off lets the place go. */
export function followChosen(on: boolean): void {
  following.on = on;
  if (!on) following.place = latest = null;
}

/** The panel's pause: while paused the place shown stays; going on shows where the editor is now. */
export function pauseFollowing(paused: boolean): void {
  following.paused = paused;
  if (!paused) following.place = latest;
}
