import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { SAMPLE_PNG, type mockHost } from "./host";
import { sampleJob, samplePlan, sampleUnoffered } from "./pluginJobs";
import { FRAMES, openWithPluginPage } from "./pluginPages";

/**
 * A plugin's own page in the window (0.135.0): the example plugin's real page, behind the Companion's real door, under the installed
 * program's policy. Whether the frame holds is `src-tauri/tests/frame_trial.rs`'s to try, in the real window engine.
 */
const ID = "org.example.sizes";
const EXAMPLE = "examples/plugin-repository-sizes/pages";

const installed = (game: string | null = null) => ({
  result: {
    keys: true,
    problem: null,
    plugins: [
      {
        id: ID,
        name: "Sizes",
        card: {
          id: ID,
          name: "Sizes",
          author: "A tester",
          version: "1.1.0",
          summary: "How much room things take.",
          signed_by: "House D'thorga",
          vouched_by: null,
          own_risk: false,
          themes: [],
          charts: [],
          languages: [],
          games: [],
          guide: 0,
          pages: ["Room used"],
          jobs: ["Write down what takes the room"],
          home: false,
          atlas: false,
          settings: 0,
          itself: false,
          questions: [],
          asks: [
            { kind: "tools", name: null, why: null, allowed: true },
            { kind: "pages", name: null, why: null, allowed: true },
          ],
        },
        version: "1.1.0",
        previous: null,
        on: true,
        waits: false,
        problem: null,
        kept: 0,
        guide: [],
        pages: [{ name: "overview", title: "Room used", game }],
        jobs: [
          {
            command: "sizes",
            name: "write",
            title: "Write down what takes the room",
          },
        ],
        withdrawn: false,
        newer: null,
        updated: null,
        settings: [],
        itself: null,
        home: [],
      },
    ],
  },
});

const MB = 1024 * 1024;
const answers: Parameters<typeof mockHost>[1] = {
  installed_plugins: installed(),
  open_plugin_page: {
    result: {
      name: "0123",
      address: `${FRAMES}/0123/index.html`,
      sandbox: "allow-scripts",
      plugin: ID,
      version: "1.1.0",
      title: "Room used",
    },
  },
  close_plugin_page: { result: null },
  ask_for_plugin_page: {
    progress: [{ label: "Measuring first-mods", step: 1, of: 2 }],
    pauseMs: 300,
    result: {
      report: null,
      data: {
        repositories: [
          { name: "first-mods", bytes: 900 * MB },
          { name: "<b>first-tools</b>", bytes: 30 * MB },
        ],
        name: "first-mods",
        parts: [{ name: "assets", bytes: 700 * MB }],
      },
    },
  },
};

const open = (page: Page, more: Parameters<typeof mockHost>[1] = {}) =>
  openWithPluginPage(page, EXAMPLE, { ...answers, ...more });

