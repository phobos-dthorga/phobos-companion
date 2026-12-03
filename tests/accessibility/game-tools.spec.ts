import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";

/** RimWorld's own tools, as an installed Companion's host answers of them (0.137.0). Invented data, for the audit only. */
function tools(change: Record<string, unknown> = {}, switched_on = true) {
  const game = {
    game: "rimworld",
    name: "RimWorld",
    plugin: "rimworld",
    wanted: true,
    version: null,
    newer: false,
    bytes: 3_145_728,
    problem: null,
    failed: null,
    ...change,
  };
  return { result: { switched_on, games: [game] } };
}

async function open(page: Page, answers: Parameters<typeof mockHost>[1]) {
  const home = sampleHome();
  home.games[0].id = "rimworld";
  await mockHost(page, {
    home_status: { result: home },
    kit_status: healthyKit,
    settings_list: {
      result: {
        central_file: "C:\Sample\settings.json",
        central_exists: false,
        settings: [],
      },
    },
    ...answers,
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

test.describe("A game's own tools", () => {
  test("are fetched by themselves, said over the game's pages until they are here", async ({
    page,
  }) => {
    await open(page, {
      game_tools: tools(),
      keep_game_tools: {
        ...tools({ version: "1.2.0" }),
        progress: [{}],
        pauseMs: 2500,
      },
    });
    const line = page.getByRole("region", { name: "RimWorld's own tools" });
    await expect(line).toContainText("being fetched from GitHub (3 MB)");
    await audit(page);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(line).toHaveCount(0);
    await openTab(page, "Plugins");
    const panel = page.locator("#settings-plugin-rimworld");
    await expect(panel).toContainText("version 1.2.0, the one this Companion");
    await audit(page);
    await page.getByRole("button", { name: "Home", exact: true }).click();
    await expect(line).toHaveCount(0);
  });

  test("say why they are not here, and come from a file", async ({ page }) => {
    await open(page, {
      game_tools: tools(),
      keep_game_tools: tools({ failed: "GitHub could not be reached" }),
      game_tools_from_file: tools({ version: "1.2.1", newer: true }),
    });
    const line = page.getByRole("region", { name: "RimWorld's own tools" });
    await expect(line).toContainText("Why: GitHub could not be reached");
    await expect(line.getByRole("button", { name: "Try again" })).toBeEnabled();
    await audit(page);
    await line.getByRole("button", { name: "From a file…" }).click();
    await expect(line).toHaveCount(0);
  });

  test("a file that is refused says why, and nothing changes", async ({
    page,
  }) => {
    await open(page, {
      game_tools: tools({}, false),
      keep_game_tools: tools({}, false),
      game_tools_from_file: {
        failure: { code: "refused", detail: "it is not a game's tools" },
      },
    });
    const line = page.getByRole("region", { name: "RimWorld's own tools" });
    await expect(line).toContainText("switched off in Going online");
    await line.getByRole("button", { name: "From a file…" }).click();
    await expect(line).toContainText("Why: it is not a game's tools");
    await audit(page);
    await line.getByRole("button", { name: "Go to Going online" }).click();
    await expect(page.locator("#settings-online")).toBeVisible();
  });
});
