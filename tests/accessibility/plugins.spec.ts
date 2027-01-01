import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  healthyKit,
  mockHost,
  openTab,
  pluginsWith,
  sampleHome,
  toPage,
} from "./host";

const ALL = [
  "agent-sessions",
  "workshop-publishing",
  "safe-copies",
  "rimworld",
];

/** Plugins (0.133.0): what is left with them off, and switching one. Invented data, for the audit only. */
async function open(page: Page, off: string[], rimworld = false) {
  const home = sampleHome();
  if (rimworld) home.games[0].id = "rimworld";
  await mockHost(page, {
    home_status: { result: home },
    kit_status: healthyKit,
    plugins_status: pluginsWith(...off),
    records_automatic: { result: null },
    records_status: {
      result: {
        folder: null,
        folderExists: false,
        records: [],
        copies: [],
        newest: null,
        ageDays: null,
        staleDays: 7,
        stale: true,
      },
    },
    choose_plugin: pluginsWith(...off.filter((id) => id !== "safe-copies")),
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

test.describe("Plugins", () => {
  test("all off: the plain Companion, without their pages, keys or places to go", async ({
    page,
  }) => {
    await open(page, ALL);
    const bar = page.getByRole("navigation", { name: /pages/i });
    for (const name of ["Publish", "Safe copies", "Decisions", "Picks"])
      await expect(bar.getByRole("button", { name, exact: true })).toHaveCount(
        0,
      );
    for (const name of ["Home", "Settings", "Guide"])
      await expect(bar.getByRole("button", { name, exact: true })).toHaveCount(
        1,
      );
    for (const name of ["Publish", "Changes", "Timeline"]) {
      await bar.getByRole("button", { name: "Code", exact: true }).click();
      await expect(bar.getByRole("button", { name, exact: true })).toHaveCount(
        name === "Publish" ? 0 : 1,
      );
    }
    await page.locator("main").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Shift+W");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "First Sample today",
    );
    await page.keyboard.press("/");
    await page.keyboard.type("publish");
    await expect(
      page.getByRole("dialog").getByText("Publish › Change note"),
    ).toHaveCount(0);
    await audit(page);
  });

  test("an address to a page whose plugin is off says so, with the way to switch it on", async ({
    page,
  }) => {
    await open(page, ["safe-copies"]);
    await page.locator("main").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("/");
    await page.keyboard.type("dthorga://safecopies/first");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Safe copies is off",
    );
    await audit(page);
    await page.getByRole("button", { name: "Choose in Settings" }).click();
    const panel = page.locator("#settings-plugin-safe-copies");
    await expect(panel).toContainText("Off now.");
    await audit(page);
    await panel.getByRole("button", { name: "Always" }).click();
    await expect(panel.getByRole("status")).toContainText("is on now.");
    await toPage(page, "Safe copies");
    await expect(page.getByRole("heading", { level: 1 })).not.toContainText(
      "is off",
    );
  });

  test("with every plugin off, the records still want a copy and can have one", async ({
    page,
  }) => {
    await open(page, ALL);
    await page
      .getByRole("listitem", { name: "Your records want a copy" })
      .getByRole("button", { name: "Back them up" })
      .click();
    const panel = page.getByRole("region", { name: "Back up your records" });
    await expect(
      panel.getByRole("button", { name: "Choose the folder" }),
    ).toBeEnabled();
    await audit(page);
  });

  test("a game whose tools are off says so over its pages, and not over Settings", async ({
    page,
  }) => {
    await open(page, ["rimworld"], true);
    const line = page.getByText("this game's own tools are missing");
    await expect(line).toBeVisible();
    await audit(page);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(line).toHaveCount(0);
  });
});
