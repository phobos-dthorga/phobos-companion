import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** A made-up save's plans (0.199.0, slice fa-s6): one plan afoot, one ended, two facts and one thing worth a look. */
const REPORT = {
  format: 1,
  title: "Plans of attack",
  lines: ["2 plans and 2 facts in the newest save."],
  blocks: [],
  sections: [
    {
      heading: "Plans afoot",
      level: 2,
      blocks: [
        {
          type: "table",
          headers: ["Plan", "From", "Against", "Stage"],
          rows: [["1", "A sample town", "Your home", "Gather"]],
          values: [[1, null, null, null]],
        },
      ],
    },
  ],
};

async function open(page: Page, answer: Record<string, unknown>) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    plans_read: { result: answer },
  });
  await page.goto("/");
  // The window must be up before a key reaches it: a key pressed while it loads is lost on a slow machine.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Shift+I");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("Plans", () => {
  test("shows the newest save's plans, its totals and what is worth a look", async ({
    page,
  }) => {
    await open(page, {
      available: true,
      ok: true,
      refusal: null,
      report: REPORT,
      data: {
        counts: { plans: 2, afoot: 1, struck: 0, ended: 1, facts: 2, looks: 1 },
      },
    });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Who plans against you in First Sample",
    );
    await expect(
      page.getByText(
        "1 afoot, 1 ended (0 became an attack), and 2 things known.",
      ),
    ).toBeVisible();
    await expect(page.getByText("1 thing is worth a look")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Plans afoot" }),
    ).toBeVisible();
    await audit(page);
  });

  test("says in words when the save holds none", async ({ page }) => {
    await open(page, {
      available: true,
      ok: true,
      refusal: null,
      report: REPORT,
      data: {
        counts: { plans: 0, afoot: 0, struck: 0, ended: 0, facts: 0, looks: 0 },
      },
    });
    await expect(
      page.getByText(
        "This save holds no plans of attack and nothing known yet.",
      ),
    ).toBeVisible();
    await audit(page);
  });

  test("says in words when the game's tools read no plans", async ({
    page,
  }) => {
    await open(page, {
      available: false,
      ok: false,
      refusal: null,
      report: null,
      data: null,
    });
    await expect(
      page.getByText("don't read plans of attack from a save yet"),
    ).toBeVisible();
    await audit(page);
  });
});
