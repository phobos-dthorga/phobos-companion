import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, toPage } from "./host";

const CONTROL_MIN_PX = 44;

/** Noon UTC, the same day in every time zone the audit may run in. */
const noon = (day: string) => `${day}T12:00:00+00:00`;

/** Invented history, for the audit only. The program itself never shows sample data. */
const sampleTimeline = {
  repositories: ["first-mods"],
  log_exists: true,
  facts: [
    {
      kind: "installed",
      time: noon("2026-11-18"),
      source: "log",
      product: "Sample Mod",
      mod: "SampleMod",
      repository: "first-mods",
      changelog: "mods/Sample Mod/CHANGELOG.md",
      version: "1.3.0",
      commit: "4d332ddf0123",
    },
    {
      kind: "installed",
      time: noon("2026-11-18"),
      source: "log",
      product: "Other Sample",
      mod: "OtherSample",
      repository: "first-mods",
      changelog: "mods/Other Sample/CHANGELOG.md",
      version: "0.4.0",
      commit: "4d332ddf0123",
    },
    {
      kind: "version-written",
      time: "2026-11-18T11:00:00+00:00",
      source: "git",
      product: "Sample Mod",
      repository: "first-mods",
      changelog: "mods/Sample Mod/CHANGELOG.md",
      commit: "4d332ddf0123456789",
      subject: "Sample Mod 1.3.0: boats",
      version: "1.3.0",
      count: 2,
      entries: [
        { lead: "Sample boats float.", section: "Added" },
        { lead: "Sample sails.", section: "Added" },
      ],
      summary: "Boats",
    },
    {
      kind: "entries-reworded",
      time: noon("2026-11-10"),
      source: "git",
      product: "Sample Mod",
      repository: "first-mods",
      changelog: "mods/Sample Mod/CHANGELOG.md",
      commit: "bbbbbbbb0123",
      subject: "Sample Mod: clearer wheels",
      version: "1.2.0",
      count: 1,
      entries: [
        {
          lead: "Sample wheels turn.",
          section: "Fixed",
          was: "**Sample wheels turn.** As they should.",
          now: "**Sample wheels turn.** As they should, on ice too.",
        },
      ],
    },
    {
      kind: "setting-added",
      time: noon("2026-11-02"),
      source: "git",
      product: "Sample Mod",
      repository: "first-mods",
      commit: "dddddddd0123",
      subject: "Sample Mod 1.2.0: sails",
      key: "SampleBoats_SailSize",
      label: "Sail size",
      after: "3",
    },
    {
      kind: "setting-default",
      time: noon("2026-11-02"),
      source: "git",
      product: "Sample Mod",
      repository: "first-mods",
      commit: "dddddddd0123",
      subject: "Sample Mod 1.2.0: sails",
      key: "SampleBoats_Oars",
      label: null,
      before: "2",
      after: "4",
    },
    {
      kind: "product-ended",
      time: noon("2026-11-02"),
      source: "git",
      product: "Old Sample",
      repository: "first-mods",
      changelog: "mods/Old Sample/CHANGELOG.md",
      commit: "cccccccc0123",
      subject: "Old Sample merged into Sample Mod",
      mergedInto: "Sample Mod",
    },
    {
      kind: "product-started",
      time: noon("2026-10-20"),
      source: "git",
      product: "Old Sample",
      repository: "first-mods",
      changelog: "mods/Old Sample/CHANGELOG.md",
      commit: "dddddddd0123",
      subject: "Old Sample 0.1.0",
      count: 3,
    },
  ],
};

const sampleStood = {
  found: true,
  refusal: null,
  stood: {
    product: "Sample Mod",
    changelog: "mods/Sample Mod/CHANGELOG.md",
    commit: {
      hash: "bbbbbbbb0123456789",
      time: noon("2026-11-10"),
      author: "Sample Author",
      subject: "Sample Mod: clearer wheels",
    },
    stillThere: true,
    since: { added: 2, reworded: 1, removed: 1 },
    versions: [
      {
        version: "1.2.0",
        heading: "2026-11-10 - Draft",
        summary: "Wheels",
        entries: [
          {
            section: "Fixed",
            text: "**Sample wheels turn.** As they should.",
            lead: "Sample wheels turn.",
            since: "reworded",
            now: "**Sample wheels turn.** As they should, on ice too.",
            commit: "bbbbbbbb0123",
          },
          {
            section: "Added",
            text: "**Sample lamps.** Lamps glow.",
            lead: "Sample lamps.",
            since: "removed",
            now: null,
            commit: "bbbbbbbb0123",
          },
          {
            section: "Added",
            text: "**Sample oars.** Boats row.",
            lead: "Sample oars.",
            since: "kept",
            now: null,
            commit: "eeeeeeee0123",
          },
        ],
      },
    ],
  },
};

