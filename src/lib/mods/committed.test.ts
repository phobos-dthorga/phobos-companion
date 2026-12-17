import { describe, expect, it } from "vitest";
import { summarise, type CommittedMod, type CommittedPlan } from "./committed";

function mod(
  name: string,
  state: CommittedMod["state"],
  extra: Partial<CommittedMod> = {},
): CommittedMod {
  return {
    mod: name,
    name: `D'thorga ${name}`,
    installed: "0.1.0",
    version: "0.2.0",
    state,
    reasons: [],
    gain: [],
    leftOut: 0,
    notPushed: false,
    ...extra,
  };
}

function plan(
  mods: CommittedMod[],
  extra: Partial<CommittedPlan> = {},
): CommittedPlan {
  return {
    repository: "repo",
    commit: "abc",
    upstream: "origin/main",
    notPushed: 0,
    guarded: true,
    claimsRead: true,
    fingerprint: "0123456789abcdef",
    mods,
    goes: mods.filter((m) => m.state === "goes").map((m) => m.mod),
    gameRunning: [],
    ...extra,
  };
}

describe("summarise", () => {
  it("runs only the plans that put something in, each with its own fingerprint", () => {
    const summary = summarise([
      {
        repository: "first",
        state: "ready",
        plan: plan(
          [
            mod("Boats", "goes", { leftOut: 2 }),
            mod("Farming", "waits", {
              reasons: [
                {
                  kind: "claimed",
                  words: "A session holds a claim on Farming 0.20.0",
                },
              ],
            }),
            mod("Tap", "same"),
          ],
          { notPushed: 3 },
        ),
      },
      {
        repository: "second",
        state: "ready",
        plan: plan([mod("Quiet", "same")], {
          fingerprint: "fedcba9876543210",
          guarded: false,
        }),
      },
      { repository: "third", state: "refused", reason: "no upstream" },
    ]);
    expect(summary.goes.map((l) => [l.repository, l.mod.mod])).toEqual([
      ["first", "Boats"],
    ]);
    expect(summary.waits.map((l) => l.mod.mod)).toEqual(["Farming"]);
    expect(summary.toRun).toEqual([
      { repository: "first", fingerprint: "0123456789abcdef", count: 1 },
    ]);
    expect(summary.refused).toEqual([
      { repository: "third", reason: "no upstream" },
    ]);
    expect([
      summary.leftOut,
      summary.notPushed,
      summary.unguarded,
      summary.claimsUnread,
    ]).toEqual([2, 3, ["second"], false]);
  });

  it("says when the claims board could not be read", () => {
    expect(
      summarise([
        {
          repository: "r",
          state: "ready",
          plan: plan([], { claimsRead: false }),
        },
      ]).claimsUnread,
    ).toBe(true);
  });
});
