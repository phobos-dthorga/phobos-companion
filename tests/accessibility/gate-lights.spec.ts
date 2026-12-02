import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, openTab, sampleHome } from "./host";

/** Home's checks on GitHub, the last push having passed or failed. Invented, for the audit only. */
async function open(page: Page, conclusion: "success" | "failure") {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    repo_status: {
      result: {
        repositories: [
          {
            name: "first-mods",
            root: "C:\\Sample\\first-mods",
            branch: "main",
            upstream: "origin/main",
            github: "sample/first-mods",
            pushed: null,
            ahead: 0,
            behind: 0,
            changed: 0,
            scheduled: false,
            checks: {
              state: conclusion === "success" ? "passed" : "failed",
              runs: [
                {
                  workflow: "Gate",
                  event: "push",
                  status: "completed",
                  conclusion,
                  commit: "4d332dd",
                  when: null,
                  link: null,
                },
              ],
            },
            nightly: [],
          },
        ],
        online: true,
        switchedOn: true,
      },
    },
  });
  await page.goto("/");
  await openTab(page, "Repositories");
}

test.describe("Checks on GitHub, on Home", () => {
  test("a failed one can be asked about (0.132.0)", async ({ page }) => {
    await open(page, "failure");
    await expect(page.locator("main")).toContainText("failed: Gate");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await asks(
      page,
      "the checks on GitHub",
      "Why did this fail, and can you fix it?",
    );
  });

  test("with nothing wrong there is nothing to ask", async ({ page }) => {
    await open(page, "success");
    await expect(
      page.getByRole("region", { name: "Checks on GitHub" }),
    ).toContainText("passed");
    await expect(
      page.getByRole("button", {
        name: "Ask an agent session about the checks on GitHub",
      }),
    ).toHaveCount(0);
  });
});
