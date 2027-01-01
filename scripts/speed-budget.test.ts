import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
// @ts-expect-error: a plain script, read by Node directly
import * as budget from "./speed-budget.mjs";

describe("how large the window may get at its start (0.253.0)", () => {
  let dist: string;
  const put = (name: string, text: string) =>
    writeFileSync(join(dist, "assets", name), text);

  beforeEach(() => {
    dist = mkdtempSync(join(tmpdir(), "speed-budget-"));
    mkdirSync(join(dist, "assets"));
    writeFileSync(
      join(dist, "index.html"),
      `<script type="module" crossorigin src="/assets/index-A1.js"></script><link rel="stylesheet" crossorigin href="/assets/index-A1.css">`,
    );
    put("index-A1.css", "a{}");
    put(
      "index-A1.js",
      `const d=["assets/start-B2.js","assets/start-B2.css"];import("./start-B2.js")`,
    );
    put("start-B2.css", "b{}");
    put(
      "start-B2.js",
      `import{a as b}from"./index-A1.js";import"./shared-C3.js";import("./charts-D4.js")`,
    );
    put("shared-C3.js", "export{}");
    put("charts-D4.js", "a page's own");
  });
  afterEach(() => rmSync(dist, { recursive: true }));

  const names = () =>
    budget.startFiles(dist).map(({ name }: { name: string }) => name);

  it("counts what is read at every start, never what a page fetches when it needs it", () => {
    expect(names().sort()).toEqual([
      "index-A1.css",
      "index-A1.js",
      "shared-C3.js",
      "start-B2.css",
      "start-B2.js",
    ]);
  });

  it("refuses to measure a window built another way, rather than calling it small", () => {
    put("index-A1.js", "nothing fetched");
    expect(names).toThrow(/mend startFiles/);
  });
});

describe("what the gate says of the budget", () => {
  const files = [
    { name: "start-B2.js", bytes: 1_200_000 },
    { name: "start-B2.css", bytes: 90_000 },
  ];

  it("passes under it, with the room left", () => {
    const { over, lines } = budget.startReport(files, {
      scripts: 1_300_000,
      styles: 100_000,
    });
    expect(over).toBe(false);
    expect(lines).toEqual([
      "The window reads 1,200 kB of script at every start (1200000 bytes), 100 kB under its budget.",
      "The window reads 90 kB of style at every start (90000 bytes), 10 kB under its budget.",
    ]);
  });

  it("refuses over it, naming the files, both ways out and the number to set", () => {
    const { over, lines } = budget.startReport(files, {
      scripts: 1_100_000,
      styles: 100_000,
    });
    const said = lines.join("\n");
    expect(over).toBe(true);
    expect(said).toContain("100 kB over its budget of 1,100 kB");
    expect(said).toContain("start-B2.js 1,200 kB");
    expect(said).toContain("await import");
    expect(said).toContain("set start.scripts to 1260000 in config/");
  });

  it("only notes a slow page, and one with no number yet", () => {
    expect(budget.pagesReport({ home: 80 }, { home: 100 }).slow).toBe(false);
    expect(budget.pagesReport({ home: 180 }, { home: 100 }).slow).toBe(true);
    expect(budget.pagesReport({ atlas: 80 }, { home: 100 }).lines[0]).toContain(
      "no number",
    );
  });
});

describe("its two steps in the gate", () => {
  const { stages } = JSON.parse(readFileSync("config/gate.json", "utf-8")) as {
    stages: {
      steps: { name: string; lane?: string; advisory?: boolean }[];
    }[];
  };
  const steps = stages.flatMap((stage) => stage.steps);
  const at = (name: string) => steps.findIndex((step) => step.name === name);

  it("measure after what they measure is made, in its lane, and only the start can refuse", () => {
    for (const [step, after, advisory] of [
      ["web start size", "web build", undefined],
      ["page ready times", "window audit", true],
    ] as const) {
      expect(at(step), step).toBe(at(after) + 1);
      expect(steps[at(step)].lane).toBe(steps[at(after)].lane);
      expect(steps[at(step)].advisory).toBe(advisory);
    }
  });
});
