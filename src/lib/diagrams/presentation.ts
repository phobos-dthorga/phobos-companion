/**
 * What a diagram needs that is not drawing (0.154.0): its colours from the theme, the size of the picture Mermaid made, and the words
 * read in place of the picture. Tested without a screen; only mermaidCore.ts loads Mermaid itself.
 */

import { textScale } from "../theme/textSize";

/** The longest source drawn (Mermaid's own default limit): a longer one is shown as text, with the reason. */
export const MAX_SOURCE = 50_000;

/** The colours and font a diagram is drawn in, as Mermaid's "base" theme takes them. */
export type DiagramTheme = {
  dark: boolean;
  font: string;
  variables: Record<string, string | boolean>;
};

/** How light a `#RRGGBB` colour is, 0 (black) to 1 (white), by the WCAG's relative luminance. */
export function luminance(colour: string): number {
  const found = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(
    colour.trim(),
  );
  if (!found) return 0;
  const [r, g, b] = found.slice(1).map((pair) => {
    const value = parseInt(pair, 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * A diagram's theme from the Companion's: boxes on the raised surface with an accent edge, words in the text colour, lines and
 * arrows in the muted text colour (which meets 4.5:1 on every surface), groups on the plain surface. `colour` gives a role's
 * value by its CSS name (`surface-raised`).
 */
export function diagramTheme(
  colour: (role: string) => string,
  font: string,
  scale = 1,
): DiagramTheme {
  const canvas = colour("canvas");
  const surface = colour("surface");
  const raised = colour("surface-raised");
  const soft = colour("surface-soft");
  const text = colour("text");
  const muted = colour("text-muted");
  const line = colour("line");
  const accent = colour("accent");
  return {
    dark: luminance(canvas) < 0.5,
    font,
    variables: {
      darkMode: luminance(canvas) < 0.5,
      fontFamily: font,
      fontSize: `${Math.round(15 * scale)}px`,
      background: canvas,
      textColor: text,
      titleColor: text,
      lineColor: muted,
      primaryColor: raised,
      primaryTextColor: text,
      primaryBorderColor: accent,
      secondaryColor: soft,
      secondaryTextColor: text,
      secondaryBorderColor: line,
      tertiaryColor: surface,
      tertiaryTextColor: text,
      tertiaryBorderColor: line,
      mainBkg: raised,
      nodeBorder: accent,
      nodeTextColor: text,
      clusterBkg: surface,
      clusterBorder: line,
      edgeLabelBackground: surface,
      noteBkgColor: soft,
      noteTextColor: text,
      noteBorderColor: line,
      actorBkg: raised,
      actorBorder: accent,
      actorTextColor: text,
      actorLineColor: muted,
      signalColor: muted,
      signalTextColor: text,
      labelBoxBkgColor: raised,
      labelBoxBorderColor: line,
      labelTextColor: text,
      loopTextColor: text,
      sequenceNumberColor: canvas,
    },
  };
}

/** The theme in use, read from the page's CSS variables (lib/theme/runtime.ts sets them), so a diagram follows the theme. */
export function readDiagramTheme(
  element: HTMLElement = document.documentElement,
): DiagramTheme {
  const style = getComputedStyle(element);
  return diagramTheme(
    (role) => style.getPropertyValue(`--colour-${role}`).trim(),
    getComputedStyle(document.body).fontFamily,
    textScale(element),
  );
}

/** The picture's own size, from the SVG's viewBox: a picture has none of its own, so the page gives it this. */
export function svgSize(svg: string): { width: number; height: number } | null {
  const box =
    /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(
      svg,
    );
  if (!box) return null;
  const width = Math.ceil(Number(box[1]));
  const height = Math.ceil(Number(box[2]));
  return width > 0 && height > 0 ? { width, height } : null;
}

/**
 * The words a diagram's author gave it for those who cannot see it: Mermaid's `accTitle:` and `accDescr:` lines, joined, or null
 * when it has neither (the page then says to read it as text).
 */
export function accessibleText(source: string): string | null {
  const said: string[] = [];
  for (const raw of source.split("\n")) {
    const found = /^\s*acc(?:Title|Descr)\s*:\s*(.+?)\s*$/.exec(raw);
    if (found) said.push(found[1]);
  }
  return said.length > 0 ? said.join(". ") : null;
}

/** Whether a fenced block's word names a diagram the Companion draws. */
export function isDiagramFence(language: string): boolean {
  return language.trim().toLowerCase() === "mermaid";
}
