import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";

/** What a plugin adds as data (0.141.0): charts worked out from a report, languages, and where a game keeps its files. Invented. */
const ID = "org.example.data";

const card = {
  id: ID,
  name: "All data",
  author: "A tester",
  version: "1.0.0",
  summary: "Charts, a language and a game.",
  signed_by: null,
  vouched_by: null,
  own_risk: false,
  themes: [],
  charts: ["Which mods grow fastest?"],
  languages: [{ name: "Deutsch", locale: "de", messages: 3 }],
  games: ["Second Sample"],
  guide: 0,
  pages: [],
  jobs: [],
  questions: [],
  home: false,
  atlas: false,
  settings: 0,
  itself: false,
  asks: [],
};

const language = {
  plugin: ID,
  plugin_name: "All data",
  file: "words/de.json",
  signed: false,
  locale: "de",
  name: "Deutsch",
  messages: {
    "page-settings": "Einstellungen",
    "settings-tab-games": "Spiele",
    // A blank English hasn't, so English shows; and a warning, which keeps its English while nobody signed it.
    "settings-tab-folders": "Ordner von { $anyone }",
    "language-title": "Sprache",
  },
};

async function open(page: Page, answers: Parameters<typeof mockHost>[1]) {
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
    ...answers,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample",
  );
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("What a plugin adds as data", () => {
  test("its card says each part, with nothing to allow and no warning to read", async ({
    page,
  }) => {
    await open(page, {
      look_at_plugin: {
        result: {
          token: "a".repeat(64),
          file: "data.dthorgaplugin",
          card,
          standing: "new",
          installed: null,
          refusal: null,
        },
      },
    });
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await openTab(page, "Plugins");
    const panel = page.locator("#settings-added-plugins");
    await panel.getByRole("button", { name: "Look at a plugin file" }).click();
    await expect(panel).toContainText("“Which mods grow fastest?”");
    await expect(panel).toContainText("The language Deutsch (de), 3 messages");
    await expect(panel).toContainText("Where Second Sample keeps its files");
    await expect(panel).toContainText("nothing of it runs");
    await expect(
      panel.getByRole("button", { name: "Install All data" }),
    ).toBeVisible();
    await audit(page);
  });

  test("a chart is a question on Reports, worked out from a report there is", async ({
    page,
  }) => {
    await open(page, {
      report_catalogue: {
        result: [
          {
            command: `${ID}/=growth`,
            report: null,
            question: "Which mods grow fastest?",
            surface: null,
            waits: null,
            plugin: "All data",
            online: false,
            works_out: true,
          },
        ],
      },
      run_report: {
        pauseMs: 300,
        result: {
          command_line: "",
          waiting: null,
          atlas: null,
          report: {
            format: 1,
            title: "Which mods grow fastest?",
            lines: [],
            blocks: [
              {
                type: "chart",
                kind: "area",
                title: "Growth",
                description: "Each month's size, the oldest first.",
                unit: "MB",
                value_label: "",
                stacked: true,
                categories: ["May", "June", "July"],
                series: [
                  { label: "Ours", role: "accent", values: [1, 2, 4] },
                  { label: "Theirs", role: "observed", values: [3, null, 5] },
                ],
                lines: [],
              },
            ],
            sections: [],
          },
        },
      },
    });
    await page.getByRole("button", { name: "Reports", exact: true }).click();
    await page
      .getByRole("button", { name: /Which mods grow fastest\?/ })
      .click();
    await expect(page.getByRole("main")).toContainText(
      "the way the plugin All data says",
    );
    await expect(page.getByRole("button", { name: "Stop" })).toHaveCount(0);
    await expect(page.getByRole("img", { name: /Growth/ })).toBeVisible();
    await page.getByRole("button", { name: /numbers/i }).click();
    await expect(page.getByRole("cell", { name: "5 MB" })).toBeVisible();
    await audit(page);
  });

  test("a language is chosen on Look and keys, and the window opens in it", async ({
    page,
  }) => {
    const choice = { plugin: ID, file: "words/de.json" };
    await open(page, {
      languages: { result: { languages: [language], chosen: choice } },
      words: { result: language },
    });
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    const panel = page.locator("#settings-language");
    await expect(panel).toContainText("It has 2 of the");
    await expect(panel).toContainText("1 more can't be used");
    await expect(panel).toContainText("stays in English");
    await audit(page);
    // What the stand-in says is chosen; the window itself never was told yet, so it opened in English.
    expect(await page.evaluate(() => document.documentElement.lang)).not.toBe(
      "de",
    );
    await page.evaluate(() =>
      localStorage.setItem("companion.language", "chosen"),
    );
    await page.reload();
    await page
      .getByRole("button", { name: "Einstellungen", exact: true })
      .click();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe("de");
    await expect(page.getByRole("tab", { name: "Spiele" })).toBeVisible();
    await expect(
      page.getByRole("tab", { name: "Folders and files" }),
    ).toBeVisible();
    await expect(panel.getByRole("heading")).toHaveText("Language");
    await audit(page);
    await panel.getByRole("button", { name: "Use English" }).click();
    await expect(
      page.getByRole("button", { name: "Settings", exact: true }),
    ).toBeVisible();
  });

  test("a host that can't say its words, or never does, leaves the window in English", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("companion.language", "chosen"),
    );
    await open(page, {
      words: { progress: [{}], pauseMs: 20_000, result: language },
    });
    await expect(
      page.getByRole("button", { name: "Settings", exact: true }),
    ).toBeVisible();
  });

  test("a log with no reader of its own says what it was read by", async ({
    page,
  }) => {
    await open(page, {
      read_log: {
        result: {
          available: true,
          plain: true,
          place: "~\\Sample\\console.txt",
          command_line: "",
          data: {
            log: {
              name: "console.txt",
              layout: "plain",
              lines: 3,
              messages: 2,
              header: {},
            },
            notices: [],
            limits: [],
            levels: { ERROR: { messages: 1, signatures: 1 } },
            groups: [],
          },
        },
      },
    });
    await page.getByRole("button", { name: "Logs", exact: true }).click();
    await expect(page.getByRole("main")).toContainText(
      "read by the signs most logs share",
    );
    await expect(page.getByRole("main")).toContainText("console.txt");
    await expect(page.getByRole("main")).not.toContainText("The same, typed");
    await audit(page);
  });
});

test("the words the tests translate are still the window's own", () => {
  const english = JSON.parse(readFileSync("locales/en-AU.json", "utf-8")) as {
    messages: Record<string, string>;
  };
  for (const key of Object.keys(language.messages))
    expect(english.messages[key], key).toBeTruthy();
});
