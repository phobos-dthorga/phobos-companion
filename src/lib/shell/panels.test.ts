import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// AGENTS.md, "Panels share one frame" (0.189.0; the owner's screen note of 15 Dec 2026 on Settings, "this page can be made tidier
// and possibly other pages in a similar vain", and their card "Every page"): app.css's .panel draws every panel's frame, so no
// component draws its own. A component's .panel rule may set its layout or a coloured start edge, never its background, border,
// corners, padding or margins; and a <section> under a class of its own may not be boxed by that class either.

function components(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return components(path);
    return entry.name.endsWith(".svelte") ? [path] : [];
  });
}

/** Each top-level rule in a component's <style>: its selectors and its declarations. */
export function rules(style: string): { selectors: string[]; body: string }[] {
  const found: { selectors: string[]; body: string }[] = [];
  for (const match of style.matchAll(
    /^ {2}([^\s@}][^{]*)\{\n([\s\S]*?)\n {2}\}/gm,
  )) {
    found.push({
      selectors: match[1].split(",").map((selector) => selector.trim()),
      body: match[2],
    });
  }
  return found;
}

const FRAME =
  /^\s*(background|border|border-radius|padding(-[a-z-]+)?|margin(-[a-z-]+)?)\s*:/m;
/** Boxed on a panel's surface. Code and a tool's lines sit on the canvas, and are not panels. */
const BOXED = (body: string) =>
  /^\s*background(-color)?\s*:\s*var\(--colour-surface(-raised)?\)/m.test(
    body,
  ) && /^\s*border\s*:/m.test(body);

/** What in one component draws a panel's frame of its own, in words. */
export function ownFrames(source: string): string[] {
  const at = source.indexOf("<style>");
  if (at < 0) return [];
  const markup = source.slice(0, at);
  const style = source.slice(at);
  const said: string[] = [];
  for (const rule of rules(style)) {
    if (rule.selectors.includes(".panel") && FRAME.test(rule.body))
      said.push(".panel sets its own frame");
  }
  const sectionClasses = [
    ...markup.matchAll(/<section\b[^>]*?\bclass="([^"{]+)"/g),
  ]
    .flatMap((match) => match[1].split(/\s+/))
    .filter((name) => name !== "panel" && name !== "panel-part");
  for (const name of new Set(sectionClasses)) {
    for (const rule of rules(style)) {
      if (rule.selectors.includes(`.${name}`) && BOXED(rule.body))
        said.push(`<section class="${name}"> is boxed by its own rule`);
    }
  }
  return said;
}

describe("Panels share one frame", () => {
  it("no component draws a panel's frame of its own", () => {
    const offenders = components("src")
      .map((path) => ({
        path: path.replace(/\\/g, "/"),
        said: ownFrames(readFileSync(path, "utf-8")),
      }))
      .filter((each) => each.said.length > 0)
      .map((each) => `${each.path}: ${each.said.join("; ")}`);
    expect(offenders).toEqual([]);
  });

  it("finds a frame of its own, and lets a layout or a start edge be", () => {
    expect(
      ownFrames(
        '<section class="panel">x</section>\n<style>\n  .panel {\n    padding: 12px;\n  }\n</style>',
      ),
    ).toEqual([".panel sets its own frame"]);
    expect(
      ownFrames(
        '<section class="themes">x</section>\n<style>\n  .themes {\n    background: var(--colour-surface-raised);\n    border: 1px solid var(--colour-line);\n  }\n</style>',
      ),
    ).toEqual(['<section class="themes"> is boxed by its own rule']);
    expect(
      ownFrames(
        '<section class="panel">x</section>\n<style>\n  .panel {\n    display: grid;\n    border-inline-start: 3px solid var(--colour-observed);\n  }\n</style>',
      ),
    ).toEqual([]);
  });
});
