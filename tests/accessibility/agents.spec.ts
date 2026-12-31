import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  agentsHidden,
  healthyKit,
  mockHost,
  openTab,
  pluginsWith,
  sampleHome,
} from "./host";
import { comeBack, halfWritten, lineOnTop, remembers } from "./remembering";

/** Features for AI agent sessions (0.37.0): hidden unless switched on, or found in a repository. Invented data, for the audit only. */
async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    plugins_status: agentsHidden,
    choose_plugin: pluginsWith(),
    settings_list: {
      result: {
        central_file: "C:\\Sample\\settings.json",
        central_exists: false,
        settings: [],
      },
    },
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample today",
  );
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("Features for agent sessions", () => {
  test("nothing found: Something's off makes a report, not a note; no Decisions, no D key (0.100.0)", async ({
    page,
  }) => {
    await open(page);
    // Without agent sessions, Something's off makes a GitHub report to send yourself (0.100.0), never a screen note.
    await page.getByRole("button", { name: "Something's off" }).click();
    await expect(page.getByRole("dialog")).toContainText(
      "the Companion sends nothing",
    );
    await page.keyboard.press("Escape");
    const bar = page.getByRole("navigation", { name: /pages/i });
    await expect(bar.getByRole("button", { name: "Decisions" })).toHaveCount(0);
    await page.locator("main").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("d");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "First Sample today",
    );
    await audit(page);
  });

  test("Settings shows them on a press, at once, and says so", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await openTab(page, "Plugins");
    const panel = page.locator("#settings-plugin-agent-sessions");
    await expect(panel).toContainText("Off now.");
    await expect(panel).toContainText("Nothing on this PC uses it");
    await audit(page);
    await panel.getByRole("button", { name: "Always" }).click();
    await expect(panel.getByRole("status")).toContainText(
      "Agent sessions is on now.",
    );
    await expect(
      page.getByRole("button", { name: "Something's off" }),
    ).toBeVisible();
  });

  test("the Guide keeps their entries, marked, with the way to show them", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("F1");
    await page.getByRole("button", { name: "Claim", exact: true }).click();
    const article = page.getByRole("article");
    await expect(article).toContainText("It is hidden now");
    await article
      .getByRole("button", { name: "Show them, in Settings" })
      .click();
    await expect(page.locator("#settings-plugin-agent-sessions")).toBeVisible();
  });
});

test("a report half written is back after a power cut, and Not now lets it go (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  const take = page.getByRole("button", { name: "Something's off" });
  const words = page.getByLabel("What looks wrong?", { exact: false });
  await take.click();
  await words.fill("The chart is cut off");
  await comeBack(page);
  await expect(lineOnTop(page)).toBeVisible();
  await take.click();
  await expect(words).toHaveValue("The chart is cut off");
  await page.keyboard.press("Escape");
  await expect.poll(() => halfWritten(page)).toEqual({});
});