const listed = (page: Page) =>
  page.getByRole("button", { name: "Room used", exact: true });

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("A plugin's own page", () => {
  test("is in a picture of the window, laid in from the window's own picture at the frame's place (0.194.2)", async ({
    page,
  }) => {
    await open(page, {
      save_picture: { result: "C:/Pictures/Room used.png" },
      show_picture: { result: null },
    });
    await listed(page).click();
    await expect(
      page
        .frameLocator("iframe")
        .getByRole("button", { name: "Measure my repositories" }),
    ).toBeVisible();
    // The host's picture of the window stands in as one colour the page never uses; the picture sent to be saved is kept.
    await page.evaluate(() => {
      const scope = window as unknown as {
        __TAURI_INTERNALS__: {
          invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
        };
        saved: Uint8Array | null;
      };
      scope.saved = null;
      const invoke = scope.__TAURI_INTERNALS__.invoke;
      scope.__TAURI_INTERNALS__.invoke = async (command, args, options) => {
        if (command === "picture_of_view") {
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(window.innerWidth * devicePixelRatio);
          canvas.height = Math.round(window.innerHeight * devicePixelRatio);
          const context = canvas.getContext("2d")!;
          context.fillStyle = "#ff00ff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          const blob = await new Promise<Blob | null>((done) =>
            canvas.toBlob(done, "image/png"),
          );
          return blob!.arrayBuffer();
        }
        if (command === "save_picture" && args instanceof Uint8Array)
          scope.saved = args.slice();
        return invoke(command, args, options);
      };
    });
    await page.getByRole("button", { name: "Save a picture" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Saved to" }),
    ).toBeVisible();
    const colours = await page.evaluate(async () => {
      const scope = window as unknown as { saved: Uint8Array | null };
      const shell = document.querySelector(".shell")!.getBoundingClientRect();
      const frame = document.querySelector("iframe")!.getBoundingClientRect();
      const heading = document.querySelector("h1")!.getBoundingClientRect();
      const image = await createImageBitmap(
        new Blob([new Uint8Array(scope.saved!)], { type: "image/png" }),
      );
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const scale = image.width / document.querySelector(".shell")!.scrollWidth;
      const at = (x: number, y: number) =>
        Array.from(
          context
            .getImageData(
              Math.round((x - shell.left) * scale),
              Math.round((y - shell.top) * scale),
              1,
              1,
            )
            .data.slice(0, 3),
        );
      return {
        frame: at(frame.left + frame.width / 2, frame.top + frame.height / 2),
        heading: at(heading.left + 2, heading.top + heading.height / 2),
      };
    });
    expect(colours.frame).toEqual([255, 0, 255]);
    expect(colours.heading).not.toEqual([255, 0, 255]);
  });

  test("stands under Plugins, says whose it is, draws in the theme and is answered", async ({
    page,
  }) => {
    await open(page);
    await listed(page).click();
    const heading = page.getByRole("heading", { level: 1, name: "Room used" });
    await expect(heading).toBeVisible();
    await expect(page.locator("main")).toContainText("From the plugin Sizes");
    const frame = page.frameLocator(
      'iframe[title="Room used, a page of the plugin Sizes"]',
    );
    const measure = frame.getByRole("button", {
      name: "Measure my repositories",
    });
    await expect(measure).toBeVisible();
    // The page is given the theme's own colours.
    const text = (root: HTMLElement | SVGElement) =>
      root.style.getPropertyValue("--colour-text").trim();
    const theme = await page.locator("html").evaluate(text);
    expect(theme).not.toBe("");
    await expect.poll(() => frame.locator("html").evaluate(text)).toBe(theme);
    await audit(page);

    await measure.click();
    const said = frame.getByRole("status");
    await expect(said).toContainText("Measuring first-mods (1 of 2)");
    await expect(said).toContainText("Largest first");
    // A name is words, never markup.
    await expect(
      frame.getByRole("button", { name: "<b>first-tools</b>" }),
    ).toBeVisible();
    await frame.getByRole("button", { name: "first-mods" }).click();
    await expect(
      frame.getByRole("heading", { name: "Inside first-mods" }),
    ).toBeFocused();
    await audit(page);
    await page.screenshot({ path: "artifacts/plugin-page.png" });

    // Escape gives the keyboard back to the Companion.
    await page.keyboard.press("Escape");
    await expect(heading).toBeFocused();
  });

  test("has a job planned, and only hears what the person said in the Companion's own window", async ({
    page,
  }) => {
    const job = sampleJob({
      plugin: ID,
      title: "Write down what takes the room",
    });
    const working = { ...job, how: "running", ended: null, undo: false };
    await open(page, {
      plan_for_plugin_page: { result: samplePlan({ plugin: ID }) },
      answer_plugin_plan: { result: [working] },
      follow_plugin_job: {
        progress: [{ label: "Measuring first-mods", step: 1, of: 2 }],
        pauseMs: 2500,
        result: [job],
      },
    });
    await listed(page).click();
    const frame = page.frameLocator("iframe");
    await frame
      .getByRole("button", { name: "Measure my repositories" })
      .click();
    await frame.getByRole("button", { name: "first-mods" }).click();
    const write = frame.getByRole("button", { name: /Write this down/ });
    const said = frame.getByRole("status");
    const dialog = page.getByRole("dialog", { name: job.title });

    await write.click();
    await dialog.getByRole("button", { name: "No, do nothing" }).click();
    await expect(said).toContainText("You said no");

    await write.click();
    await dialog.getByRole("button", { name: "Yes, do this once" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(said).toContainText("It is being written");
    const work = page.getByRole("region", {
      name: "This plugin's job at work",
    });
    await expect(work).toContainText("Measuring first-mods");
    await audit(page);
    await expect(work).toHaveCount(0);
    // What it came to, with the way to what it offered (0.143.0).
    const last = page.getByRole("region", {
      name: "What this plugin’s last job came to",
    });
    await expect(last).toContainText(job.title);
    await expect(
      last.getByRole("button", { name: /Choose on Picks/ }),
    ).toBeVisible();
    await audit(page);
    await last.getByRole("button", { name: /See all it did/ }).click();
    await expect(
      page.getByRole("heading", { name: "What plugins did" }),
    ).toBeVisible();
  });

  test("shows over it what an earlier job of its own made and could not offer (0.233.0)", async ({
    page,
  }) => {
    const missed = sampleJob({
      plugin: ID,
      id: "e".repeat(32),
      title: "Have it made",
      unoffered: [sampleUnoffered()],
      tell: true,
    });
    const newest = sampleJob({ plugin: ID, title: "Have another made" });
    await open(page, {
      plugin_jobs: {
        result: [
          newest,
          missed,
          sampleJob({
            id: "f".repeat(32),
            title: "Another plugin's",
            unoffered: [sampleUnoffered({ title: "Which fog?" })],
            tell: true,
          }),
        ],
      },
      viewable_file: { result: SAMPLE_PNG },
      seen_unoffered: { result: [newest, { ...missed, tell: false }] },
    });
    await listed(page).click();
    const told = page.getByRole("region", {
      name: "Not offered for you to pick",
    });
    await expect(told).toContainText("Which cloud?");
    await expect(told).toContainText("is a folder, not a plain file");
    await expect(told.getByRole("img", { name: "Tall" })).toBeVisible();
    await expect(told).not.toContainText("Which fog?");
    await audit(page);
    await page.screenshot({ path: "artifacts/plugin-page-unoffered.png" });
    await told.getByRole("button", { name: /^Got it/ }).click();
    await expect(told).toHaveCount(0);
    await expect(page.getByText("You won\u2019t be told of")).toBeFocused();
  });

  test("says over it what a failed job had made and cost, with the way to it (0.211.0)", async ({
    page,
  }) => {
    await open(page, {
      plugin_jobs: {
        result: [
          sampleJob({
            plugin: ID,
            title: "Have it made",
            how: "failed",
            why: "The repository's art program failed",
            files: [],
            picks: [],
            said: [],
            undo: false,
            cost: null,
            answers: "pictures",
            finish: true,
            asked: [
              {
                id: "picture",
                service: "OpenAI",
                with: "Sample Picture",
                tries: 1,
                got: 1,
                most: 187_843,
                spent: 49_152,
                trouble: null,
              },
            ],
          }),
        ],
      },
      show_plugin_answers: {
        failure: { code: "plugin", detail: "no file manager" },
      },
      plan_to_finish_plugin_job: {
        result: samplePlan({
          plugin: ID,
          title: "Have it made",
          finishes: true,
          online: false,
          cost: null,
        }),
      },
      answer_plugin_plan: {
        result: [sampleJob({ plugin: ID, title: "Have it made" })],
      },
    });
    await listed(page).click();
    const last = page.getByRole("region", {
      name: "What this plugin’s last job came to",
    });
    await expect(last).toContainText(
      "nothing was put in your repositories. Why: The repository's art program failed",
    );
    await expect(last).toContainText(
      "1 picture had come by then, and it is kept. You were charged about USD\u00a00.0492 for asking.",
    );
    await audit(page);
    await page.screenshot({ path: "artifacts/plugin-page-paid.png" });
    await last
      .getByRole("button", {
        name: "Open the folder with what came for “Have it made”",
      })
      .click();
    await expect(last).toContainText(
      "The folder could not be opened: no file manager",
    );
    // Finishing it shows the plan again, with nothing to pay, and waits for its own yes.
    await last
      .getByRole("button", { name: "Finish “Have it made” with what came…" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Have it made" });
    await expect(dialog).toContainText("Nothing is asked again");
    await audit(page);
    await dialog.getByRole("button", { name: "Yes, do this once" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(last).toContainText("Done");
    await expect(last.getByRole("button", { name: /^Finish/ })).toHaveCount(0);
  });

  test("is told when its report did not work", async ({ page }) => {
    await open(page, {
      ask_for_plugin_page: {
        failure: { code: "plugin", detail: "it stopped by itself" },
      },
    });
    await listed(page).click();
    const frame = page.frameLocator("iframe");
    await frame
      .getByRole("button", { name: "Measure my repositories" })
      .click();
    await expect(frame.getByRole("status")).toContainText(
      "That did not work: it stopped by itself",
    );
  });

  test("says why it can't be shown, and offers to load it again", async ({
    page,
  }) => {
    await open(page, {
      open_plugin_page: {
        failure: { code: "plugin", detail: "its files were changed" },
      },
    });
    await listed(page).click();
    const main = page.locator("main");
    await expect(main).toContainText(
      "The page can't be shown: its files were changed",
    );
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(
      main.getByRole("button", { name: "Load it again" }),
    ).toBeVisible();
    await audit(page);
  });

  test("is listed only under the game it is for", async ({ page }) => {
    await open(page, { installed_plugins: installed("second") });
    await expect(listed(page)).toHaveCount(0);
  });
});
