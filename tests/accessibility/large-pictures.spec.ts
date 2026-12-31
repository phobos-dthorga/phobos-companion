import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** Folding the large pictures on Changes and the Timeline, and the setting that says how each starts (0.245.0). */

const CONTROL_MIN_PX = 44;

/** Invented history, for the audit only. */
const facts = ["2026-12-01", "2026-12-04"].map((day) => ({
  kind: "version-written",
  time: `${day}T12:00:00+00:00`,
  source: "git",
  product: "Sample Mod",
  repository: "first-mods",
  changelog: "mods/SampleMod/CHANGELOG.md",
  commit: "4d332ddf0123",
  version: "1.0.0",
  subject: "Sample Mod 1.0.0",
}));

const versions = ["0.2.0", "0.1.0"].map((version) => ({
  version,
  heading: "2026-12-04",
  summary: "Sample release",
  entries: [
    {
      version,
      section: "Added",
      text: "**Boats.** Sample change.",
      lead: "Boats.",
      aboutSaves: false,
      commit: "4d332ddf0123",
    },
  ],
}));

async function start(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    timeline: {
      result: { repositories: ["first-mods"], log_exists: true, facts },
    },
    changes_list: {
      result: [
        {
          repository: "first-mods",
          changelogs: [
            {
              changelog: "mods/SampleMod/CHANGELOG.md",
              product: "Sample Mod",
              versionsInAll: 2,
              versions,
            },
          ],
        },
      ],
    },
  } as never);
  await page.goto("/");
}

const goTo = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const chart = (page: Page) =>
  page.getByRole("group", { name: "What happened to each mod, day by day" });

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test("the Timeline's chart folds away and comes back, and the keyboard keeps its place", async ({
  page,
}) => {
  await start(page);
  await goTo(page, "Timeline");
  await expect(chart(page)).toBeVisible();
  const fold = page.getByRole("button", { name: "Fold the chart away" });
  const box = await fold.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(CONTROL_MIN_PX);
  await fold.focus();
  await page.keyboard.press("Enter");
  await expect(chart(page)).toHaveCount(0);
  const show = page.getByRole("button", { name: "Show the chart" });
  await expect(show).toBeFocused();
  await expect(show).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("heading", { name: "At a glance" }),
  ).toBeVisible();
  await audit(page);
  await page.keyboard.press("Enter");
  await expect(chart(page)).toBeVisible();
});

test("Settings says how the pictures start, and the choice outlives the window", async ({
  page,
}) => {
  await start(page);
  await goTo(page, "Settings");
  const starts = page.getByRole("group", {
    name: "The large pictures on Changes and the Timeline",
  });
  await expect(
    starts.getByRole("button", { name: "Open", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await starts.getByRole("button", { name: "Folded away" }).click();
  await audit(page);
  await goTo(page, "Timeline");
  await expect(
    page.getByRole("button", { name: "Show the chart" }),
  ).toBeVisible();
  await page.reload();
  await goTo(page, "Timeline");
  await page.getByRole("button", { name: "Show the chart" }).click();
  await expect(chart(page)).toBeVisible();
  await goTo(page, "Changes");
  await expect(
    page.getByRole("button", { name: "Show the eggs" }),
  ).toBeVisible();
});
