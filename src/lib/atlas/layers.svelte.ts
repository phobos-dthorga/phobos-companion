import { runReport } from "../reports/desktopClient";
import { DEFAULT_TOP } from "../reports/presentation";
import type { ReportEntry } from "../reports/types";
import { heard, started, type ProgressState } from "../shell/progress";
import type { MapLayer } from "./layers";

/**
 * Which plugins' layers are on the atlas (0.140.0), by game, until the program closes: each is asked for with a press, and stays while
 * the person looks at other pages. Nothing of a plugin's runs because the atlas opened.
 */
export type Standing =
  | { state: "reading"; progress: ProgressState }
  | { state: "ready"; layer: MapLayer }
  | { state: "failed"; why: string };

const held = $state<Record<string, Record<string, Standing>>>({});

export const layerKey = (entry: ReportEntry) =>
  `${entry.command} ${entry.report ?? ""}`.trim();

export function layersOf(game: string): Record<string, Standing> {
  return held[game] ?? {};
}

/** Reads one layer, and shows it when it has come; asked again, it is read again. */
export async function showLayer(
  game: string,
  entry: ReportEntry,
): Promise<void> {
  const key = layerKey(entry);
  held[game] ??= {};
  const of = held[game];
  if (of[key]?.state === "reading") return;
  of[key] = { state: "reading", progress: started() };
  const answer = await runReport(game, entry, DEFAULT_TOP, (message) => {
    const now = of[key];
    if (now?.state === "reading")
      of[key] = { ...now, progress: heard(now.progress, message) };
  });
  if (!of[key]) return;
  const facts = answer.state === "ready" ? answer.result.atlas : null;
  of[key] =
    answer.state === "failed"
      ? { state: "failed", why: answer.failure.detail }
      : facts
        ? {
            state: "ready",
            layer: { key, plugin: entry.plugin ?? "", facts },
          }
        : { state: "failed", why: "" };
}

export function hideLayer(game: string, entry: ReportEntry): void {
  delete held[game]?.[layerKey(entry)];
}
