import type { PluginJob, PluginPlan } from "./types";

/** How a job stands, as message keys (written out, so the catalogue check finds each). */
export const HOW_WORDS: Record<PluginJob["how"], string> = {
  running: "jobs-how-running",
  done: "jobs-how-done",
  failed: "jobs-how-failed",
  stopped: "jobs-how-stopped",
  "cut-short": "jobs-how-cut-short",
  "put-back": "jobs-how-put-back",
};

export type RepositoryFiles = {
  repository: string;
  /** The files that would take another's place, first. */
  replaced: string[];
  added: string[];
};

/** A plan's files by repository, those that replace something first: they are what there is to lose. */
export function byRepository(files: PluginPlan["files"]): RepositoryFiles[] {
  const found = new Map<string, RepositoryFiles>();
  for (const { repository, path, replaces } of files) {
    const of = found.get(repository) ?? { repository, replaced: [], added: [] };
    (replaces ? of.replaced : of.added).push(path);
    found.set(repository, of);
  }
  return [...found.values()];
}

/** How many files a job put in place, and the ones it did not, with why. */
export function outcome(job: PluginJob): {
  put: number;
  left: { path: string; why: string }[];
} {
  return {
    put: job.files.filter((file) => file.put !== null).length,
    left: job.files.flatMap(({ path, left }) =>
      left === null ? [] : [{ path, why: left }],
    ),
  };
}

/** The jobs shown first, and how many more there are. */
export const SHOWN = 5;
