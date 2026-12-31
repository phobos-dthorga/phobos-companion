import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, sampleHome } from "./host";
import { comeBack, remembers } from "./remembering";

const CONTROL_MIN_PX = 44;

const watch = "20261203-101500";

const kept = {
  watch,
  started: 1764720900,
  label: "row 12",
  minutes: 10,
  samples: 120,
  state: "ended",
  reason: null,
  counters: true,
};

/** Invented readings, for the audit only: one watch, running or kept, and its report. */
function status(running: boolean) {
  return {
    result: {
      available: true,
      report: null,
      data: {
        state: running ? "running" : "ended",
        watch,
        most_mark: 200,
        kept: [{ ...kept, state: running ? "running" : "ended" }],
        label: "row 12",
        started: kept.started,
        minutes: 10,
        every: 5,
        seconds: 600,
        elapsed: running ? 60 : 600,
        counters: true,
        reason: null,
        samples: 120,
        marks: [],
        saves: [],
        latest: null,
      },
      command_line: "python -m phobos_modkit sample-perf watch-status",
    },
  };
}

const report = {
  result: {
    available: true,
    report: {
      title: "Memory watch",
      lines: ["The heap climbed by 12 MB a minute."],
      blocks: [],
      sections: [],
    },
    data: {},
    command_line: "python -m phobos_modkit sample-perf watch-report",
  },
};

async function open(page: Page, running: boolean) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    memory_status: status(running),
    memory_report: report,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("u");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("memory");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  const small = await page
    .locator("main")
    .evaluate(
      (root, min) =>
        [...root.querySelectorAll("button, summary, input")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height < min).length,
      CONTROL_MIN_PX,
    );
  expect(small).toBe(0);
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Memory page, ${name}`, () => {
    test.use({ viewport });

    test("a kept watch's report can be asked about (0.132.0)", async ({
      page,
    }) => {
      await open(page, false);
      await expect(page.locator("main")).toContainText(
        "The heap climbed by 12 MB a minute.",
      );
      await audit(page);
      await page.screenshot({
        path: `artifacts/memory-ask-${name}.png`,
        fullPage: true,
      });
      await asks(
        page,
        `memory watch ${watch}`,
        "Is the game's memory healthy here, and what grew?",
      );
    });

    test("so can the watch running now (0.132.0)", async ({ page }) => {
      await open(page, true);
      await audit(page);
      await asks(
        page,
        "the memory watch running now",
        "Is this going as it should?",
      );
    });
  });
}

test("a watch's label stands there after a power cut (0.248.0)", async ({
  page,
}) => {
  await open(page, false);
  await remembers(page);
  await page.keyboard.press("u");
  const label = page.locator(".label-field textarea").first();
  await label.fill("Ten caravans");
  await comeBack(page);
  await expect(label).toHaveValue("Ten caravans");
});
