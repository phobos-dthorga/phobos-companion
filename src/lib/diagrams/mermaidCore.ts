/**
 * The only module that loads Mermaid (0.154.0; the owner's card of 6 Dec 2026: diagrams in the code viewer's Read view and in the
 * Guide). Diagram.svelte imports it on demand, so a page with no diagram never loads it, and a failed load leaves the diagram's
 * source on screen.
 *
 * Mermaid runs at its strictest: `securityLevel: "strict"` (no clicks, no scripts, labels cleaned), no HTML in labels, and no error
 * picture of its own left in the page. What it draws is handed back as SVG text, which Diagram.svelte shows as a picture (an <img>),
 * where nothing in it can run or fetch anything.
 */
import mermaid from "mermaid";
import { MAX_SOURCE, type DiagramTheme } from "./presentation";

let drawn = 0;

/** A diagram's source drawn as SVG text in the theme given; it throws, with Mermaid's own words, when the source is not one. */
export async function drawDiagram(
  source: string,
  theme: DiagramTheme,
): Promise<string> {
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    htmlLabels: false,
    suppressErrorRendering: true,
    maxTextSize: MAX_SOURCE,
    theme: "base",
    darkMode: theme.dark,
    fontFamily: theme.font,
    themeVariables: theme.variables,
  });
  drawn += 1;
  const { svg } = await mermaid.render(`companion-diagram-${drawn}`, source);
  return svg;
}
