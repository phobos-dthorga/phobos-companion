import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { mockHost } from "./host";
import { FRAMES, openWithPluginPage } from "./pluginPages";

/**
 * The page of D'thorga Patch Watch (0.164.0): the plugin's real page, behind the Companion's real door, with what its own program
 * would answer. The program itself is tried in `own-plugins/tests`.
 */
const ID = "org.phobosdthorga.patch-watch";

const row = (id: string, state: string, found: string[] = []) => ({
  id,
  name: "VehicleRaid Framework",
  mod: "gabrieel1482.raidvehicleframework",
  game: "rimworld",
  ours: `src/${id}.cs`,
  waitsFor: `A way for ${id}`,
  retiresAs: "A flag on our Defs",
  checked: "2026-12-08",
  state,
  folder: null,
  changed: "2026-12-07",
  signs: [{ kind: "field", contains: "AutoFill", found }],
});

const answers: Parameters<typeof mockHost>[1] = {
  installed_plugins: {
    result: {
      keys: true,
      problem: null,
      plugins: [
        {
          id: ID,
          name: "D'thorga Patch Watch",
          card: {
            id: ID,
            name: "D'thorga Patch Watch",
            author: "House D'thorga",
            version: "1.0.0",
            summary: "Your patches waiting on another mod gaining a feature.",
            signed_by: "House D'thorga",
            vouched_by: null,
            own_risk: false,
            themes: [],
            charts: [],
            languages: [],
            games: [],
            guide: 1,
            pages: ["Patch watch"],
            jobs: [],
            home: true,
            atlas: false,
            settings: 0,
            itself: true,
            questions: [],
            asks: [{ kind: "pages", name: null, why: null, allowed: true }],
          },
          version: "1.0.0",
          previous: null,
          on: true,
          waits: false,
          problem: null,
          kept: 0,
          guide: [],
          pages: [{ name: "watch", title: "Patch watch", game: null }],
          jobs: [],
          withdrawn: false,
          newer: null,
          updated: null,
          settings: [],
          itself: null,
          home: [],
        },
      ],
    },
  },
  open_plugin_page: {
    result: {
      name: "0123",
      address: `${FRAMES}/0123/index.html`,
      sandbox: "allow-scripts",
      plugin: ID,
      version: "1.0.0",
      title: "Patch watch",
    },
  },
  close_plugin_page: { result: null },
  "ask_for_plugin_page:look": {
    result: {
      report: null,
      data: {
        repositories: [
          {
            name: "phobos-rimworld",
            wrong: null,
            watches: [
              row("autofill", "sign-found", [
                "VRF.Settings.excludeFromAutoFill (VRF.dll)",
              ]),
              row("hover", "waiting"),
            ],
          },
        ],
      },
    },
  },
};

async function open(page: Page) {
  await openWithPluginPage(page, "own-plugins/patch-watch/pages", answers);
  await page.getByRole("button", { name: "Patch watch", exact: true }).click();
  return page.frameLocator("iframe");
}

test.describe("The patch watch plugin's page", () => {
  test("lists each watch with its state and the signs found", async ({
    page,
  }) => {
    const frame = await open(page);
    await expect(frame.getByRole("status")).toContainText(
      "1 of 2 watched patches to read",
    );
    await expect(frame.locator("#repositories")).toContainText(
      "A sign appeared",
    );
    await expect(frame.locator("#repositories")).toContainText(
      'Sign, field with "AutoFill": VRF.Settings.excludeFromAutoFill (VRF.dll)',
    );
    await expect(frame.locator("#repositories")).toContainText(
      "Waits for: A way for hover",
    );
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`),
    ).toEqual([]);
  });
});
