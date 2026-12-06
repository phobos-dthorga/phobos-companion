import { describe, expect, it } from "vitest";
import type { ChartBlockData, FlameBoxData } from "../reports/types";
import type { ChartTheme } from "./chartOptions";
import {
  escapeText,
  flameCells,
  flameHeight,
  flameLevels,
  flameOptions,
  flameShare,
  FLAME_ROW_PX,
  flameTable,
  pickedRef,
  textOn,
} from "./flame";

const method = (id: string, of = "RimWorld") => ({
  kind: "method",
  id,
  of,
  of_kind: "game",
});

/** Shaped as phobos-modkit 1.204.0 sends it: the thread's start, two paths, and the narrow ones gathered. */
const ROOT: FlameBoxData = {
  label: "Everything on Main",
  value: 110,
  role: "neutral",
  children: [
    {
      label: "Root_Play.Update",
      value: 110,
      role: "comparison",
      ref: method("Verse.Root_Play.Update"),
      children: [
        {
          label: "TickManager.DoSingleTick",
          value: 70,
          role: "comparison",
          ref: method("Verse.TickManager.DoSingleTick"),
          children: [
            {
              label: "DoseService.MakeJob",
              value: 40,
              role: "accent",
              ref: method("Example.DoseService.MakeJob", "Example Medical"),
            },
          ],
        },
        { label: "2 smaller", value: 30, role: "neutral", smaller: true },
      ],
    },
  ],
};

const CHART: ChartBlockData = {
  type: "chart",
  kind: "flame",
  title: "Flame graph of Main",
  description: "Each call path.",
  unit: "ms",
  value_label: "time sampled",
  stacked: false,
  categories: [],
  series: [],
  lines: [],
  root: ROOT,
};

const THEME: ChartTheme = {
  roles: {
    accent: "#e0a040",
    observed: "#60a0e0",
    comparison: "#8080a0",
    risk: "#e05050",
    success: "#50c080",
    neutral: "#909090",
  },
  text: "#f0f0f0",
  muted: "#a0a0a0",
  line: "#404040",
  surface: "#181818",
  font: "sans-serif",
};

describe("laying out a flame graph", () => {
  it("puts each box where its elder sibling ends, one level above its caller", () => {
    const cells = flameCells(ROOT).map((c) => [
      c.box.label,
      c.start,
      c.end,
      c.depth,
    ]);
    expect(cells).toEqual([
      ["Everything on Main", 0, 110, 0],
      ["Root_Play.Update", 0, 110, 1],
      ["TickManager.DoSingleTick", 0, 70, 2],
      ["DoseService.MakeJob", 0, 40, 3],
      ["2 smaller", 70, 100, 2],
    ]);
    expect(flameLevels(flameCells(ROOT))).toBe(4);
    expect(flameHeight(CHART)).toBe(4 * FLAME_ROW_PX + 8);
  });

  it("finds the method of a box pressed, and nothing for a gathered one", () => {
    expect(pickedRef(CHART, 3)?.id).toBe("Example.DoseService.MakeJob");
    expect(pickedRef(CHART, 4)).toBeNull();
    expect(pickedRef(CHART, 99)).toBeNull();
  });
});

describe("drawing a flame graph", () => {
  it("draws one box per data item, with nothing a method's name could run", () => {
    const options = flameOptions(CHART, THEME, true, true);
    const series = (options.series as Record<string, unknown>[])[0];
    expect(series.type).toBe("custom");
    expect(series.cursor).toBe("pointer");
    expect((series.data as number[][]).length).toBe(5);
    const tooltip = options.tooltip as {
      formatter: (item: { dataIndex: number }) => string;
    };
    expect(tooltip.formatter({ dataIndex: 3 })).toBe(
      "Example.DoseService.MakeJob<br>40 ms (36.4%) · Example Medical",
    );
    expect(escapeText("List<T>.Add & <b>")).toBe(
      "List&lt;T&gt;.Add &amp; &lt;b&gt;",
    );
    expect(options.animation).toBe(false);
  });

  it("writes on a box in whichever of the theme's text and surface reads", () => {
    expect(textOn("#f0e060", THEME)).toBe("#181818");
    expect(textOn("#202040", THEME)).toBe("#f0f0f0");
    const light = { ...THEME, text: "#101010", surface: "#fafafa" };
    expect(textOn("#f0e060", light)).toBe("#101010");
    expect(textOn("#202040", light)).toBe("#fafafa");
  });

  it("gives its numbers as a table, every box linked to its method", () => {
    const table = flameTable(CHART, {
      box: "Method",
      owner: "Whose",
      value: "Value",
      share: "Share",
    });
    expect(table.headers).toEqual(["Method", "Whose", "time sampled", "Share"]);
    expect(table.rows[3]).toEqual([
      "› › › DoseService.MakeJob",
      "Example Medical",
      "40 ms",
      "36.4%",
    ]);
    expect(table.refs?.[3]).toEqual([
      {
        ...method("Example.DoseService.MakeJob", "Example Medical"),
        column: 0,
      },
    ]);
    expect(table.refs?.[4]).toEqual([]);
    expect(flameShare(1, 0)).toBe("0.0%");
  });
});
