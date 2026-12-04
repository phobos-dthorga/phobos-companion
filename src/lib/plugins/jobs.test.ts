import { describe, expect, it } from "vitest";
import {
  asksOnline,
  byRepository,
  outcome,
  priceWords,
  requestFacts,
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
