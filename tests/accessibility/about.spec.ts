import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";

const { version } = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf-8"),
) as { version: string };

const INSTALLER = "C:\\Builds\\D’thorga Companion_9.1.0_x64-setup.exe";

function about(newer: boolean) {
  return {
    version,
    built_commit: "abc1234",
    built_unix: 1_795_000_000,
    built_from: "D:\\Repositories\\first-tools",
    repository_name: "first-tools",
    program: "C:\\Programs\\Companion\\companion.exe",
    data_folder: "C:\\Data\\companion",
    source: "https://example.com/someone/first-tools",
    repository_version: newer ? "9.1.0" : version,
    commits_since: newer ? 4 : 0,
    this_version: {
      version,
      date: "2026-11-19",
      summary: "A sample opening paragraph for this version.",
    },
    newer: newer
      ? [
          {
            version: "9.1.0",
            date: "2026-11-20",
            summary: "A sample newer version.",
          },
        ]
      : [],
    installer: newer ? INSTALLER : null,
    libraries: [
      { name: "Tauri", licence: "MIT OR Apache-2.0" },
      { name: "Svelte", licence: "MIT" },
    ],
    giving: [] as { id: string; name: string; address: string }[],
  };
}

async function open(page: Page, newer: boolean) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    about: { result: about(newer) },
  });
  await page.goto("/");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("About", () => {
  test("leads to which other programs the tools use, on Settings' Setup tab (0.87.0)", async ({
    page,
  }) => {
    await open(page, false);
    await page.keyboard.press("i");
    await openTab(page, "Where it lives");
    await page
      .getByRole("button", {
        name: "Which other programs do the tools use, and are they here?",
      })
      .click();
    await expect(
      page
        .getByRole("navigation", { name: "Pages" })
        .getByRole("button", { name: "Settings", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("tab", { name: "Setup", selected: true }),
    ).toBeVisible();
  });

  test("the version is in the status bar on every page, and opens About", async ({
    page,
  }) => {
    await open(page, false);
    const button = page.getByRole("button", {
      name: `D'thorga Companion ${version}: open About`,
    });
    await expect(button).toBeVisible();
    await button.click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      `D'thorga Companion ${version}`,
    );
    await expect(page.getByRole("main")).toContainText("Up to date");
    await expect(page.getByRole("main")).toContainText("abc1234");
    await openTab(page, "Built with");
    await expect(page.getByRole("main")).toContainText("Tauri");
    await audit(page);
  });

  test("says what it is, and asks for nothing until a way to give has an address (0.243.0)", async ({
    page,
  }) => {
    await open(page, false);
    await page.keyboard.press("i");
    const main = page.getByRole("main");
    await expect(main).toContainText("keeps your agent sessions working");
    await expect(main).toContainText("What this version brought");
    await expect(main).not.toContainText("give something");
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: {
        result: {
          ...about(false),
          giving: [
            { id: "one", name: "A Sample", address: "https://example.org/a" },
          ],
        },
      },
      open_giving: { failure: { code: "refused", detail: "a sample reason" } },
    });
    await page.goto("/");
    await page.keyboard.press("i");
    const give = page.getByRole("region", {
      name: "If you would like to give something",
    });
    await give.getByRole("button", { name: "A Sample" }).click();
    await expect(give).toContainText("did not open: a sample reason");
    await audit(page);
  });

  test("Built with lists everything carried, and opens the licence each came with (0.216.0)", async ({
    page,
  }) => {
    const one = (name: string, part: string, licence: string) => ({
      name,
      version: "1.2.3",
      licence,
      source: `https://example.com/${name}`,
      part,
      note: "",
      texts: [0],
    });
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: about(false) },
      licences: {
        result: {
          page: "C:\\Programs\\Companion\\runtime\\licences\\THIRD_PARTY_LICENCES.txt",
          components: [
            one("first-crate", "In the program", "MIT"),
            one("second-crate", "In the program", "BSD-3-Clause"),
            one("a-package", "In its window", "ISC"),
          ],
        },
      },
      licence_texts: {
        result: ["Copyright (c) <b>Someone</b>\n\nPermission is granted."],
      },
    });
    await page.goto("/");
    await page.keyboard.press("i");
    await openTab(page, "Built with");
    const main = page.getByRole("main");
    await expect(main).toContainText("3 things that others made.");
    await expect(main).toContainText("THIRD_PARTY_LICENCES.txt");
    await page.getByText("In the program (2)").click();
    await audit(page);
    await page.getByLabel("Find a name or a licence").fill("bsd");
    await expect(
      page.getByRole("button", { name: "first-crate 1.2.3" }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: "second-crate 1.2.3" }).click();
    const dialog = page.getByRole("dialog", { name: "second-crate 1.2.3" });
    // A licence is text: markup in it is shown, never drawn.
    await expect(dialog).toContainText("Copyright (c) <b>Someone</b>");
    await expect(dialog.locator("b")).toHaveCount(0);
    await audit(page);
    await dialog.getByRole("button", { name: "Close the licence" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("licence texts that are not there are said, with the main libraries still listed (0.216.0)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: { ...about(false), built_from: null, libraries: [] } },
      licences: { failure: { code: "unreadable", detail: "licences.json" } },
    });
    await page.goto("/");
    await page.keyboard.press("i");
    await openTab(page, "Built with");
    const main = page.getByRole("main");
    await expect(main).toContainText("The licence texts are not here");
    await expect(main).toContainText("could not be read from the program");
    await openTab(page, "Where it lives");
    await expect(main.getByText("Built from", { exact: true })).toHaveCount(0);
  });

  test("a newer published version is fetched, ready to install on close or at once, and Home says so (0.85.0)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: about(false) },
      updates_status: {
        result: {
          state: "ready",
          version: "9.2.0",
          notes:
            "### Added\n\n- **<b>The updater.</b>** It fetches a newer version.",
          date: "2026-11-25 3:14:00.0 +00:00:00",
        },
      },
      updates_install: { result: null },
    });
    await page.goto("/");
    // Home says one is ready, and leads to About.
    await expect(
      page.getByRole("listitem", { name: "Version 9.2.0 is ready" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "See what's new" }).click();
    const panel = page.getByRole("region", { name: "Updates from GitHub" });
    await expect(panel).toContainText("Version 9.2.0 is ready");
    await expect(panel).toContainText("2026-11-25");
    await expect(panel).toContainText(
      "It installs when you quit the Companion, or by itself once the window is closed",
    );
    await page.getByText("What's new in 9.2.0").click();
    // The notes are text: markup in them is shown, never drawn.
    await expect(panel).toContainText("<b>The updater.</b>");
    await expect(panel.locator("b")).toHaveCount(0);
    await audit(page);
    await panel.getByRole("button", { name: "Install now" }).click();
    await expect(panel).toContainText("the Companion closes and opens again");
  });

  test("a newer version being fetched fills a bar, in megabytes (0.142.2)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: about(false) },
      updates_status: {
        result: {
          state: "fetching",
          version: "0.143.0",
          got: 10 * 1024 * 1024,
          total: 40 * 1024 * 1024,
        },
      },
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.keyboard.press("i");
    const bar = page.getByRole("progressbar", {
      name: "Fetching version 0.143.0",
    });
    await expect(bar).toHaveAttribute("aria-valuenow", "25");
    await expect(bar).toHaveAttribute("aria-valuetext", "10.0 of 40.0 MB, 25%");
    await expect(page.getByText("10.0 of 40.0 MB, 25%")).toBeVisible();
    await audit(page);
  });

  test("with nothing published on GitHub yet, updates say so calmly, not as a failure (0.86.1)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: about(false) },
      updates_status: {
        result: { state: "nothing-published", checked: 1_795_000_000 },
      },
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.keyboard.press("i");
    const panel = page.getByRole("region", { name: "Updates from GitHub" });
    await expect(panel).toContainText("No version is published on GitHub yet");
    await expect(panel).not.toContainText("could not");
    await expect(
      panel.getByRole("button", { name: "Check now" }),
    ).toBeVisible();
  });

  test("updates say when they are off or not set up yet, and never claim more (0.85.0)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: about(false) },
      updates_status: { result: { state: "not-set-up" } },
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.keyboard.press("i");
    const panel = page.getByRole("region", { name: "Updates from GitHub" });
    await expect(panel).toContainText("Updates are not set up yet");
    await expect(panel.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /is ready$/ })).toHaveCount(
      0,
    );
  });

  test("ranks the pages by how long they took to open, against the version before (0.208.0)", async ({
    page,
  }) => {
    const row = (name: string, over: object) => ({
      page: name,
      openings: 5,
      left: 0,
      inAllMs: 6_000,
      readyMs: 1_200,
      slowestMs: 2_500,
      readableMs: null,
      readableOpenings: 0,
      runs: 2,
      waitedMs: 40,
      kitMs: 900,
      answerBytes: 51_200,
      drawMs: 60,
      memoryBytes: 300 * 1024 * 1024,
      recordingMs: 0.02,
      windowMs: null,
      scriptsMs: null,
      ...over,
    });
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: about(false) },
      page_speed: {
        result: {
          measuring: true,
          version: "9.1.0",
          folder: "C:\\Data\\companion-speed",
          problem: null,
          versions: [
            {
              version: "9.0.0",
              last: "2026-12-01",
              pages: [row("tests", { readyMs: 3_200 }), row("mods", {})],
            },
            {
              version: "9.1.0",
              last: "2026-12-02",
              pages: [
                row("tests", { readableMs: 180, readableOpenings: 5 }),
                row("mods", {
                  readableMs: 240,
                  readableOpenings: 2,
                  openings: 2,
                  left: 1,
                  inAllMs: 9_000,
                  memoryBytes: 340 * 1024 * 1024,
                }),
                row("start", {
                  openings: 1,
                  inAllMs: 2_000,
                  windowMs: 700,
                  scriptsMs: 90,
                }),
              ],
            },
          ],
        },
      },
    });
    await page.goto("/");
    await page.keyboard.press("i");
    await openTab(page, "How fast pages open");
    const table = page.getByRole("table").first();
    const names = table.getByRole("rowheader");
    await expect(names).toHaveText([
      "Mods",
      "Tests",
      /^The program's start\s+Before that: .+ until the window began, then .+ to its first page$/,
    ]);
    await expect(names.last()).not.toContainText("NaN");
    const tests = table.getByRole("row", { name: "Tests" });
    await expect(tests).toContainText("2 s faster");
    const mods = table.getByRole("row", { name: "Mods" });
    await expect(mods).toContainText("Too few to say");
    await expect(mods).toContainText("2, and 1 left early");
    // How soon there was something to read, blank where no opening showed a last answer (0.214.0).
    await expect(
      table.getByRole("columnheader", { name: "Something to read after" }),
    ).toBeVisible();
    await expect(tests.getByRole("cell").nth(1)).toHaveText("180 ms");
    await expect(mods.getByRole("cell").nth(1)).toHaveText(
      "240 ms (in 2 of 3)",
    );
    await expect(
      table
        .getByRole("row", { name: "The program's start" })
        .getByRole("cell")
        .nth(1),
    ).toHaveText("");
    await expect(mods).toContainText("340 MB (+40 MB)");
    await names.getByRole("button", { name: "Tests" }).click();
    await expect(
      page.getByRole("heading", { name: "Tests, version by version" }),
    ).toBeVisible();
    await expect(
      page.getByRole("table").nth(1).getByRole("rowheader"),
    ).toHaveText(["9.1.0", "9.0.0"]);
    await audit(page);
    await page.getByLabel("Put first").selectOption("one");
    await page
      .getByRole("combobox", { name: /^Version/ })
      .selectOption("every");
    await expect(page.getByLabel("Compare with")).toHaveCount(0);
    await expect(names.first()).toHaveText("Tests");
  });

  test("every page opened is told to the host as it is chosen and once it is drawn (0.208.0)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      about: { result: about(false) },
    });
    await page.addInitScript(() => {
      type Invoke = (c: string, a: Record<string, unknown>) => Promise<unknown>;
      const scope = window as unknown as {
        __TAURI_INTERNALS__: { invoke: Invoke };
        told: string[];
      };
      scope.told = [];
      const invoke = scope.__TAURI_INTERNALS__.invoke;
      scope.__TAURI_INTERNALS__.invoke = (
        command: string,
        args: Record<string, unknown>,
        ...rest: unknown[]
      ) => {
        if (command.startsWith("page_open"))
          scope.told.push(
            [command, args.id, args.page, args.came].filter(Boolean).join(" "),
          );
        return (invoke as (...all: unknown[]) => Promise<unknown>)(
          command,
          args,
          ...rest,
        );
      };
    });
    const told = () =>
      page.evaluate(() => (window as unknown as { told: string[] }).told);
    await page.goto("/");
    await expect
      .poll(told)
      .toEqual(["page_opening 1 home start", "page_opened 1"]);
    await page.keyboard.press("i");
    // Another tab of the same page is no opening.
    await openTab(page, "Built with");
    await expect
      .poll(told)
      .toEqual([
        "page_opening 1 home start",
        "page_opened 1",
        "page_opening 2 about page",
        "page_opened 2",
      ]);
  });

  test("says a newer version is waiting and where its installer is", async ({
    page,
  }) => {
    await open(page, true);
    // The page list marks About before it is opened (0.67.0).
    await expect(
      page
        .getByRole("navigation", { name: "Pages" })
        .getByRole("button", { name: "About", exact: true }),
    ).toHaveAccessibleDescription("A newer version is waiting");
    await page.keyboard.press("i");
    await expect(
      page.getByRole("heading", {
        name: "Version 9.1.0 is waiting in the repository",
      }),
    ).toBeVisible();
    await expect(page.getByRole("main")).toContainText(INSTALLER);
    await expect(page.getByRole("main")).toContainText(
      "A sample newer version.",
    );
    await audit(page);
    await page.screenshot({
      path: "artifacts/about-newer.png",
      fullPage: true,
    });
  });
});
