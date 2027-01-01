import { SvelteMap } from "svelte/reactivity";

/**
 * What the person has begun to write on Sessions and not sent (0.244.0). It is kept beside the page, not in it: the list is drawn again each
 * half minute, and a session that finished its turn may leave it for a moment.
 */
export const messageDrafts = new SvelteMap<string, string>();

export const handoffDraft = $state({ name: "", root: "", words: "" });

/** The person's own words about a slice on What next, by `repository/slice`. */
export const sliceDrafts = new SvelteMap<string, string>();
