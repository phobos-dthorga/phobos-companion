import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type { PluginChoice, PluginStatus } from "./types";

type Read = { state: "ready"; plugins: PluginStatus[] } | Failed;
const ready = (plugins: PluginStatus[]) => ({
  state: "ready" as const,
  plugins,
});

/** Every plugin, whether it is on, and what was found (0.133.0). */
export async function readPlugins(): Promise<Read | typeof BROWSER> {
  if (inBrowser()) return BROWSER;
  return ask<PluginStatus[], Read>("plugins_status", {}, ready);
}

/** Keeps the person's choice for one plugin: found, on or off. */
export async function choosePlugin(
  plugin: string,
  choice: PluginChoice,
): Promise<Read> {
  return ask<PluginStatus[], Read>("choose_plugin", { plugin, choice }, ready);
}