async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    timeline: { result: sampleTimeline },
    as_it_stood: { result: sampleStood },
    entry_code: {
      result: {
        found: true,
        refusal: null,
        command_line: "python -m phobos_modkit changes entry   (on first-mods)",
        code: {
          repository: "first-mods",
          changelog: "mods/Sample Mod/CHANGELOG.md",
          commit: {
            hash: "bbbbbbbb0123456789",
            time: "2026-11-10T12:00:00+00:00",
            author: "Sample Author",
            subject: "Sample Mod: clearer wheels",
          },
          writtenWith: ["**Sample lamps.** Lamps glow."],
          files: [],
          filesLeftOut: 0,
          additions: 0,
          deletions: 0,
        },
      },
    },
  });
  await page.goto("/");
  await toPage(page, "Timeline");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "What happened to First Sample's mods",
  );
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

async function smallControls(page: Page, scope: string) {
  return page
    .locator(scope)
    .evaluate(
      (root, min) =>
        [...root.querySelectorAll("button, summary")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height < min).length,
      CONTROL_MIN_PX,
    );
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Timeline page, ${name}`, () => {
    test.use({ viewport });

    test("shows each mod's lane and every fact day by day, and passes the audit", async ({
      page,
    }) => {
      await open(page);
      const overview = page.getByRole("group", {
        name: "What happened to each mod, day by day",
      });
      await expect(
        overview.getByRole("button", {
          name: /^Sample Mod, .*: Installed, and one more thing$/,
        }),
      ).toBeVisible();
      await expect(
        overview.getByRole("button", {
          name: /^Old Sample, .*: Ended: merged into Sample Mod$/,
        }),
      ).toBeVisible();
      await expect(page.locator("main")).toContainText(
        "Version written, with 2 entries",
      );
      await expect(page.locator("main")).toContainText(
        "2 mods installed together",
      );
      await expect(
        page.getByRole("button", {
          name: /^Other Sample.*: read its changelog as it stood on .*18 Nov/,
        }),
      ).toBeVisible();
      await expect(page.locator("main")).not.toContainText("first-mods");
      await audit(page);
      expect(await smallControls(page, "main")).toBe(0);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("a mark takes the keyboard to its day, and a mod's name shows only that mod", async ({
      page,
    }) => {
      await open(page);
      const overview = page.getByRole("group", {
        name: "What happened to each mod, day by day",
      });
      await overview
        .getByRole("button", { name: /^Old Sample, .*: Changelog began/ })
        .click();
      await expect(page.locator("h3:focus")).toBeVisible();
      await overview
        .getByRole("button", { name: /^Old Sample/ })
        .first()
        .click();
      await expect(page.locator("main")).not.toContainText(
        "Version written, with 2 entries",
      );
      await page
        .getByRole("button", {
          name: "Showing only Old Sample: show every mod",
        })
        .click();
      await expect(page.locator("main")).toContainText(
        "Version written, with 2 entries",
      );
      await page
        .getByRole("button", { name: "What was done on this PC" })
        .click();
      await expect(page.locator("main")).not.toContainText(
        "Version written, with 2 entries",
      );
      await expect(page.locator("main")).toContainText("Installed");
    });

    test("an ended mod names where it merged, and the filter follows it there and back", async ({
      page,
    }) => {
      await open(page);
      const overview = page.getByRole("group", {
        name: "What happened to each mod, day by day",
      });
      await expect(overview).toContainText("(merged into Sample Mod)");
      await overview
        .getByRole("button", { name: /^Old Sample/ })
        .first()
        .click();
      await page
        .getByRole("button", { name: "Follow it into Sample Mod" })
        .click();
      await expect(
        page.getByRole("button", {
          name: "Showing only Sample Mod: show every mod",
        }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Show Old Sample, which merged into it" })
        .click();
      await expect(
        page.getByRole("button", {
          name: "Showing only Old Sample: show every mod",
        }),
      ).toBeVisible();
      await audit(page);
    });

    test("one commit's settings changes are one row, each setting listed", async ({
      page,
    }) => {
      await open(page);
      const row = page.locator("li.fact", {
        hasText: "Settings: 1 added, 1 given a new default, 0 removed",
      });
      await expect(row).toContainText("Sail size, starting at 3");
      await expect(row).toContainText(
        "SampleBoats_Oars now starts at 4 (was 2)",
      );
      await expect(
        row.getByRole("button", { name: /Show the code/ }),
      ).toBeVisible();
      await audit(page);
    });

    test("says what was installed at the end of a day", async ({ page }) => {
      await open(page);
      await page
        .getByRole("button", { name: "What was I running then?" })
        .first()
        .click();
      const running = page.getByRole("region", {
        name: /^Installed at the end of .*18 Nov/,
      });
      await expect(running).toContainText("Sample Mod");
      await expect(running).toContainText("1.3.0");
      await expect(running).toContainText("Other Sample");
      await audit(page);
      await running
        .getByRole("button", {
          name: /^Read it as it stood on .*: Sample Mod's changelog$/,
        })
        .click();
      await expect(page.getByRole("dialog")).toBeVisible();
    });

    test("reads a changelog as it stood, marking what changed since", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("button", {
          name: /^Read it as it stood on .*10 Nov.*: Sample Mod's changelog$/,
        })
        .click();
      const stood = page.getByRole("dialog");
      await expect(stood).toContainText(
        "Since then: 2 added, 1 reworded, 1 taken out.",
      );
      await expect(stood).toContainText("Reworded since. It now reads:");
      await expect(stood).toContainText("Taken out since.");
      await expect(stood).toContainText("Sample oars.");
      await audit(page);
      expect(await smallControls(page, "dialog")).toBe(0);
      await stood
        .getByRole("button", { name: "Only what changed since" })
        .click();
      await expect(stood).not.toContainText("Sample oars.");
      await stood.getByRole("button", { name: "Close" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("shows the code behind entries as they stood, a button a commit", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("button", {
          name: /^Read it as it stood on .*10 Nov.*: Sample Mod's changelog$/,
        })
        .click();
      const stood = page.getByRole("dialog");
      await expect(stood).toContainText(
        "This version was written in 2 commits",
      );
      await stood
        .getByRole("button", {
          name: "Show the code for these 2: Sample wheels turn., and one more entry the same commit wrote",
        })
        .click();
      const viewer = page.getByRole("dialog", { name: "Sample wheels turn." });
      await expect(viewer).toContainText("Sample Mod: clearer wheels");
      await audit(page);
      await viewer.getByRole("button", { name: "Close" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(1);
      await stood.getByRole("button", { name: "Close" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  });
}

test("a crash stands on its day, and opens its own reading", async ({
  page,
}) => {
  const says =
    "Sample Colony crashed: it used memory that was not its own (access violation).";
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    timeline: { result: sampleTimeline },
    game_crashes: {
      result: {
        name: "Sample Colony",
        game: null,
        crashes: [
          {
            time: "2026-11-14T12:00:00+00:00",
            file: "a.zip",
            path: "C:\\Sample\\Crashes\\a.zip",
            bytes: 576,
            code: 3221225477,
            says,
            nearShutdown: null,
          },
        ],
        count: 1,
      },
    },
    game_crash: {
      result: {
        format: 1,
        title: "Crash dump",
        facts: [],
        lines: ["**Exception: access violation** (0xC0000005) on thread 7."],
        blocks: [],
        sections: [],
      },
    },
  });
  await page.goto("/");
  await toPage(page, "Timeline");
  await expect(page.getByText(says)).toBeVisible();
  const read = page.getByRole("button", { name: /^Read the crash at/ });
  await read.click();
  await expect(read).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("on thread 7.")).toBeVisible();
  await audit(page);
});
