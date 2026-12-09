/**
 * A flame graph (0.155.0; phobos-modkit 1.204.0's chart kind `flame`; the owner's card of 6 Dec 2026, "Both": a recording per
 * thread, and Callers drawn as one). Each box is a method, as wide as the time in it and in everything it called; what it called
 * stands on it. Plain data and pure functions only, so the picture is testable without a browser; OptionChart draws it.
 */
import { luminance } from "../diagrams/presentation";
import type {
  ChartBlockData,
  FlameBoxData,
  Ref,
  TableBlockData,
} from "../reports/types";
import { scaledPx } from "../theme/textSize";
import { CHART_FONT_PX, formatValue, type ChartTheme } from "./chartOptions";

/** The height of one level of boxes. */
export const FLAME_ROW_PX = 22;
const FLAME_FRAME_PX = 8;
/** A box narrower than this shows no words: its name is in the tooltip and the table. */
const FLAME_LABEL_MIN_PX = 36;
const FLAME_TEXT_PAD_PX = 4;
/** The boxes that gather those too narrow to show apart are drawn fainter, so they never read as one method. */
const SMALLER_OPACITY = 0.55;

/** One box laid out: where it starts and ends along the time, its level (the thread's start is 0), and the box itself. */
export type FlameCell = {
  start: number;
  end: number;
  depth: number;
  box: FlameBoxData;
};

/** Every box with where it sits, the root first, depth first, widest first; each child starts where its elder sibling ends. */
export function flameCells(root: FlameBoxData): FlameCell[] {
  const cells: FlameCell[] = [];
  const stack: FlameCell[] = [
    { start: 0, end: root.value, depth: 0, box: root },
  ];
  while (stack.length) {
    const cell = stack.pop()!;
    cells.push(cell);
    let at = cell.start;
    const children = (cell.box.children ?? []).map((box) => {
      const child = {
        start: at,
        end: at + box.value,
        depth: cell.depth + 1,
        box,
      };
      at += box.value;
      return child;
    });
    stack.push(...children.reverse());
  }
  return cells;
}

/** How many levels deep the boxes go, the root's counted. */
export function flameLevels(cells: FlameCell[]): number {
  return cells.reduce((most, cell) => Math.max(most, cell.depth + 1), 0);
}

export function flameHeight(chart: ChartBlockData): number {
  if (!chart.root) return FLAME_ROW_PX + FLAME_FRAME_PX;
  return flameLevels(flameCells(chart.root)) * FLAME_ROW_PX + FLAME_FRAME_PX;
}

/** Text safe inside the tooltip, which ECharts reads as markup: a method's generic brackets and a mod's name stay words. */
export function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A box's share of the whole, as the report writes it. */
export function flameShare(value: number, total: number): string {
  return `${total > 0 ? ((100 * value) / total).toFixed(1) : "0.0"}%`;
}

/** The words on a box: the darker of the theme's text and surface where the box is light, the lighter where it is dark. */
export function textOn(fill: string, theme: ChartTheme): string {
  const light = luminance(theme.text) >= luminance(theme.surface);
  const [lighter, darker] = light
    ? [theme.text, theme.surface]
    : [theme.surface, theme.text];
  return luminance(fill) > 0.3 ? darker : lighter;
}

type RenderParams = {
  coordSys: { x: number; y: number; width: number; height: number };
};
type RenderApi = {
  value: (dimension: number) => number;
  coord: (point: [number, number]) => [number, number];
};

/**
 * ECharts options for a flame graph: one custom series, a box per data item, the thread's start along the bottom. `pickable`
 * says a press on a box opens something (the page's link), so the pointer says so too.
 */
