import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";

/** What a plugin joins (0.140.0, slice 7): its settings, working by itself, the one place for all, Home and the Atlas. Invented data. */
const ID = "org.example.relays";
const NOW = Math.floor(Date.now() / 1000);

type Change = {
  limit?: number;
  every?: number | null;
  changed?: boolean;
  failed?: string | null;
};

function standing({ limit, every, changed, failed }: Change = {}) {
  return {
    result: {
      keys: true,
      problem: null,
      plugins: [
        {
          id: ID,
          name: "Relays",
          card: {
            id: ID,
            name: "Relays",
            author: "A tester",
            version: "1.0.0",
            summary: "Where your relays stand.",
            signed_by: "House D'thorga",
            vouched_by: null,
            own_risk: false,
            themes: [],
            charts: [],
            languages: [],
            games: [],
            guide: 0,
            pages: [],
            jobs: [],
            home: true,
            atlas: true,
            settings: 5,
            itself: true,
            questions: [{ question: "Where are my relays?", online: false }],
            asks: [
              { kind: "tools", name: null, why: null, allowed: true },
              {
                kind: "online",
                name: "api.example.org",
                why: "to read the bands",
                allowed: true,
              },
            ],
          },
          version: "1.0.0",
          previous: null,
          on: true,
          waits: false,
          problem: null,
          kept: 0,
          guide: [],
          pages: [],
          jobs: [],
          withdrawn: false,
          newer: null,
          updated: null,
          settings: [
            {
              name: "limit",
              title: "Say so when a relay is weaker than",
              help: "As the game's own Net page has it.",
              kind: "number",
              default: 20,
              least: 1,
              most: 100,
              unit: "%",
              value: limit ?? 20,
              chosen: limit !== undefined,
            },
            {
              name: "night",
              title: "Count the night paths",
              help: null,
              kind: "switch",
              default: true,
              value: true,
              chosen: false,
            },
            {
              name: "order",
              title: "Order",
              help: null,
              kind: "choice",
              default: "name",
              choices: [
                { name: "name", title: "By name" },
                { name: "strength", title: "By strength" },
              ],
              value: "name",
              chosen: false,
            },
            {
              name: "skip",
              title: "Leave out",
              help: null,
              kind: "text",
              default: "",
              value: "",
              chosen: false,
            },
            {
              name: "folder",
              title: "Where the recordings are",
              help: null,
              kind: "folder",
              value: "C:\\Sample\\Recordings",
              chosen: true,
            },
          ],
          itself: {
            every: every ?? null,
            last: every ? NOW : null,
            failed: failed ?? null,
            changed: changed ?? false,
            reads: [
              { what: "Is any relay weak?", online: false },
              { what: "How are the bands?", online: true },
            ],
          },
          home: [
            {
              title: "A relay's battery is low",
              text: null,
              attention: false,
              time: NOW,
              game: null,
              command: `${ID}/relays`,
              report: "weak",
              listed: false,
            },
            {
              title: "A relay is weak",
              text: "North ridge is at 12 %.",
              attention: true,
              time: NOW,
              game: "first",
              command: `${ID}/relays`,
              report: null,
              listed: true,
            },
            {
              title: "Not for this game",
              text: null,
              attention: false,
              time: NOW,
              game: "second",
              command: `${ID}/relays`,
              report: null,
              listed: true,
            },
          ],
        },
      ],
    },
  };
}

const diary = Array.from({ length: 12 }, (_, index) => ({
  time: NOW - index * 60,
  plugin: ID,
  name: "Relays",
  version: "1.0.0",
  what: index === 0 ? "worked" : index === 1 ? "failed" : "on",
  detail: index === 1 ? "the save can't be read" : null,
  times: index === 0 ? 7 : 1,
  since: index === 0 ? NOW - 7 * 3600 : null,
}));

const report = JSON.parse(
  readFileSync(
    new URL("./example-atlas-report.json", import.meta.url),
    "utf-8",
  ),
);

const LAYER = "Where are my relays?";
const catalogue = {
  result: [
    {
      command: "sample-save",
      report: "atlas",
      question: "What does my world look like?",
      surface: "globe",
      waits: null,
      plugin: null,
      online: false,
    },
    {
      command: `${ID}/relays`,
      report: null,
      question: LAYER,
      surface: "atlas",
      waits: null,
      plugin: "Relays",
      online: false,
    },
  ],
};

// Software WebGL, so the globe draws in a headless browser as on a PC without a graphics card.
test.use({
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});

async function open(
  page: Page,
  answers: NonNullable<Parameters<typeof mockHost>[1]> = {},
) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    settings_list: {
      result: {
        central_file: "C:\\Sample\\settings.json",
        central_exists: false,
        settings: [],
      },
    },
    installed_plugins: standing(),
    plugin_diary: { result: diary },
    report_catalogue: catalogue,
    run_report: {
      result: { report, command_line: "", waiting: null, atlas: null },
    },
    ...answers,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample today",
  );
}

