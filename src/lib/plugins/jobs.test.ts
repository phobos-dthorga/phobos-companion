import { describe, expect, it } from "vitest";
import {
  asksOnline,
  byRepository,
  cameWords,
  notOffered,
  outcome,
  priceWords,
  requestFacts,
  unofferedLine,
  untold,
  untoldThings,
} from "./jobs";
import type { PlanRequest, PluginJob, PluginPlan } from "./types";

describe("a plan's files", () => {
  it("are told by repository, with those that replace something apart", () => {
    const file = (repository: string, path: string, replaces: boolean) => ({
      repository,
      path,
      replaces,
    });
    expect(
      byRepository([
        file("mods", "art/new.png", false),
        file("tools", "list.json", true),
        file("mods", "art/old.png", true),
      ]),
    ).toEqual([
      { repository: "mods", replaced: ["art/old.png"], added: ["art/new.png"] },
      { repository: "tools", replaced: ["list.json"], added: [] },
    ]);
    expect(byRepository([])).toEqual([]);
  });
});

describe("what became of a job's files", () => {
  it("counts those put in place and says why each other was left", () => {
    const file = (path: string, put: string | null, left: string | null) => ({
      repository: "mods",
      path,
      replaced: false,
      put,
      left,
    });
    const job = {
      files: [
        file("a.txt", "0".repeat(64), null),
        file("b.txt", null, "it changed since the plan"),
        file("c.txt", null, null),
      ],
    } as Partial<PluginJob> as PluginJob;
    expect(outcome(job)).toEqual({
      put: 1,
      left: [{ path: "b.txt", why: "it changed since the plan" }],
    });
  });
});

describe("what a job could not offer", () => {
  const thing = (title: string, since = false) => ({
    repository: "mods",
    id: title,
    title,
    why: "not a plain file",
    tries: [],
    since,
  });
  const job = (tell: boolean, ...unoffered: ReturnType<typeof thing>[]) =>
    ({ tell, unoffered }) as Partial<PluginJob> as PluginJob;

  it("is told job by job, without what a later job offered, each by its place on the record", () => {
    const list = [
      job(false, thing("seen")),
      job(true, thing("since", true), thing("hull"), thing("deck")),
    ];
    expect(untold(list)).toEqual([list[1]]);
    expect(notOffered(list[1]).map((one) => [one.title, one.place])).toEqual([
      ["hull", 1],
      ["deck", 2],
    ]);
    expect(untoldThings(list)).toBe(2);
  });

  it("is one line with its name, where it has one", () => {
    expect(unofferedLine(thing("Hull"))).toBe("Hull: not a plain file");
    expect(unofferedLine({ ...thing(""), why: "The deck: gone" })).toBe(
      "The deck: gone",
    );
  });
});

describe("what came for a job that did not end well", () => {
  const job = (
    change: Partial<PluginJob>,
    asked: Partial<PluginJob["asked"][number]>[] = [{}],
  ) =>
    ({
      how: "failed",
      answers: "pictures",
      asked: asked.map((one) => ({
        got: 1,
        most: 187_843,
        spent: 49_152,
        ...one,
      })),
      ...change,
    }) as PluginJob;
  const keys = (of: PluginJob) => cameWords(of).map((one) => one.key);

  it("says how many came and what they cost, all requests together", () => {
    const [came, cost] = cameWords(job({}, [{}, { got: 2, spent: 50_848 }]));
    expect(came).toEqual({ key: "jobs-came-pictures", args: { count: 3 } });
    expect(cost.key).toBe("jobs-came-cost");
    expect(cost.args.spent).toContain("0.10");
  });

  it("is said however the job was ended, and never for one that ended well", () => {
    for (const how of ["failed", "stopped", "cut-short"] as const)
      expect(keys(job({ how }))).toHaveLength(2);
    for (const how of ["running", "done", "put-back"] as const)
      expect(keys(job({ how }))).toEqual([]);
  });

  it("never says that something is kept when it is not", () => {
    expect(keys(job({ answers: null }))[0]).toBe("jobs-came-gone");
  });

  it("says when nothing came but it was charged for, or it cost nothing", () => {
    expect(keys(job({ answers: null }, [{ got: 0 }]))).toEqual([
      "jobs-came-none",
    ]);
    expect(keys(job({ answers: null }, [{ got: 0, spent: 0 }]))).toEqual([]);
    expect(keys(job({ answers: "answers" }, [{ most: 0, spent: 0 }]))).toEqual([
      "jobs-came-answers",
      "jobs-came-free",
    ]);
  });
});

describe("what a plan would ask AI services for", () => {
  const request = (change: Partial<PlanRequest>): PlanRequest => ({
    id: "rain",
    makes: "words",
    prompt: "Name a rain.",
    tries: 1,
    service: "Ollama",
    model: "sample-model",
    price: { kind: "free" },
    ...change,
  });
  const keys = (of: PlanRequest) => requestFacts(of).map((fact) => fact.key);

  it("says its size or length, and how often", () => {
    expect(requestFacts(request({ most_tokens: 200 }))).toEqual([
      { key: "jobs-ask-words", args: { tokens: 200 } },
    ]);
    expect(
      keys(
        request({ makes: "picture", width: 64, height: 64, quality: "low" }),
      ),
    ).toEqual(["jobs-ask-picture", "jobs-ask-quality-low"]);
    expect(
      keys(request({ makes: "sound", seconds: 2, loop: true, tries: 3 })),
    ).toEqual(["jobs-ask-sound-loop", "jobs-ask-tries"]);
  });

  it("says what each costs, and all of them together when there are more", () => {
    const most = { kind: "most", each: 60_000, measured: true } as const;
    expect(priceWords(request({})).key).toBe("jobs-ask-free");
    expect(priceWords(request({ price: { kind: "plan" } })).args).toEqual({
      service: "Ollama",
    });
    expect(priceWords(request({ price: most })).args.most).toContain("0.06");
    expect(priceWords(request({ price: most, tries: 2 })).args.all).toContain(
      "0.12",
    );
  });

  it("goes online for anything but a model on this computer", () => {
    const plan = (requests: PlanRequest[]) => ({ requests }) as PluginPlan;
    expect(asksOnline(plan([]))).toBe(false);
    expect(asksOnline(plan([request({})]))).toBe(false);
    expect(asksOnline(plan([request({ price: { kind: "plan" } })]))).toBe(true);
  });
});
