import { chat } from "../chat/state.svelte";
import { pagesOff } from "../plugins/state.svelte";
import type { PageName } from "./place";

/** Pages shown only once the Chat page is switched on and an agent chosen (0.74.0, `docs/ai.md`, A3). */
export const CHAT_PAGES: readonly PageName[] = ["chat"];

/**
 * The pages left out of the page list, Go to anything and the page keys now (0.74.0): those of plugins that are off
 * (0.133.0; 0.37.0 for agent sessions), and the Chat page until it is switched on. One place, so every list hides the same pages.
 */
export function hiddenPages(): readonly PageName[] {
  // A plugin's own page is listed by its own name, never by the page that holds it (0.135.0, `pluginPages`).
  return [...pagesOff(), ...(chat.shown ? [] : CHAT_PAGES), "plugin"];
}
