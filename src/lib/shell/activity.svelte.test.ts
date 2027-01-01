import { beforeEach, describe, expect, it } from "vitest";
import { activity, begin, end, hear } from "./activity.svelte";

describe("the jobs of the activity strip", () => {
  beforeEach(() => {
    activity.jobs = [];
    activity.finished = null;
  });

  it("times one asked ahead from when it begins to read, never its wait (0.253.0)", () => {
    const id = begin("test_lists", 1_000, true);
    expect(activity.jobs[0]).toMatchObject({ waits: true, begun: 1_000 });
    hear(id, { label: "Reading the tests" } as never, 61_000);
    expect(activity.jobs[0]).toMatchObject({ waits: false, begun: 61_000 });
    hear(id, { label: "Reading the tests" } as never, 62_000);
    end(id, 64_000);
    expect(activity.finished?.ms).toBe(3_000);
  });

  it("times one a page asked from the asking", () => {
    const id = begin("test_lists", 1_000);
    hear(id, { label: "Reading the tests" } as never, 3_000);
    end(id, 5_000);
    expect(activity.finished?.ms).toBe(4_000);
  });
});
