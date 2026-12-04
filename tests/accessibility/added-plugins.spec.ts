import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";

/** Plugins a person adds from a file (0.134.0): looking, installing, allowing, going back and removing. Invented data. */
const ID = "org.example.weather";

function card(allowed: boolean) {
  return {
    id: ID,
    name: "Weather",
    author: "A tester",
    version: "1.1.0",
    summary: "The weather where your games are set.",
    signed_by: "House D'thorga" as string | null,
    vouched_by: null as string | null,
    own_risk: false,
    themes: ["Storm"],
    charts: [],
    languages: [],
    games: [],
    guide: 1,
    pages: [],
    jobs: [],
    // Two questions worded the same must never freeze the page.
    home: false,
    atlas: false,
    settings: 0,
    itself: false,
    questions: [
      { question: "Is it raining?", online: true },
      { question: "Is it raining?", online: false },
    ],
    asks: [
      { kind: "tools", name: null, why: null, allowed },
      { kind: "folder", name: null, why: null, allowed },
      {
        kind: "online",
        name: "api.example.org",
        why: "to read the forecast",
        allowed,
      },
    ],
  };
}

const looked = {
  token: "a".repeat(64),
  file: "weather.dthorgaplugin",
  card: card(false),
  standing: "new",
  installed: null,
  refusal: null as string | null,
};

