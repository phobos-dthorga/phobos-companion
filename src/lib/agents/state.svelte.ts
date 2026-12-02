import { pluginOn } from "../plugins/state.svelte";

/**
 * Whether features for AI agent sessions are shown (0.37.0; the owner, 20 Nov 2026: "Hidden unless switched on, or otherwise
 * detected"): Something's off as a note, Ask a session, Decisions, Picks and their notes on Home, open screen notes and the claims
 * board. Since 0.133.0 they are the plugin `agent-sessions`, and this only asks whether it is on.
 */
export const agents = {
  get shown(): boolean {
    return pluginOn("agent-sessions");
  },
};
