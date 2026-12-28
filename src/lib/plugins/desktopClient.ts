import {
  ask,
  BROWSER,
  inBrowser,
  progressChannel,
} from "../shell/desktopClient";
import type { OnProgress } from "../shell/progress";
import type { Failed } from "../shell/types";
import type { AskedForPage, PageAnswer, PageAsk, PlanAsk } from "./door";
import type {
  DiaryEntry,
  GameToolsShown,
  InstalledStatus,
  LookedPlugin,
  OpenedPage,
  PluginJob,
  PluginListShown,
  PluginChoice,
  PluginPlan,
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

export type GameToolsRead = { state: "ready"; shown: GameToolsShown } | Failed;
const tools = (command: string, asked: Record<string, unknown>) =>
  ask<GameToolsShown, GameToolsRead>(command, asked, (shown) => ({
    state: "ready",
    shown,
  }));

/** Every game whose own tools the installer left out, and how they stand (0.137.0). */
export async function readGameTools(): Promise<GameToolsRead | typeof BROWSER> {
  if (inBrowser()) return BROWSER;
  return tools("game_tools", {});
}

/** Fetches those that are wanted and missing, or newer on the public list; `again` tries once more what failed. */
export function keepGameTools(again: boolean): Promise<GameToolsRead> {
  return tools("keep_game_tools", { again });
}

/** Opens the system's Open dialog for a game's tools, and puts them in; nothing changes when it was closed. */
export function gameToolsFromFile(title: string): Promise<GameToolsRead> {
  return tools("game_tools_from_file", { title });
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

/**
 * Allows what the version shown asks for, and switches it on. `ownRisk` is the person's yes to the warning (0.136.0), without which
 * the host allows no unsigned plugin that runs anything.
 */
export function allowPlugin(
  id: string,
  version: string,
  ownRisk: boolean,
): Promise<InstalledRead> {
  return changed("allow_plugin", { id, version, ownRisk });
}

/** What the program does by itself: the public list about once a day, and newer versions from it (0.136.0). */
export async function keepPluginsNew(): Promise<
  InstalledRead | typeof BROWSER
> {
  if (inBrowser()) return BROWSER;
  return changed("keep_plugins_new", {});
}

/** The public list beside what is installed; with `refresh`, a press, read from GitHub first (0.136.0). */
export function readPluginList(
  refresh: boolean,
): Promise<{ state: "ready"; shown: PluginListShown } | Failed> {
  return ask<PluginListShown, { state: "ready"; shown: PluginListShown }>(
    "plugin_list",
    { refresh },
    (shown) => ({ state: "ready", shown }),
  );
}

/** Fetches a plugin the public list names and says what it is. Installs nothing. */
export function lookAtListed(
  id: string,
  version: string,
): Promise<{ state: "ready"; looked: LookedPlugin | null } | Failed> {
  return ask<LookedPlugin, { state: "ready"; looked: LookedPlugin | null }>(
    "look_at_listed_plugin",
    { id, version },
    (looked) => ({ state: "ready", looked }),
  );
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

/** Keeps one of a plugin's settings (0.140.0); null goes back to its default. */
export function setPluginSetting(
  id: string,
  version: string,
  name: string,
  value: unknown,
): Promise<InstalledRead> {
  return changed("set_plugin_setting", { id, version, name, value });
}

/** Opens the system's folder dialog for one of them; nothing changes when it was closed. */
export function pickPluginFolder(
  id: string,
  version: string,
  name: string,
  title: string,
): Promise<InstalledRead> {
  return changed("pick_plugin_folder", { id, version, name, title });
}

/** Lets a plugin work by itself this often, in hours, or no longer (0.140.0). */
export function letPluginByItself(
  id: string,
  version: string,
  every: number | null,
): Promise<InstalledRead> {
  return changed("let_plugin_by_itself", { id, version, every });
}

/** Runs now what it would by itself. */
export function runPluginNow(id: string): Promise<InstalledRead> {
  return changed("run_plugin_now", { id });
}

/** Runs every plugin whose time it is; the host decides which. */
export function workByThemselves(): Promise<InstalledRead> {
  return changed("plugins_by_themselves", {});
}

/** What happened to plugins, the newest first (0.140.0). */
export function readDiary(): Promise<
  { state: "ready"; diary: DiaryEntry[] } | Failed
> {
  return ask<DiaryEntry[], { state: "ready"; diary: DiaryEntry[] }>(
    "plugin_diary",
    {},
    (diary) => ({ state: "ready", diary }),
  );
}

/** Opens one of a plugin's own pages for its frame (0.135.0); opening one closes any other. */
export function openPage(
  id: string,
  page: string,
): Promise<{ state: "ready"; opened: OpenedPage } | Failed> {
  return ask<OpenedPage, { state: "ready"; opened: OpenedPage }>(
    "open_plugin_page",
    { id, page },
    (opened) => ({ state: "ready", opened }),
  );
}

export async function closePage(name: string): Promise<void> {
  await ask<null, null>("close_plugin_page", { name }, () => null);
}

export type JobsRead = { state: "ready"; jobs: PluginJob[] } | Failed;
const listed = (jobs: PluginJob[]) => ({ state: "ready" as const, jobs });

/** Every job plugins did or do now, the newest first (0.139.0). */
export async function readJobs(): Promise<JobsRead | typeof BROWSER> {
  if (inBrowser()) return BROWSER;
  return ask<PluginJob[], JobsRead>("plugin_jobs", {}, listed);
}

type PlanRead = { state: "ready"; plan: PluginPlan } | Failed;
const planned = (plan: PluginPlan) => ({ state: "ready" as const, plan });

/** Asks a plugin what one of its jobs would do. It changes nothing: the plan waits for the person. */
export function planJob(
  id: string,
  asked: PlanAsk,
  onProgress: OnProgress,
): Promise<PlanRead> {
  return ask<PluginPlan, PlanRead>(
    "plan_plugin_job",
    { id, asked, onProgress: progressChannel(onProgress) },
    planned,
  );
}

/** The plan of a job that did not end well, again, to be finished on what AI services had answered (0.211.0). It changes nothing. */
export function planToFinish(id: string): Promise<PlanRead> {
  return ask<PluginPlan, PlanRead>(
    "plan_to_finish_plugin_job",
    { id },
    planned,
  );
}

/** The same for the plugin's own page that is open: only just after a press, as a report that goes online is. */
export function planForPage(
  name: string,
  asked: PlanAsk,
  onProgress: OnProgress,
): Promise<PlanRead> {
  const pressed = navigator.userActivation?.isActive ?? false;
  return ask<PluginPlan, PlanRead>(
    "plan_for_plugin_page",
    { name, asked, pressed, onProgress: progressChannel(onProgress) },
    planned,
  );
}

/** The person's answer to the plan of this name: yes does exactly that, once. */
export function answerPlan(token: string, yes: boolean): Promise<JobsRead> {
  return ask<PluginJob[], JobsRead>(
    "answer_plugin_plan",
    { token, yes },
    listed,
  );
}

/** Hears how far a job is until it is over, and then how every job stands. */
export function followJob(
  id: string,
  onProgress: OnProgress,
): Promise<JobsRead> {
  return ask<PluginJob[], JobsRead>(
    "follow_plugin_job",
    { id, onProgress: progressChannel(onProgress) },
    listed,
  );
}

/** Ends a job at work; why it could not be, or null. */
export async function stopJob(id: string): Promise<string | null> {
  const answer = await ask<null, { state: "ready" }>(
    "stop_plugin_job",
    { id },
    () => ({ state: "ready" }),
  );
  return "failure" in answer ? answer.failure.detail : null;
}

/** Puts back what a job changed in repositories. */
export function putBackJob(id: string): Promise<JobsRead> {
  return ask<PluginJob[], JobsRead>("put_back_plugin_job", { id }, listed);
}

/** Says the person has seen what a job could not offer them (0.233.0), and how every job stands then. */
export function seenUnoffered(id: string): Promise<JobsRead> {
  return ask<PluginJob[], JobsRead>("seen_unoffered", { id }, listed);
}

/** Shows one file of what a job could not offer in the file manager: the host finds it by its places on the job's record. */
export function showUnoffered(
  id: string,
  thing: number,
  one: number,
): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>(
    "show_unoffered",
    { id, thing, one },
    () => ({ state: "ready" }),
  );
}

/** One picture a waiting plan's request goes by (0.142.0): the host hands over only those of the plan shown. */
export function planPicture(
  token: string,
  request: number,
  picture: number,
): Promise<{ state: "ready"; bytes: Uint8Array } | Failed> {
  return ask<ArrayBuffer | number[], { state: "ready"; bytes: Uint8Array }>(
    "plugin_plan_picture",
    { token, request, picture },
    (raw) => ({
      state: "ready",
      bytes:
        raw instanceof ArrayBuffer ? new Uint8Array(raw) : Uint8Array.from(raw),
    }),
  );
}

/** Shows what AI services answered for a job in the file manager. */
export function showAnswers(id: string): Promise<{ state: "ready" } | Failed> {
  return ask<null, { state: "ready" }>("show_plugin_answers", { id }, () => ({
    state: "ready",
  }));
}

/**
 * Runs a report of the open page's own plugin, for the page. Whether something was pressed just now goes with it: the engine counts
 * a press inside the frame as the window's too, and a report that goes online runs for nothing less.
 */
export async function askForPage(
  name: string,
  asked: PageAsk,
  onProgress: OnProgress,
): Promise<AskedForPage> {
  const pressed = navigator.userActivation?.isActive ?? false;
  const answer = await ask<PageAnswer, AskedForPage>(
    "ask_for_plugin_page",
    { name, asked, pressed, onProgress: progressChannel(onProgress) },
    ({ report, data }) => ({ state: "ready", answer: { report, data } }),
  );
  return "failure" in answer
    ? { state: "failed", why: answer.failure.detail }
    : answer;
}
