import { describe, expect, it } from "vitest";
import { byRepository, outcome } from "./jobs";
import type { PluginJob } from "./types";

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
