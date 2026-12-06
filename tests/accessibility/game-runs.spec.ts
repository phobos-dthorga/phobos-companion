import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { FrameLocator, Page } from "@playwright/test";
import type { mockHost } from "./host";
import { samplePlan } from "./pluginJobs";
import { FRAMES, openWithPluginPage } from "./pluginPages";

/**
 * The page of D'thorga Game Runs (0.150.0): the plugin's real page, behind the Companion's real door, with what its own program would
 * answer. The program itself is tried in `own-plugins/tests`.
 */
const ID = "org.phobosdthorga.game-runs";
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

const screen = (key: string, title: string, state: string, more = {}) => ({
  key,
  title,
  state,
  difference: null,
  why: "",
  flag: null,
  acceptedAt: null,
  docs: "",
  hasPicture: true,
  hasAccepted: false,
  ...more,
});

const look = {
  result: {
    report: null,
    data: {
      repositories: [
        {
          name: "first-mods",
          wrong: "",
          runs: [
            {
              kind: "startup",
              mods: "ours",
              state: "fresh",
              why: "nothing of ours was installed since",
              what: "",
              finished: "2026-12-06T09:30:00+00:00",
              findings: [
                {
                  level: "ERROR",
                  headline:
                    "Mod PhobosDthorga.RadioFramework has multiple ThoughtDefs named PhobosRadio_HeardTheDead",
                  count: 1,
                  line: 12,
                  id: "a",
                  mods: ["PhobosRadioFramework"],
                  marks: [],
                  why: "ours",
                },
              ],
              otherErrors: 4,
              loaded: 21,
            },
          ],
          kinds: [
            {
              kind: "screens",
              finished: "2026-12-06T10:00:00+00:00",
              save: "DthorgaRun",
              loaded: true,
              tolerance: 0.005,
              screens: [
                screen("radio-mail", "Mail and data", "changed, code did not", {
                  difference: 0.12,
                  hasAccepted: true,
                }),
                screen("qsl-album", "The QSL album", "new"),
                screen("fleet", "The fleet board", "passed over", {
                  hasPicture: false,
                  why: "no main button is named PhobosFleetBoard",
                }),
                screen("identity", "A colonist's identity tab", "same", {
                  hasAccepted: true,
                }),
              ],
            },
          ],
        },
      ],
    },
  },
};

const answers: Parameters<typeof mockHost>[1] = {
  installed_plugins: {
    result: {
      keys: true,
      problem: null,
      plugins: [
        {
          id: ID,
          name: "D'thorga Game Runs",
          card: {
            id: ID,
            name: "D'thorga Game Runs",
            author: "House D'thorga",
            version: "1.0.0",
            summary: "What the game found, and each screen's picture.",
            signed_by: "House D'thorga",
            vouched_by: null,
            own_risk: false,
            themes: [],
            charts: [],
            languages: [],
            games: [],
            guide: 1,
            pages: ["Game runs"],
            jobs: [
              "Accept and flag screens",
              "Put accepted pictures in the docs",
            ],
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
          pages: [{ name: "runs", title: "Game runs", game: null }],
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
      title: "Game runs",
    },
  },
  close_plugin_page: { result: null },
  "ask_for_plugin_page:look": look,
  "ask_for_plugin_page:picture": {
    result: { report: null, data: { shown: PIXEL } },
  },
  plan_for_plugin_page: {
    result: samplePlan({ plugin: ID, title: "Accept and flag screens" }),
  },
  answer_plugin_plan: { result: [] },
};

type Planned = { job: string; input: Record<string, unknown> };

async function open(page: Page): Promise<FrameLocator> {
  await openWithPluginPage(page, "own-plugins/game-runs/pages", answers);
  await page.evaluate(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: { invoke: (c: string, a: unknown) => unknown };
      plans: unknown[];
    };
    scope.plans = [];
    const { invoke } = scope.__TAURI_INTERNALS__;
    scope.__TAURI_INTERNALS__.invoke = (command, args) => {
      if (command === "plan_for_plugin_page")
        scope.plans.push((args as { asked: unknown }).asked);
      return invoke(command, args);
    };
  });
  await page.getByRole("button", { name: "Game runs", exact: true }).click();
  return page.frameLocator("iframe");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual(
    [],
  );
}

async function planned(page: Page, frame: FrameLocator): Promise<Planned> {
  await page.getByRole("button", { name: "No, do nothing" }).click();
  await expect(frame.getByRole("status")).toContainText("Nothing was changed");
  return page.evaluate(
    () => (window as unknown as { plans: Planned[] }).plans.at(-1) as Planned,
  );
}

test.describe("The game runs plugin's page", () => {
  test("shows runs and changed screens, compares, and has each answer planned", async ({
    page,
  }) => {
    const frame = await open(page);
    await expect(frame.getByRole("status")).toContainText(
      "the game found 1 problem(s) of ours",
    );
    await expect(frame.locator("#runs")).toContainText(
      "PhobosRadio_HeardTheDead",
    );
    await expect(frame.locator("#screens")).toContainText(
      "Changed, but its code did not",
    );
    await expect(frame.locator("#screens")).toContainText(
      "no main button is named PhobosFleetBoard",
    );
    await expect(frame.locator("#screens")).not.toContainText(
      "A colonist's identity tab",
    );
    await audit(page);
    await page.screenshot({ path: "artifacts/game-runs.png", fullPage: true });

    await frame.getByRole("button", { name: "Look at Mail and data" }).click();
    await expect(
      frame.getByRole("heading", { name: "Mail and data" }),
    ).toBeVisible();
    await frame.getByRole("button", { name: "Show the accepted one" }).click();
    await expect(
      frame.getByRole("button", { name: "Show the last run" }),
    ).toBeVisible();
    await audit(page);
    await frame
      .getByLabel("What is wrong with it (for a flag)")
      .fill("the title is cut off");
    await frame.getByRole("button", { name: "Flag it" }).click();
    expect(await planned(page, frame)).toMatchObject({
      job: "review",
      input: {
        repository: "first-mods",
        kind: "screens",
        flags: [{ key: "radio-mail", words: "the title is cut off" }],
      },
    });

    await frame.getByRole("checkbox", { name: "The QSL album" }).check();
    await frame.getByRole("button", { name: "Accept the chosen" }).click();
    expect(await planned(page, frame)).toMatchObject({
      job: "review",
      input: {
        repository: "first-mods",
        kind: "screens",
        accept: ["qsl-album"],
      },
    });
  });
});
