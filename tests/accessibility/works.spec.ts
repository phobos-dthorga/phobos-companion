import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** A made-up save's works (0.231.0, slice sub-yd-s8): one under way, waiting for its goods. */
const REPORT = {
  format: 1,
  title: "Works in stages",
  lines: ["Read from the save as it was written."],
  blocks: [],
  sections: [
    {
      heading: "Under way",
      level: 2,
      blocks: [
        {
          type: "table",
          headers: ["Work", "Stage", "Waits for"],
          rows: [["a sample hull", "2 of 5: her hull", "goods"]],
          values: [[null, null, null]],
        },
      ],
    },
  ],
};

async function open(page: Page, answer: Record<string, unknown>) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    works_read: { result: answer },
  });
  await page.goto("/");
  // The window must be up before a key reaches it: a key pressed while it loads is lost on a slow machine.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Shift+Y");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

const answered = (counts: Record<string, number>) => ({
  available: true,
  ok: true,
  refusal: null,
  report: REPORT,
  data: { counts, snapshot: { wear: [] } },
});

test.describe("Works in stages", () => {
  test("shows the newest save's works, its totals and what is worth a look", async ({
    page,
  }) => {
    await open(
      page,
      answered({ underWay: 1, finished: 2, refitsDue: 3, looks: 1 }),
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "What you are building in First Sample",
    );
    await expect(
      page.getByText("1 under way, 2 finished, and 3 refits due."),
    ).toBeVisible();
    await expect(page.getByText("1 thing is worth a look")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Under way" }),
    ).toBeVisible();
    await audit(page);
  });

  test("says in words when the save holds none", async ({ page }) => {
    await open(
      page,
      answered({ underWay: 0, finished: 0, refitsDue: 0, looks: 0 }),
    );
    await expect(
      page.getByText(
        "This save holds nothing built in stages, and nothing that wears.",
      ),
    ).toBeVisible();
    await audit(page);
  });

  test("says in words when the game's tools read none", async ({ page }) => {
    await open(page, {
      available: false,
      ok: false,
      refusal: null,
      report: null,
      data: null,
    });
    await expect(
      page.getByText("don't read works built in stages from a save yet"),
    ).toBeVisible();
    await audit(page);
  });
});
