import { ask, BROWSER, inBrowser } from "../shell/desktopClient";
import type { Failed } from "../shell/types";
import type {
  InstalledStatus,
  LookedPlugin,
  PluginChoice,
  PluginStatus,
} from "./types";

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

export type InstalledRead =
  { state: "ready"; status: InstalledStatus } | Failed;
const standing = (status: InstalledStatus) => ({
  state: "ready" as const,
  status,
});
const changed = (command: string, asked: Record<string, unknown>) =>
  ask<InstalledStatus, InstalledRead>(command, asked, standing);

/** Every plugin added from a file (0.134.0). */
export async function readInstalled(): Promise<InstalledRead | typeof BROWSER> {
  if (inBrowser()) return BROWSER;
  return changed("installed_plugins", {});
}

/** Opens the system's Open dialog for a plugin's file and says what it is; null when it was closed. Installs nothing. */
export async function lookAtPlugin(
  title: string,
): Promise<{ state: "ready"; looked: LookedPlugin | null } | Failed> {
  return ask<
    LookedPlugin | null,
    { state: "ready"; looked: LookedPlugin | null }
  >("look_at_plugin", { title }, (looked) => ({ state: "ready", looked }));
}

/** Installs the file last looked at. Runs nothing. */
export function installPlugin(token: string): Promise<InstalledRead> {
  return changed("install_plugin", { token });
}

/** Allows what the version shown asks for, and switches it on. */
export function allowPlugin(
  id: string,
  version: string,
): Promise<InstalledRead> {
  return changed("allow_plugin", { id, version });
}

export function switchPlugin(id: string, on: boolean): Promise<InstalledRead> {
  return changed("switch_plugin", { id, on });
}

/** Uses the other version kept. */
export function goBackPlugin(id: string): Promise<InstalledRead> {
  return changed("go_back_plugin", { id });
}

export function removePlugin(
  id: string,
  withKept: boolean,
): Promise<InstalledRead> {
  return changed("remove_plugin", { id, withKept });
}