export function flameOptions(
  chart: ChartBlockData,
  theme: ChartTheme,
  reducedMotion: boolean,
  pickable = false,
): Record<string, unknown> {
  const cells = chart.root ? flameCells(chart.root) : [];
  const total = chart.root?.value ?? 0;
  const levels = Math.max(flameLevels(cells), 1);
  const fills = cells.map((cell) => theme.roles[cell.box.role] ?? theme.muted);
  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 300,
    textStyle: {
      fontSize: CHART_FONT_PX,
      fontFamily: theme.font,
      color: theme.text,
    },
    grid: { left: 4, right: 4, top: 4, bottom: 4, containLabel: false },
    xAxis: { type: "value", min: 0, max: total || 1, show: false },
    yAxis: { type: "value", min: 0, max: levels, show: false },
    tooltip: {
      trigger: "item",
      backgroundColor: theme.surface,
      borderColor: theme.line,
      textStyle: {
        fontSize: scaledPx(CHART_FONT_PX),
        fontFamily: theme.font,
        color: theme.text,
      },
      formatter: (item: { dataIndex: number }) => {
        const cell = cells[item.dataIndex];
        if (!cell) return "";
        const owner = cell.box.ref?.of
          ? ` · ${escapeText(cell.box.ref.of)}`
          : "";
        return (
          `${escapeText(cell.box.ref?.id ?? cell.box.label)}<br>` +
          `${escapeText(formatValue(cell.box.value, chart.unit))} (${flameShare(cell.box.value, total)})${owner}`
        );
      },
    },
    series: [
      {
        type: "custom",
        cursor: pickable ? "pointer" : "default",
        data: cells.map((cell, index) => [
          cell.start,
          cell.end,
          cell.depth,
          index,
        ]),
        encode: { x: [0, 1], y: 2 },
        renderItem: (params: RenderParams, api: RenderApi) => {
          const index = api.value(3);
          const cell = cells[index];
          const [x0, bottom] = api.coord([api.value(0), api.value(2)]);
          const [x1, top] = api.coord([api.value(1), api.value(2) + 1]);
          const width = Math.max(x1 - x0 - 1, 0.5);
          const height = Math.max(bottom - top - 1, 1);
          const fill = fills[index];
          return {
            type: "rect",
            shape: { x: x0, y: top, width, height, r: 2 },
            style: {
              fill,
              opacity: cell?.box.smaller ? SMALLER_OPACITY : 1,
            },
            textContent:
              width >= FLAME_LABEL_MIN_PX && cell
                ? {
                    style: {
                      text: cell.box.label,
                      fill: textOn(fill, theme),
                      fontSize: CHART_FONT_PX,
                      fontFamily: theme.font,
                      overflow: "truncate",
                      width: width - 2 * FLAME_TEXT_PAD_PX,
                    },
                  }
                : undefined,
            textConfig: { position: "insideLeft", distance: FLAME_TEXT_PAD_PX },
            clipPath: {
              type: "rect",
              shape: { ...params.coordSys },
            },
          };
        },
      },
    ],
  };
}

/** The box a press landed on, when it is about something: a method, with who owns it. */
export function pickedRef(chart: ChartBlockData, index: number): Ref | null {
  if (!chart.root) return null;
  return flameCells(chart.root)[index]?.box.ref ?? null;
}

/** The picture's numbers as a table, every box in the order drawn, each about its method, so a keyboard reaches each one. */
export function flameTable(
  chart: ChartBlockData,
  labels: { box: string; owner: string; value: string; share: string },
): TableBlockData {
  const cells = chart.root ? flameCells(chart.root) : [];
  const total = chart.root?.value ?? 0;
  return {
    type: "table",
    headers: [
      labels.box,
      labels.owner,
      chart.value_label || labels.value,
      labels.share,
    ],
    rows: cells.map((cell) => [
      `${"› ".repeat(cell.depth)}${cell.box.label}`,
      cell.box.ref?.of ?? "",
      formatValue(cell.box.value, chart.unit),
      flameShare(cell.box.value, total),
    ]),
    values: cells.map((cell) => [
      null,
      null,
      cell.box.value,
      total > 0 ? (100 * cell.box.value) / total : 0,
    ]),
    total: cells.length,
    refs: cells.map((cell) =>
      cell.box.ref ? [{ ...cell.box.ref, column: 0 }] : [],
    ),
  };
}