async function settings(page: Page) {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await openTab(page, "Plugins");
  return page.getByRole("region", { name: "Relays", exact: true });
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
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
  test.describe(`what a plugin joins, ${name}`, () => {
    test.use({ viewport });

    test("its settings are drawn by the Companion and kept as they change, and the keyboard keeps its place", async ({
      page,
    }) => {
      await open(page, {
        set_plugin_setting: standing({ limit: 35 }),
        pick_plugin_folder: standing({ limit: 35 }),
      });
      const own = await settings(page);
      await expect(own).toContainText("From 1 to 100 %");
      await expect(own).toContainText("never put a password here");
      await expect(own).toContainText("C:\\Sample\\Recordings");
      await audit(page);
      const limit = own.getByLabel("Say so when a relay is weaker than");
      await limit.fill("35");
      await page.keyboard.press("Tab");
      await expect(own.getByRole("status")).toContainText(
        "Kept: Say so when a relay is weaker than.",
      );
      await expect(limit).toHaveValue("35");
      // Leaving the field went to the next control, which was not switched off under the keyboard.
      expect(
        await page.evaluate(() => document.activeElement?.textContent?.trim()),
      ).not.toBe("");
      await own
        .getByRole("group", { name: "Order" })
        .getByRole("button", { name: "By strength" })
        .press("Enter");
      await expect(
        own
          .getByRole("group", { name: "Order" })
          .getByRole("button", { name: "By strength" }),
      ).toBeFocused();
      await own
        .getByRole("heading", { name: "Its settings" })
        .scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `artifacts/plugin-settings-${name}.png`,
        fullPage: true,
      });
    });

    test("it works by itself only once you say how often, under what it would read", async ({
      page,
    }) => {
      await open(page, {
        installed_plugins: standing({ changed: true }),
        let_plugin_by_itself: standing({
          every: 6,
          failed: "the save can't be read",
        }),
        run_plugin_now: standing({ every: 6 }),
      });
      const own = await settings(page);
      const often = own.getByRole("group", { name: "By itself" });
      await expect(own).toContainText("How are the bands?");
      await expect(own).toContainText("it has changed since");
      await expect(
        often.getByRole("button", { name: "Never" }),
      ).toHaveAttribute("aria-pressed", "true");
      await often.getByRole("button", { name: "Every 6 hours" }).click();
      await expect(own.getByRole("status")).toContainText(
        "Relays works by itself now: Every 6 hours.",
      );
      await expect(own).toContainText("it didn't: the save can't be read");
      await audit(page);
      await own.getByRole("button", { name: "Do it now" }).press("Enter");
      await expect(own.getByRole("status")).toContainText(
        "Relays has read it all now.",
      );
      await expect(
        own.getByRole("button", { name: "Do it now" }),
      ).toBeFocused();
    });

    test("one place says what each is allowed and what happened", async ({
      page,
    }) => {
      await open(page, { installed_plugins: standing({ every: 24 }) });
      await settings(page);
      const glance = page.locator("#settings-plugins-glance");
      await expect(glance.getByRole("row", { name: /^Relays/ })).toContainText(
        "Once a day",
      );
      await expect(glance).toContainText("To go online to api.example.org.");
      await expect(glance).toContainText("Relays worked by itself. (7 times");
      await expect(glance).toContainText("the save can't be read");
      await expect(glance.locator(".diary li")).toHaveCount(10);
      await glance.getByRole("button", { name: /12/ }).click();
      await expect(glance.locator(".diary li")).toHaveCount(12);
      await audit(page);
      await glance.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `artifacts/plugin-glance-${name}.png` });
    });

    test("its notes stand on Home, whose they are and when, for the game shown", async ({
      page,
    }) => {
      await open(page);
      const main = page.locator("main");
      await expect(main).toContainText("North ridge is at 12 %.");
      await expect(main).toContainText("From the plugin Relays, read");
      await expect(main).not.toContainText("Not for this game");
      await audit(page);
      await page
        .getByRole("button", { name: "See the plugin Relays" })
        .scrollIntoViewIfNeeded();
      await page.screenshot({ path: `artifacts/plugin-home-${name}.png` });
      await page
        .getByRole("button", {
          name: "Open the report behind “A relay is weak”",
        })
        .click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        LAYER,
      );
    });

    test("its places and lines join the atlas with a press, and go with another", async ({
      page,
    }) => {
      await open(page, {
        [`run_report:${ID}/relays`]: {
          result: {
            report: {
              format: 1,
              title: "Relays",
              lines: [],
              blocks: [],
              sections: [],
            },
            command_line: "",
            waiting: null,
            atlas: {
              places: [
                {
                  title: "North ridge",
                  kind: "Relay",
                  detail: "12 %",
                  role: "risk",
                  at: 60,
                },
                {
                  title: "Nowhere",
                  kind: null,
                  detail: null,
                  role: "neutral",
                  at: 99999,
                },
              ],
              lines: [
                {
                  title: "The night path",
                  kind: "Path",
                  role: "observed",
                  through: [60, [10, 20]],
                },
              ],
            },
          },
        },
      });
      await page.getByRole("button", { name: "Atlas", exact: true }).click();
      await expect(page.getByText("Drawing the planet…")).toHaveCount(0);
      const layer = page.getByRole("button", { name: new RegExp(LAYER) });
      await expect(layer).toHaveAttribute("aria-pressed", "false");
      const places = page.locator(".place-list").first();
      await expect(places).toBeAttached();
      await expect(page.getByText("North ridge")).toHaveCount(0);
      await layer.click();
      await expect(layer).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByText("North ridge").first()).toBeAttached();
      await expect(page.locator(".globe, .atlas").first()).toBeVisible();
      await expect(page.locator("main")).toContainText(
        "Lines from Relays Path",
      );
      await expect(page.locator("main")).toContainText(
        "names a tile this planet hasn't",
      );
      await audit(page);
      await page.screenshot({
        path: `artifacts/plugin-atlas-${name}.png`,
        fullPage: true,
      });
      await layer.click();
      await expect(layer).toHaveAttribute("aria-pressed", "false");
      await expect(page.getByText("North ridge")).toHaveCount(0);
      await expect(page.getByRole("alert")).toHaveCount(0);
    });
  });
}
