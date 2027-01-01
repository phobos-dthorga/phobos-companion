import { painted } from "../theme/painted.svelte";

/**
 * Whether nothing may move: the person asked their computer for less motion, or the theme is a stark one, which is plain and still. Asked
 * again when the theme changes.
 */
export function holdsStill(): boolean {
  painted();
  return (
    document.documentElement.hasAttribute("data-stark") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