function installed(on: boolean) {
  return {
    result: {
      keys: true,
      problem: null,
      plugins: [
        {
          id: ID,
          name: "Weather",
          card: card(on),
          version: "1.1.0",
          previous: "1.0.0",
          on,
          waits: !on,
          problem: null,
          kept: 2,
          guide: on
            ? [
                {
                  name: "task-weather",
                  text: "---\ntitle: Ask about the weather\nkind: task\n---\nLook out of the **window** first.\n",
                },
              ]
            : [],
          pages: [],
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
  };
}

const none = { result: { keys: true, plugins: [], problem: null } };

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
    "First Sample today",
  );
}

async function settings(page: Page) {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await openTab(page, "Plugins");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("Plugins you add", () => {
  test("from a file to a plugin that is on, one press at a time", async ({
    page,
  }) => {
    await open(page, {
      installed_plugins: none,
      look_at_plugin: { result: looked },
      install_plugin: installed(false),
      allow_plugin: installed(true),
    });
    await settings(page);
    const panel = page.locator("#settings-added-plugins");
    await panel.getByRole("button", { name: "Look at a plugin file" }).click();
    await expect(panel).toContainText("signed with House D'thorga's key");
    await expect(panel).toContainText("To go online to api.example.org.");
    await expect(panel).toContainText("Why: to read the forecast");
    await audit(page);
    await panel.getByRole("button", { name: "Install Weather" }).click();
    await expect(panel.getByRole("status")).toContainText(
      "It does nothing until you switch it on",
    );
    const own = page.getByRole("region", { name: "Weather", exact: true });
    await expect(own).toContainText("so it does nothing");
    await audit(page);
    await own.getByRole("button", { name: "Allow all of this" }).click();
    await expect(own.getByRole("status")).toContainText("Weather is on now.");
    await expect(own).toContainText("On now.");
    // Its Guide entry joins the Companion's own, named with its plugin.
    await page.getByRole("button", { name: "Guide", exact: true }).click();
    await page.getByRole("button", { name: "Ask about the weather" }).click();
    await expect(page.getByRole("article")).toContainText(
      "From the plugin Weather",
    );
    await audit(page);
  });

  test("one that can't be installed says why, with no Install", async ({
    page,
  }) => {
    await open(page, {
      installed_plugins: {
        result: { keys: false, plugins: [], problem: null },
      },
      look_at_plugin: {
        result: {
          ...looked,
          card: { ...card(false), signed_by: null },
          refusal: "it needs Companion 0.199.0 or newer",
        },
      },
    });
    await settings(page);
    const panel = page.locator("#settings-added-plugins");
    await expect(panel.getByRole("note")).toContainText(
      "every plugin counts as unsigned",
    );
    await panel.getByRole("button", { name: "Look at a plugin file" }).click();
    await expect(panel).toContainText(
      "It can't be installed: it needs Companion 0.199.0 or newer.",
    );
    await expect(
      panel.getByRole("button", { name: "Install Weather" }),
    ).toHaveCount(0);
    await audit(page);
  });

  test("one nobody signed runs only after the whole warning, a tick and a press", async ({
    page,
  }) => {
    const unsigned = installed(false);
    unsigned.result.plugins[0].card.signed_by = null;
    unsigned.result.plugins[0].card.own_risk = true;
    await open(page, {
      installed_plugins: unsigned,
      allow_plugin: installed(true),
    });
    await settings(page);
    const own = page.getByRole("region", { name: "Weather", exact: true });
    await expect(own.getByRole("note")).toContainText(
      "Nobody the Companion trusts signed this",
    );
    const read = own.getByRole("button", { name: "Read the warning" });
    await read.click();
    const warning = page.getByRole("dialog", {
      name: "Before you allow Weather",
    });
    await expect(warning).toContainText("passwords your browser keeps");
    await expect(warning).toContainText("at your own risk");
    const allow = warning.getByRole("button", {
      name: "Allow it at my own risk",
    });
    await expect(allow).toBeDisabled();
    await audit(page);
    await warning.getByRole("button", { name: "Don't allow it" }).click();
    await expect(warning).toHaveCount(0);
    await expect(read).toBeFocused();
    await read.click();
    await expect(allow).toBeDisabled();
    await warning.getByRole("checkbox").check();
    await allow.click();
    await expect(own.getByRole("status")).toContainText("Weather is on now.");
  });

  test("the public list is shown on a press, and one on it is looked at first", async ({
    page,
  }) => {
    const offer = {
      id: ID,
      name: "Weather",
      author: "A tester",
      summary: "The weather where your games are set.",
      version: "1.1.0",
      standing: "new",
      installed: null as string | null,
      unfit: null as string | null,
    };
    await open(page, {
      plugin_list: {
        result: {
          switched_on: true,
          offers: {
            read: 1764700000,
            plugins: [
              offer,
              {
                ...offer,
                id: "org.example.tides",
                name: "Tides",
                unfit:
                  "it needs Companion 0.199.0 or newer, and this is 0.136.0",
              },
              {
                ...offer,
                id: "org.example.wind",
                name: "Wind",
                standing: "same",
                installed: "1.1.0",
              },
            ],
          },
          status: none.result,
        },
      },
      look_at_listed_plugin: { result: looked },
    });
    await settings(page);
    const list = page.locator("#settings-plugin-list");
    await list.getByRole("button", { name: "Read the list again" }).click();
    await expect(list.getByRole("status")).toContainText("3 plugins");
    await expect(list).toContainText("It can't be used here: it needs");
    await expect(list.getByRole("button", { name: /Look at/ })).toHaveCount(1);
    await audit(page);
    await list.getByRole("button", { name: "Look at Weather" }).click();
    await expect(
      page.locator("#settings-added-plugins").getByRole("heading", {
        name: "Weather",
      }),
    ).toBeFocused();
    await audit(page);
  });

  test("switched off, the list leads to its switch", async ({ page }) => {
    await open(page, {
      plugin_list: {
        result: {
          switched_on: false,
          offers: { read: null, plugins: [] },
          status: none.result,
        },
      },
    });
    await settings(page);
    const list = page.locator("#settings-plugin-list");
    await expect(list.getByRole("note")).toContainText("switched off");
    await list.getByRole("button", { name: "Go to Going online" }).click();
    await expect(page.locator("#settings-online")).toBeVisible();
  });

  test("Home says when one was withdrawn, or a newer one waits", async ({
    page,
  }) => {
    const answer = installed(true);
    const [plugin] = answer.result.plugins;
    const gone = {
      ...plugin,
      id: "org.example.tides",
      name: "Tides",
      card: null,
      on: false,
      withdrawn: true,
      problem:
        "it was withdrawn on the public list of plugins: it sent files away",
    };
    await open(page, {
      installed_plugins: {
        result: {
          ...answer.result,
          plugins: [
            {
              ...plugin,
              newer: { version: "1.2.0", why: "waits" },
              updated: { from: "1.0.0", to: "1.1.0", time: 1764700000 },
            },
            gone,
          ],
        },
      },
    });
    const withdrawn = page.getByRole("listitem", {
      name: "A plugin you have was withdrawn",
    });
    await expect(withdrawn).toContainText("it sent files away");
    await expect(
      page.getByRole("listitem", {
        name: "A newer version of a plugin waits for you",
      }),
    ).toContainText("Weather 1.2.0");
    await audit(page);
    await withdrawn.getByRole("button", { name: "See your plugins" }).click();
    const own = page.getByRole("region", { name: "Weather", exact: true });
    await expect(own).toContainText("brought up to date by itself");
    await expect(
      own.getByRole("button", { name: "Look at Weather 1.2.0" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Tides", exact: true }),
    ).toContainText("Removing it is the safe choice.");
    await audit(page);
  });

  test("removing asks about what it kept, and going back names the version", async ({
    page,
  }) => {
    await open(page, {
      installed_plugins: installed(true),
      go_back_plugin: installed(true),
      remove_plugin: none,
    });
    await settings(page);
    const own = page.getByRole("region", { name: "Weather", exact: true });
    await own
      .getByRole("button", { name: "Use Weather 1.0.0 instead" })
      .click();
    const panel = page.locator("#settings-added-plugins");
    await expect(own.getByRole("status")).toContainText(
      "Weather 1.0.0 is the one in use now",
    );
    await own.getByRole("button", { name: "Remove Weather" }).click();
    await expect(own).toContainText("keeps 2 files in its own folder");
    await audit(page);
    await own
      .getByRole("button", { name: "Remove it, keep what it kept" })
      .click();
    await expect(own).toHaveCount(0);
    await expect(panel.getByRole("status")).toContainText("Weather is gone.");
  });

  test("its questions stand on Reports, named with the plugin, and have no command to copy", async ({
    page,
  }) => {
    await open(page, {
      installed_plugins: installed(true),
      report_catalogue: {
        result: [
          {
            command: `${ID}/rain`,
            report: null,
            question: "Is it raining?",
            surface: null,
            waits: null,
            plugin: "Weather",
            online: true,
          },
        ],
      },
      run_report: {
        result: {
          report: {
            format: 1,
            title: "Rain",
            lines: ["Not today."],
            blocks: [],
            sections: [],
          },
          command_line: "",
          waiting: null,
        },
      },
    });
    await page.getByRole("button", { name: "Reports", exact: true }).click();
    const question = page.getByRole("button", { name: /Is it raining/ });
    await expect(question).toContainText(
      "From the plugin Weather. Goes online.",
    );
    await audit(page);
    await question.click();
    await expect(page.locator("main")).toContainText("Not today.");
    await expect(
      page.getByRole("button", { name: "Copy as command" }),
    ).toHaveCount(0);
    await audit(page);
  });
});
