import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** Invented readings, for the audit only. */
const changes = [
  {
    repository: "first-mods",
    changelogs: [
      {
        changelog: "mods/Boats/CHANGELOG.md",
        product: "Sample Boats",
        versionsInAll: 1,
        versions: [
          {
            version: "1.3.0",
            heading: "2026-11-18 - Draft",
            summary: "Boats",
            entries: [
              {
                version: "1.3.0",
                section: "Added",
                text: "**Sample sails.** Boats have sails.",
                lead: "Sample sails.",
                aboutSaves: false,
                commit: "4d332ddf0123",
              },
            ],
          },
        ],
      },
      {
        changelog: "mods/Carts/CHANGELOG.md",
        product: "Sample Carts",
        versionsInAll: 1,
        versions: [
          {
            version: "0.2.0",
            heading: "2026-11-17 - Draft",
            summary: "Carts",
            entries: [],
          },
        ],
      },
    ],
  },
];

const settings = {
  central_file: "C:\\Sample\\settings.json",
  central_exists: false,
  settings: [
    {
      key: "historyPath",
      env: null,
      description: "Where the record of what happened on this PC is kept",
      kind: "folder",
      game: null,
      declaredBy: "phobos-modkit",
      value: "C:\\Sample\\history",
      layer: "default",
      repository: null,
      central: null,
      default: "C:\\Sample\\history",
      exists: true,
      overridden: [],
    },
  ],
};

const code = {
  found: true,
  refusal: null,
  command_line: "",
  code: {
    repository: "first-mods",
    changelog: "mods/Boats/CHANGELOG.md",
    commit: {
      hash: "4d332ddf0123456789",
      time: "2026-11-18T08:52:50+00:00",
      author: "Sample Author",
      subject: "Sample Boats 1.3.0",
    },
    writtenWith: [],
    files: [],
    filesLeftOut: 0,
    additions: 0,
    deletions: 0,
  },
};

async function open(page: Page) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    read_shortcuts: { result: null },
    changes_list: { result: changes },
    entry_code: { result: code },
    test_lists: { result: [] },
    mod_settings: {
      result: [
        {
          repository: "first-mods",
          seen: [],
          settings: [
            {
              time: "2026-11-19T07:00:00+11:00",
              commit: "4d332ddf0123456789",
              subject: "Sample Boats 1.3.0",
              mod: "Boats",
              product: "Sample Boats",
              key: "SampleBoats_Float",
              label: "Boats float",
              what: "added",
              before: null,
              after: "True",
            },
          ],
        },
      ],
    },
    kit_pins: {
      result: {
        kit: "1.38.0",
        pins: [
          {
            repository: "first-mods",
            path: "external/phobos-modkit",
            commit: "7f29b801a2dd",
            version: "1.30.0",
            kit: "1.38.0",
            behind: 2,
            ahead: false,
            versions: [
              {
                version: "1.38.0",
                heading: "2026-11-19",
                entries: ["pins status: which version each repository pins"],
              },
              {
                version: "1.37.0",
                heading: "2026-11-19",
                entries: ["rimworld-patches targets"],
              },
            ],
          },
          {
            repository: "first-tools",
            path: "external/phobos-modkit",
            commit: "5ee11910abcd",
            version: "1.38.0",
            kit: "1.38.0",
            behind: 0,
            ahead: false,
            versions: [],
          },
        ],
      },
    },
    timeline: { result: { repositories: [], facts: [], log_exists: false } },
    settings_list: { result: settings },
    report_catalogue: { result: [] },
    "connections:find": {
      result: { ok: true, refusal: null, data: { things: [] } },
    },
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

const settingsTitle = (page: Page) =>
  page.getByRole("heading", {
    level: 1,
    name: "Where the tools keep and find things",
  });
const changesTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "What changed in First Sample" });

