import { t } from "../i18n/runtime";
import { heard, started, type ProgressState } from "../shell/progress";
import type { Failed } from "../shell/types";
import {
  answerPlan,
  followJob,
  planForPage,
  planJob,
  planToFinish,
  readJobs,
} from "./desktopClient";
import type { Planned, PlanAsk } from "./door";
import type { PluginJob, PluginPlan } from "./types";

/**
 * Plugins' jobs (0.139.0, `docs/plugin-abilities.md`): what each plans to do, shown whole in a dialog of the Companion's own whatever
 * page asked for it, and what became of those the person said yes to. The host holds every step; the window keeps what it last said.
 */
export const jobs = $state<{
  list: PluginJob[];
  plan: PluginPlan | null;
  /** How far each job at work is, by its id. */
  progress: Record<string, ProgressState>;
}>({ list: [], plan: null, progress: {} });

/** Set while a plan is being asked for or stands open: one at a time, so a page never swaps it under the person's hand. */
let asking = false;
/** Tells whoever asked for the plan what the person said. */
let settle: ((began: { id: string } | null) => void) | null = null;

const following = new Set<string>();

/** Follows a job until it is over: the strip under the page bar shows it on every page, as it does any work. */
async function follow(id: string): Promise<void> {
  if (following.has(id)) return;
  following.add(id);
  jobs.progress[id] = started();
  const answer = await followJob(id, (message) => {
    jobs.progress[id] = heard(jobs.progress[id] ?? started(), message);
  });
  following.delete(id);
  delete jobs.progress[id];
  if (answer.state === "ready") useJobs(answer.jobs);
  else await loadJobs();
}

/** Takes the host's list, and follows what is at work in it. */
export function useJobs(list: PluginJob[]): void {
  jobs.list = list;
  for (const job of list) if (job.how === "running") void follow(job.id);
}

/** Asks the host once, as the window starts: a job goes on when only the window was loaded again. */
export async function loadJobs(): Promise<void> {
  const answer = await readJobs();
  if (answer.state === "ready") useJobs(answer.jobs);
}

type PlanRead = { state: "ready"; plan: PluginPlan } | Failed;

/** Has a job planned and shows the plan; what the person said, once they did. */
async function ask(read: () => Promise<PlanRead>): Promise<Planned> {
  if (asking) return { state: "failed", why: t("jobs-another-plan") };
  asking = true;
  const answer = await read();
  if (answer.state !== "ready") {
    asking = false;
    return { state: "failed", why: answer.failure.detail };
  }
  const began = await new Promise<{ id: string } | null>((done) => {
    settle = done;
    jobs.plan = answer.plan;
  });
  asking = false;
  return { state: "ready", began };
}

/** Plans a job from its button in Settings. */
export const planFromButton = (
  id: string,
  asked: PlanAsk,
  onProgress: Parameters<typeof planJob>[2],
): Promise<Planned> => ask(() => planJob(id, asked, onProgress));

/** Plans a job for the open page of a plugin. */
export const planFromPage = (
  name: string,
  asked: PlanAsk,
  onProgress: Parameters<typeof planForPage>[2],
): Promise<Planned> => ask(() => planForPage(name, asked, onProgress));

/** Shows a job's plan again, to be finished on what AI services had answered (0.211.0). */
export const planFinish = (id: string): Promise<Planned> =>
  ask(() => planToFinish(id));

function closed(began: { id: string } | null): void {
  jobs.plan = null;
  settle?.(began);
  settle = null;
}

/** The person said no, or closed the plan, which is the same. */
export function sayNo(): void {
  const plan = jobs.plan;
  if (!plan) return;
  closed(null);
  void answerPlan(plan.token, false);
}

/** The person said yes to the plan shown: why it was not begun, or null when it was. */
export async function sayYes(): Promise<string | null> {
  const plan = jobs.plan;
  if (!plan) return null;
  const answer = await answerPlan(plan.token, true);
  if (answer.state !== "ready") return answer.failure.detail;
  useJobs(answer.jobs);
  closed({ id: plan.token });
  return null;
}
