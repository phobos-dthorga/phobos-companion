import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  accessibleText,
  diagramTheme,
  isDiagramFence,
  luminance,
  svgSize,
} from "./presentation";

function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(svelte|ts)$/.test(entry.name) && !entry.name.endsWith(".test.ts")
      ? [path]
      : [];
  });
}

describe("diagrams", () => {
  it("are drawn by one module: only mermaidCore.ts imports Mermaid", () => {
    const MERMAID = /(?:from\s+|import\s*\(\s*|import\s+)["']mermaid["'/]/;
    const offenders = sources("src")
      .filter((path) => !/(^|[\\/])mermaidCore\.ts$/.test(path))
      .filter((path) => MERMAID.test(readFileSync(path, "utf-8")))
      .map((path) => path.replace(/\\/g, "/"));
    expect(offenders).toEqual([]);
  });

  it("never carry the copyleft layout engine: the build points elkjs at the stand-in", () => {
    const config = readFileSync("vite.config.ts", "utf-8");
    expect(config).toContain("elkjs");
    expect(config).toContain("noElk");
  });

  it("take the theme's roles, and know a dark theme from a light one", () => {
    const dark: Record<string, string> = {
      canvas: "#101014",
      surface: "#16161c",
      "surface-raised": "#1e1e26",
      "surface-soft": "#24242e",
      text: "#eeeeee",
      "text-muted": "#a0a0a8",
      line: "#3a3a44",
      accent: "#d08040",
    };
    const theme = diagramTheme((role) => dark[role], "Segoe UI");
    expect(theme.dark).toBe(true);
    expect(theme.variables.primaryColor).toBe("#1e1e26");
    expect(theme.variables.primaryBorderColor).toBe("#d08040");
    expect(theme.variables.lineColor).toBe("#a0a0a8");
    expect(theme.variables.fontFamily).toBe("Segoe UI");
    const light = diagramTheme(
      (role) => (role === "canvas" ? "#fafafa" : "#000000"),
      "x",
    );
    expect(light.dark).toBe(false);
  });

  it("measure light by relative luminance", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#ffffff")).toBeCloseTo(1);
    expect(luminance("not a colour")).toBe(0);
  });

  it("take their size from the picture's viewBox", () => {
    expect(svgSize('<svg viewBox="0 0 412.5 200" width="100%">')).toEqual({
      width: 413,
      height: 200,
    });
    expect(svgSize('<svg viewBox="-8 -8 100 50">')).toEqual({
      width: 100,
      height: 50,
    });
    expect(svgSize("<svg>")).toBeNull();
  });

  it("read their author's words for those who cannot see them", () => {
    expect(
      accessibleText(
        "flowchart LR\n  accTitle: The loop\n  accDescr: From a press to a page\n  A-->B",
      ),
    ).toBe("The loop. From a press to a page");
    expect(accessibleText("flowchart LR\n A-->B")).toBeNull();
  });

  it("are only the fences named mermaid", () => {
    expect(isDiagramFence("mermaid")).toBe(true);
    expect(isDiagramFence(" Mermaid ")).toBe(true);
    expect(isDiagramFence("text")).toBe(false);
  });
});