test.describe("The way back, the search and addresses", () => {
  test("Back and Forward walk the pages, by button and by key", async ({
    page,
  }) => {
    await open(page);
    await expect(
      page.getByRole("button", { name: "Back", exact: true }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(settingsTitle(page)).toBeVisible();
    await page.getByRole("button", { name: "Changes", exact: true }).click();
    await page.getByRole("button", { name: "Sample Carts" }).click();
    await page.keyboard.press(",");
    await expect(settingsTitle(page)).toBeVisible();
    await page.keyboard.press(".");
    await expect(changesTitle(page)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sample Carts" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(settingsTitle(page)).toBeVisible();
    await page.getByRole("button", { name: "Forward", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Sample Carts" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("Go to anything finds a changelog entry and opens its code; Back closes it", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("/");
    const search = page.getByRole("dialog", { name: "Where to?" });
    await search
      .getByLabel("Search for anything, or paste an address")
      .fill("sails");
    await expect(
      search.getByRole("region", { name: "Changelog entries" }),
    ).toContainText("Sample sails.");
    await audit(page);
    await search.getByRole("button", { name: /Sample sails\./ }).click();
    const viewer = page.getByRole("dialog", { name: "Sample sails." });
    await expect(viewer).toContainText("Sample Boats 1.3.0");
    await page.keyboard.press(",");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(changesTitle(page)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sample Boats", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("Go to anything finds a mod, a commit and offers to look a definition up (0.110.0)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      read_shortcuts: { result: null },
      mod_list_mods: {
        result: {
          game: "first",
          name: "First Sample",
          supported: true,
          version: "1.7",
          mods: [
            {
              key: "sample.boats",
              id: "Sample.Boats",
              name: "Sample Boats",
              source: "workshop",
              workshop_id: "1000000001",
              authors: "Sample Author",
              versions: ["1.7"],
              needs: [],
            },
          ],
          lists: [],
          running: [],
          notes: [],
          changes: {},
        },
      },
      repository_commits: {
        result: {
          repository: "first-mods",
          total: 1,
          skip: 0,
          commits: [
            {
              hash: "a1b2c3d4e5f6",
              time: "2026-11-27T09:00:00Z",
              author: "Sample",
              subject: "Boats float on rivers",
              files: 2,
              binary: 0,
            },
          ],
        },
      },
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.keyboard.press("/");
    const search = page.getByRole("dialog", { name: "Where to?" });
    const box = search.getByLabel("Search for anything, or paste an address");
    await box.fill("boats");
    await expect(search.getByRole("region", { name: "Mods" })).toContainText(
      "Sample Boats",
    );
    await expect(search.getByRole("region", { name: "Commits" })).toContainText(
      "Boats float on rivers",
    );
    await box.fill("C17_Globemaster");
    await expect(search.getByRole("region", { name: "Look up" })).toContainText(
      "Look up C17_Globemaster among the definitions",
    );
    await audit(page);
  });

  test("Ctrl + F filters the list on the page shown (0.110.0)", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      read_shortcuts: { result: null },
      report_catalogue: {
        result: [
          {
            command: "sample-save",
            report: "summary",
            question: "What's in my save?",
          },
          {
            command: "sample-log",
            report: null,
            question: "Why did it log errors?",
          },
        ],
      },
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Reports", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Why did it log errors?" }),
    ).toBeVisible();
    await page.keyboard.press("Control+f");
    await expect(page.getByLabel("Filter the questions")).toBeFocused();
    await page.keyboard.type("save");
    await expect(
      page.getByRole("button", { name: "Why did it log errors?" }),
    ).toHaveCount(0);
    await expect(page.getByText("1 of 2 shown")).toBeVisible();
    await audit(page);
  });

  test("an address is copied, and pasted back in it opens the same place", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("button", { name: "Changes", exact: true }).click();
    await page.getByRole("button", { name: "Sample Carts" }).click();
    await page.getByRole("button", { name: "Copy address" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "address is copied" }),
    ).toBeVisible();
    const address = await page.evaluate(() => navigator.clipboard.readText());
    expect(address).toMatch(
      /^dthorga:\/\/changes\/first\?repository=first-mods&changelog=mods%2FCarts%2FCHANGELOG\.md$/,
    );
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByRole("button", { name: "Go to anything" }).click();
    await page
      .getByLabel("Search for anything, or paste an address")
      .fill(address);
    await page.getByRole("button", { name: /Open this address/ }).click();
    await expect(changesTitle(page)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sample Carts" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("Home's latest commit opens its code, and a mod not yet released opens its changelog", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("tab", { name: "Recent work" }).click();
    await page
      .getByRole("button", {
        name: "A sample change made today: open this commit's code",
      })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press(",");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page
      .getByRole("button", {
        name: "Sample Mod: open its changelog on the Changes page",
      })
      .click();
    await expect(changesTitle(page)).toBeVisible();
    await page.getByRole("button", { name: "Copy address" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "product=Sample+Mod",
    );
    await audit(page);
  });

  test("Home says which tool kit each repository uses, and what moving its pin would bring", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("tab", { name: "Repositories" }).click();
    const panel = page.getByRole("region", {
      name: "The tool kit each repository uses",
    });
    await expect(panel).toContainText(
      "first-mods uses tool kit 1.30.0; the kit is at 1.38.0, 2 versions newer.",
    );
    await expect(panel).toContainText(
      "first-tools uses tool kit 1.38.0, the newest.",
    );
    await panel
      .getByText("What moving its pin would bring: 2 versions")
      .click();
    await expect(panel).toContainText("rimworld-patches targets");
    await audit(page);
  });

  test("Home counts the mod settings to look at, and leads to them on the Mods page", async ({
    page,
  }) => {
    await open(page);
    const panel = page.getByRole("listitem", { name: "Settings to look at" });
    await expect(panel).toContainText(
      "One mod setting is new since you last looked.",
    );
    await audit(page);
    await panel
      .getByRole("button", { name: "Look at them on the Mods page" })
      .click();
    await page.getByRole("button", { name: "Copy address" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
      /^dthorga:\/\/mods\/first\?panel=settings$/,
    );
  });
});
