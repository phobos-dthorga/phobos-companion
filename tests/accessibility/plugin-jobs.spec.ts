import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, openTab, SAMPLE_PNG, sampleHome } from "./host";
import {
  sampleAsking,
  sampleJob,
  samplePlan,
  sampleRequests,
  sampleUnoffered,
} from "./pluginJobs";

/** A plugin's job (0.139.0, `docs/plugin-abilities.md`): its plan, the person's yes or no, and what it did. Invented data. */
const TITLE = "Draw the rain";
const withJob = {
  result: {
    keys: true,
    problem: null,
    plugins: [
      {
        id: "org.example.weather",
        name: "Weather",
        card: {
          id: "org.example.weather",
          name: "Weather",
          author: "A tester",
          version: "1.1.0",
          summary: "The weather where your games are set.",
          signed_by: "House D'thorga",
          vouched_by: null,
          own_risk: false,
          themes: [],
          charts: [],
          languages: [],
          games: [],
          guide: 0,
          pages: [],
          jobs: [TITLE],
          home: false,
          atlas: false,
          settings: 0,
          itself: false,
          questions: [],
          asks: [
            { kind: "tools", name: null, why: null, allowed: true },
            { kind: "jobs", name: null, why: null, allowed: true },
            {
              kind: "changes",
              name: null,
              why: "It puts pictures in your mods.",
              allowed: true,
            },
            {
              kind: "money",
              name: null,
              why: "The pictures are paid for.",
              allowed: true,
            },
          ],
        },
        version: "1.1.0",
        previous: null,
        on: true,
        waits: false,
        problem: null,
        kept: 0,
        guide: [],
        pages: [],
        jobs: [{ command: "draw", name: "rain", title: TITLE }],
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
    installed_plugins: withJob,
    plan_plugin_job: { result: samplePlan({ title: TITLE }) },
    answer_plugin_plan: { result: [] },
    ...answers,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample today",
  );
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await openTab(page, "Plugins");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

const weather = (page: Page) =>
  page.getByRole("region", { name: "Weather", exact: true });
const plan = (page: Page) =>
  weather(page).getByRole("button", {
    name: `Plan \u201c${TITLE}\u201d\u2026`,
  });
const dialog = (page: Page) => page.getByRole("dialog", { name: TITLE });
const did = (page: Page) =>
  page.getByRole("region", { name: "What plugins did" });

test.describe("A plugin's job", () => {
  test("shows its whole plan, and a press meant for the page under it is never a yes", async ({
    page,
  }) => {
    await open(page, {});
    await expect(weather(page)).toContainText("It puts pictures in your mods.");
    await expect(did(page)).toContainText("None yet.");
    await audit(page);
    await plan(page).click();
    const yes = dialog(page).getByRole("button", { name: "Yes, do this once" });
    await expect(yes).toBeDisabled();
    for (const words of [
      "Draw four pictures of rain.",
      "at most 1.50 USD",
      "30 minutes at most",
      "The internet: yes.",
      "docs/rain.md replaces the one there",
      "art/rain.png new",
      "Which rain? (first-mods)",
    ])
      await expect(dialog(page)).toContainText(words);
    await expect(yes).toBeEnabled();
    await audit(page);
    await page.screenshot({ path: "artifacts/plugin-plan.png" });
    // Closing it is no, and the keyboard goes back to where it was.
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(weather(page).getByRole("status")).toContainText(
      "You said no, so nothing was done.",
    );
    await expect(plan(page)).toBeFocused();
  });

  test("goes on whatever page is open, and can be stopped", async ({
    page,
  }) => {
    const working = sampleJob({ how: "running", ended: null, undo: false });
    await open(page, {
      answer_plugin_plan: { result: [working] },
      follow_plugin_job: {
        progress: [
          { label: "Drawing rain 1", step: 1, of: 4 },
          { label: "Drawing rain 2", step: 2, of: 4 },
        ],
        pauseMs: 4000,
        result: [sampleJob({ how: "stopped", files: [], undo: false })],
      },
      stop_plugin_job: { result: null },
    });
    await plan(page).click();
    await dialog(page)
      .getByRole("button", { name: "Yes, do this once" })
      .click();
    await expect(weather(page).getByRole("status")).toContainText(
      "It has begun.",
    );
    await expect(
      weather(page).getByRole("heading", { name: "Its jobs" }),
    ).toBeFocused();
    await expect(did(page)).toContainText("Drawing rain 1");
    await expect(plan(page)).toBeDisabled();
    await audit(page);
    await page.getByRole("button", { name: "Reports", exact: true }).click();
    await expect(page.locator("body")).toContainText("Drawing rain");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await openTab(page, "Plugins");
    await did(page).getByRole("button", { name: /^Stop/ }).click();
    await expect(did(page)).toContainText("You stopped it, or its plugin", {
      timeout: 12_000,
    });
    await expect(plan(page)).toBeEnabled();
  });

  test("that can't begin any more says why, and has no yes left to press", async ({
    page,
  }) => {
    await open(page, {
      answer_plugin_plan: {
        failure: {
          code: "plugin",
          detail: "docs/rain.md changed since the plan was made",
        },
      },
    });
    await plan(page).click();
    const yes = dialog(page).getByRole("button", { name: "Yes, do this once" });
    await yes.click();
    await expect(dialog(page)).toContainText(
      "It was not begun: docs/rain.md changed since the plan was made",
    );
    await expect(yes).toHaveCount(0);
    await audit(page);
  });

  test("with no plan says why", async ({ page }) => {
    await open(page, {
      plan_plugin_job: {
        failure: { code: "plugin", detail: "there is nothing to draw" },
      },
    });
    await plan(page).click();
    await expect(weather(page).getByRole("status")).toContainText(
      "There is no plan: there is nothing to draw",
    );
  });

  test("is remembered with what it put, left and cost, and can be put back", async ({
    page,
  }) => {
    const job = sampleJob();
    await open(page, {
      plugin_jobs: {
        result: [
          job,
          sampleJob({ id: "d".repeat(32), how: "cut-short", undo: false }),
        ],
      },
      put_back_plugin_job: {
        result: [
          sampleJob({
            how: "put-back",
            undo: false,
            files: [{ ...job.files[0], put: null }],
          }),
        ],
      },
    });
    for (const words of [
      "Four pictures of rain.",
      "1 file was put in place.",
      "docs/rain.md: it changed since the plan.",
      "It made 1 file that was not in its plan",
      "It says it cost 0.80 USD, of 1.50 at most.",
      "Cut short",
    ])
      await expect(did(page)).toContainText(words);
    await expect(
      did(page).getByRole("button", { name: "Choose on Picks (1)" }).first(),
    ).toBeVisible();
    await audit(page);
    await did(page)
      .getByRole("button", { name: /^Put back what/ })
      .click();
    await did(page).getByRole("button", { name: "Yes, put them back" }).click();
    await expect(did(page).getByRole("status")).toContainText(
      "It is all as it was before the job.",
    );
    await expect(did(page)).toContainText("Done, and put back since");
    await audit(page);
  });

  test("that asks AI services shows every word, every picture and the Companion's own price (0.142.0)", async ({
    page,
  }) => {
    await open(page, {
      plan_plugin_job: {
        result: samplePlan({
          title: TITLE,
          online: false,
          cost: null,
          requests: sampleRequests(),
          asking: sampleAsking(),
        }),
      },
      plugin_plan_picture: { result: SAMPLE_PNG },
    });
    await plan(page).click();
    for (const words of [
      "At most USD\u00a00.1263 in all.",
      "read on 4 Dec 2026",
      "about USD\u00a00.48 this month",
      "Money besides that: none, it says.",
      "The internet: only the Companion",
      "Answer with one name a line.",
      "Name four kinds of rain.",
      "Free: it runs on this computer",
      "Sample Picture, from OpenAI",
      "A picture, 1024 \u00d7 1024",
      "Medium quality",
      "Asked 2 times, for 2 answers",
      "At most USD\u00a00.06 each time, USD\u00a00.12 in all",
      "not yet compared with a real request",
      "2 pictures are sent with it",
      "the plugin\u2019s own folder: style.png",
      "A sound that can go round and round, 2.5 seconds long",
    ])
      await expect(dialog(page)).toContainText(words);
    await expect(
      dialog(page).getByRole("img", { name: "first-mods: art/roof.png" }),
    ).toBeVisible();
    await expect(
      dialog(page).getByRole("button", {
        name: "Yes, do this once, for up to USD\u00a00.1263",
      }),
    ).toBeEnabled();
    await audit(page);
    await page.screenshot({ path: "artifacts/plugin-plan-ai.png" });
  });

  test("says in the record what it could not offer (0.233.0)", async ({
    page,
  }) => {
    await open(page, {
      plugin_jobs: { result: [sampleJob({ unoffered: [sampleUnoffered()] })] },
    });
    await expect(did(page)).toContainText(
      "Not on the Picks page: Which cloud?: the place it would go",
    );
  });

  test("keeps what AI services answered, and says what each request came to (0.142.0)", async ({
    page,
  }) => {
    await open(page, {
      plugin_jobs: {
        result: [
          sampleJob({
            how: "failed",
            why: "the paint ran out",
            files: [],
            undo: false,
            cost: null,
            answers: "pictures",
            asked: [
              {
                id: "rain",
                service: "OpenAI",
                with: "Sample Picture",
                tries: 2,
                got: 1,
                most: 120_000,
                spent: 61_000,
                trouble: "OpenAI answered 400: no such size",
              },
            ],
          }),
        ],
      },
      show_plugin_answers: {
        failure: { code: "plugin", detail: "no file manager" },
      },
    });
    for (const words of [
      "nothing was put in your repositories.",
      "Why: the paint ran out",
      "1 picture had come by then, and it is kept.",
      "You were charged about USD\u00a00.061 for asking.",
      "rain: 1 of 2 answers from Sample Picture (OpenAI).",
      "It cost about USD\u00a00.061.",
      "What didn\u2019t come: OpenAI answered 400: no such size.",
    ])
      await expect(did(page)).toContainText(words);
    await audit(page);
    await did(page)
      .getByRole("button", { name: /^Open the folder with what came/ })
      .click();
    await expect(did(page).getByRole("status")).toContainText(
      "The folder could not be opened: no file manager",
    );
  });
});
