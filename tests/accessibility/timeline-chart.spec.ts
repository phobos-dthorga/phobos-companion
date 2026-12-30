import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** The Timeline's chart of rivers and its days in parts (0.242.0), over a history long enough to scroll and to fold. */

const CONTROL_MIN_PX = 44;
const LONG_NAME = "Sample of a Manufacturing Mod With a Long Name";

const day = (i: number) =>
  new Date(Date.UTC(2026, 8, 20 + i)).toISOString().slice(0, 10);
const written = (product: string, on: number, minute = 0) => ({
  kind: "version-written",
  time: `${day(on)}T12:${String(minute).padStart(2, "0")}:00+00:00`,
  source: "git",
  product,
  repository: "first-mods",
  changelog: `mods/${product}/CHANGELOG.md`,
  commit: "4d332ddf0123",
  version: `1.${on}.${minute}`,
  subject: `${product} 1.${on}.${minute}`,
});

/** Invented history, for the audit only. */
const facts = [
  ...Array.from({ length: 60 }, (_, i) => written("Sample Mod", i)),
  ...Array.from({ length: 20 }, (_, i) => written("Sample Mod", 59, i + 1)),
  ...Array.from({ length: 12 }, (_, i) => written(LONG_NAME, i * 5 + 4)),
  written("Old Sample", 3),
  {
    ...written("Old Sample", 20),
    kind: "product-ended",
    mergedInto: "Sample Mod",
  },
  { ...written("Lone Sample", 30), kind: "product-ended" },
];

async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    timeline: {
      result: { repositories: ["first-mods"], log_exists: true, facts },
    },
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
  await expect(chartOf(page)).toBeVisible();
}

const chartOf = (page: Page) =>
  page.getByRole("group", { name: "What happened to each mod, day by day" });

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

for (const [name, viewport] of [
  ["wide", { width: 2560, height: 1300 }],
  ["desktop", { width: 1366, height: 768 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Timeline chart, ${name}`, () => {
    test.use({ viewport });

    test("opens at the newest day, and every day is a button of full size that covers no other", async ({
      page,
    }) => {
      await open(page);
      const chart = chartOf(page);
      await expect
        .poll(() =>
          chart.evaluate((e) => e.scrollWidth - e.clientWidth - e.scrollLeft),
        )
        .toBeLessThan(4);
      const boxes = await chart.evaluate((e) =>
        [...e.querySelectorAll("button")]
          .filter((one) => one.hasAttribute("aria-label"))
          .map((one) => {
            const { left, right, top, bottom } = one.getBoundingClientRect();
            return { left, right, top, bottom, name: one.ariaLabel! };
          }),
      );
      expect(boxes).toHaveLength(60 + 12 + 2 + 1);
      for (const [i, box] of boxes.entries()) {
        expect(box.right - box.left).toBeGreaterThanOrEqual(CONTROL_MIN_PX);
        expect(box.bottom - box.top).toBeGreaterThanOrEqual(CONTROL_MIN_PX);
        for (const other of boxes.slice(i + 1))
          expect(
            box.right <= other.left + 0.5 ||
              other.right <= box.left + 0.5 ||
              box.bottom <= other.top + 0.5 ||
              other.bottom <= box.top + 0.5,
            `${box.name} over ${other.name}`,
          ).toBe(true);
      }
      await expect(
        chart.getByRole("button", {
          name: /^Sample Mod, .*: Version written, with 0 entries, and 20 more things$/,
        }),
      ).toBeVisible();
      await audit(page);
    });

    test("the names stay at the left, and a day reached by keyboard is never under them", async ({
      page,
    }) => {
      await open(page);
      const chart = chartOf(page);
      const name = chart.getByRole("button", { name: /^Old Sample \(/ });
      const before = await name.boundingBox();
      await chart.evaluate((e) => (e.scrollLeft = 0));
      const after = await name.boundingBox();
      expect(Math.abs(before!.x - after!.x)).toBeLessThan(1);
      await chart.evaluate((e) => (e.scrollLeft = e.scrollWidth));
      const oldest = chart.getByRole("button", {
        name: /^Old Sample, .*: Version written, /,
      });
      await name.focus();
      await page.keyboard.press("Tab");
      await expect(oldest).toBeFocused();
      const box = await oldest.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(after!.x + after!.width - 1);
    });

    test("a long day shows its newest and says how many more there are", async ({
      page,
    }) => {
      await open(page);
      const rows = page.locator("section.part").first().locator("li.fact");
      const shown = await rows.count();
      expect(shown).toBeLessThan(21);
      await page
        .getByRole("button", { name: `Sample Mod: show ${21 - shown} more` })
        .click();
      await expect(rows).toHaveCount(21);
      await page
        .getByRole("button", { name: /^Sample Mod: show fewer/ })
        .click();
      await expect(rows).toHaveCount(shown);
    });

    test("choosing one mod keeps the others on the chart, each still a button", async ({
      page,
    }) => {
      await open(page);
      const chart = chartOf(page);
      const count = await chart.getByRole("button").count();
      const name = chart.getByRole("button", { name: LONG_NAME, exact: true });
      await name.click();
      await expect(name).toHaveAttribute("aria-pressed", "true");
      expect(await chart.getByRole("button").count()).toBe(count);
      await audit(page);
      await name.click();
      await expect(name).toHaveAttribute("aria-pressed", "false");
    });

    test("no name is cut off or out of its row at twice the text size", async ({
      page,
    }) => {
      await page.addInitScript(() =>
        document.addEventListener("DOMContentLoaded", () => {
          document.documentElement.style.fontSize = "32px";
        }),
      );
      await open(page);
      const spilt = await chartOf(page).evaluate((e) =>
        [...e.querySelectorAll("button[aria-pressed]")]
          .filter((one) => {
            const box = one.getBoundingClientRect();
            const words = one
              .querySelector(":scope > span")!
              .getBoundingClientRect();
            return words.height > box.height + 1 || words.right > box.right + 1;
          })
          .map((one) => one.textContent),
      );
      expect(spilt).toEqual([]);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

test("choosing a mod that ended long ago brings its river into view", async ({
  page,
}) => {
  await open(page);
  const chart = chartOf(page);
  const day = chart.getByRole("button", { name: /^Old Sample, .*: Ended/ });
  await expect(day).not.toBeInViewport();
  await chart
    .getByRole("button", { name: /^Old Sample \(/ })
    .evaluate((e: HTMLElement) => e.click());
  await expect(day).toBeInViewport();
});

test("a filter that matches nothing says so", async ({ page }) => {
  await open(page);
  await page.getByLabel("Filter what happened").fill("no such words");
  await expect(
    page.getByText("Nothing that happened has those words in it."),
  ).toBeVisible();
});

test("in high contrast the chart is plain lines, and passes the audit", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() =>
    document.documentElement.setAttribute("data-stark", ""),
  );
  await expect(page.locator(".only-lit").first()).toBeHidden();
  await audit(page);
});
