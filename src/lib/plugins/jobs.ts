import { dollars } from "../shell/money";
import type { PlanRequest, PluginJob, PluginPlan } from "./types";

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

type Words = { key: string; args: Record<string, string | number> };

/** The words for each quality (written out, so the catalogue check finds each). */
const QUALITY_WORDS: Record<
  NonNullable<PlanRequest["quality"]>,
  { key: string }
> = {
  low: { key: "jobs-ask-quality-low" },
  medium: { key: "jobs-ask-quality-medium" },
  high: { key: "jobs-ask-quality-high" },
};

/** What a request asks for besides its words: its size or length, and how often. */
export function requestFacts(request: PlanRequest): Words[] {
  const facts: Words[] = [];
  if (request.makes === "words")
    facts.push({
      key: "jobs-ask-words",
      args: { tokens: request.most_tokens ?? 0 },
    });
  if (request.makes === "picture") {
    facts.push({
      key: "jobs-ask-picture",
      args: {
        width: String(request.width ?? 0),
        height: String(request.height ?? 0),
      },
    });
    if (request.quality)
      facts.push({ ...QUALITY_WORDS[request.quality], args: {} });
  }
  if (request.makes === "sound")
    facts.push({
      key: request.loop ? "jobs-ask-sound-loop" : "jobs-ask-sound",
      args: { seconds: request.seconds ?? 0 },
    });
  if (request.tries > 1)
    facts.push({ key: "jobs-ask-tries", args: { count: request.tries } });
  return facts;
}

/** What a request costs, in words. */
export function priceWords(request: PlanRequest): Words {
  const { price, tries, service } = request;
  if (price.kind === "free") return { key: "jobs-ask-free", args: {} };
  if (price.kind === "plan") return { key: "jobs-ask-plan", args: { service } };
  return tries > 1
    ? {
        key: "jobs-ask-price-each",
        args: {
          each: dollars(price.each),
          all: dollars(price.each * tries),
        },
      }
    : { key: "jobs-ask-price", args: { most: dollars(price.each) } };
}

/** Whether a plan's requests go online: anything but a model on this computer does. */
export const asksOnline = (plan: PluginPlan): boolean =>
  plan.requests.some((request) => request.price.kind !== "free");

/** The jobs shown first, and how many more there are. */
export const SHOWN = 5;
