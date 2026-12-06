import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, sampleHome } from "./host";

/**
 * The Publish page (0.69.0), against a stand-in host: nothing here reaches Steam, and the stand-in's upload only answers. Mods,
 * item numbers and words are made up.
 */
const row = (mod: string, more: Record<string, unknown> = {}) => ({
  mod,
  version: "1.1.0",
  itemId: null,
  operation: "create",
  package: "ready",
  blockers: [],
  requires: [],
  ...more,
});
const waiting = (mod: string, more: Record<string, unknown> = {}) => ({
  mod,
  version: "1.1.0",
  itemId: null,
  uploadedVersion: null,
  uploadedVisibility: null,
  needsUpload: false,
  ...more,
});

const reading = {
  uploads: true,
  steamBack: true,
  repositories: [
    {
      repository: "first-mods",
      status: {
        game: "Sample",
        appId: "100",
        mods: [
          row("SampleBase", { itemId: "3900000001", operation: "update" }),
          row("SampleExtra", { itemId: "3900000003", operation: "update" }),
          row("SampleContent", {
            requires: ["SampleBase"],
            blockers: ["Held: not yet released"],
          }),
        ],
      },
      pending: {
        mods: [
          waiting("SampleBase", {
            itemId: "3900000001",
            uploadedVersion: "1.0.0",
            uploadedVisibility: "private",
            needsUpload: true,
          }),
          waiting("SampleExtra", {
            itemId: "3900000003",
            uploadedVersion: "1.1.0",
            uploadedVisibility: "private",
          }),
          waiting("SampleContent"),
        ],
      },
    },
  ],
};

const card = {
  mod: "SampleBase",
  itemId: "3900000001",
  uploadedVersion: "1.0.0",
  uploadedVisibility: "private",
  hold: null,
  requires: [],
  itemUrl: "https://steamcommunity.com/sharedfiles/filedetails/?id=3900000001",
  receipts: [
    {
      folder: "20261123-090000-1.0.0-create",
      version: "1.0.0",
      operation: "create",
      visibility: "private",
      via: "steam",
      status: "created-unverified",
      itemId: "3900000001",
      startedAt: "2026-11-23T09:00:00+11:00",
      finishedAt: null,
      needsAgreement: false,
    },
  ],
  reminders: [],
  title: "Sample Base",
  version: "1.1.0",
  tags: ["Mod", "1.7"],
  operation: "update",
  blockers: [],
  requiredItems: [],
  changeNote: "[h1]Sample Base 1.1.0[/h1]\nSecond.\n",
  changeNoteVersions: ["1.1.0"],
  changeNoteOmitted: [],
  preview: "About/Preview.png",
  files: 4,
  due: true,
};

const pageText = {
  mod: "SampleBase",
  path: "workshop/SampleBase/page.bbcode",
  exists: true,
  text: "[h1]Sample Base[/h1]\n[b]Version:[/b] 1.1.0\n[b]Publication status:[/b] Private\n\nWhat it does.\n",
  title: "Sample Base",
  version: "1.1.0",
  bytes: 90,
  budget: 7500,
  problems: [],
};

const sent = {
  result: {
    ok: true,
    refusal: null,
    data: {
      ok: true,
      lines: ["Upload plan: update SampleBase 1.1.0 as private"],
      status: "submitted-unverified",
    },
  },
};

const batchRow = (mod: string, more: Record<string, unknown> = {}) => ({
  mod,
  version: "1.1.0",
  title: mod.replace("Sample", "Sample "),
  itemId: "3900000001",
  uploadedVersion: "1.0.0",
  visibility: "private",
  hold: null,
  requires: [],
  waiting: true,
  chosen: true,
  state: "go",
  operation: "update",
  sendAs: "private",
  pastHold: false,
  blockers: [],
  notes: [],
  ...more,
});

const batchPlan = (publicToo: boolean) => ({
  public: publicToo,
  build: true,
  fingerprint: "f00d",
  checks: { installed: "on", verdicts: "off" },
  order: ["SampleBase", "SampleContent"],
  mods: [
    batchRow("SampleBase", { sendAs: publicToo ? "public" : "private" }),
    batchRow("SampleExtra", {
      itemId: "3900000003",
      uploadedVersion: "1.1.0",
      waiting: false,
      chosen: false,
      state: "not-chosen",
    }),
    batchRow("SampleContent", {
      itemId: null,
      uploadedVersion: null,
      operation: "create",
      requires: ["SampleBase"],
      hold: "Held: not yet released",
      pastHold: true,
    }),
    batchRow("SampleLater", {
      itemId: "3900000004",
      state: "blocked",
      blockers: [
        "Work on it is not committed (1 file, such as mods/SampleLater/About.xml)",
      ],
    }),
  ],
});

const batchSent = {
  result: {
    ok: true,
    refusal: null,
    data: {
      ok: true,
      lines: ["In the batch: SampleBase 1.1.0, an update, private"],
      results: [
        { mod: "SampleBase", version: "1.1.0", outcome: "sent", why: "" },
        { mod: "SampleContent", version: "1.1.0", outcome: "sent", why: "" },
        {
          mod: "SampleLater",
          version: "1.1.0",
          outcome: "blocked",
          why: "Work on it is not committed",
        },
      ],
    },
  },
};

async function open(page: Page, publicToo = false) {
  await mockHost(page, {
    publish_batch_plan: { result: batchPlan(publicToo) },
    publish_batch_run: batchSent,
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    publish_waiting: { result: { waiting: 1, mods: ["SampleBase"] } },
    publish_read: { result: reading },
    publish_show: { result: card },
    publish_page_text: { result: pageText },
    publish_check_page: {
      result: {
        ...pageText,
        problems: [
          "the page must not contain ASCII double quotes or backslashes; use typographic quotes",
        ],
      },
    },
    publish_upload: sent,
    publish_prepare: sent,
  });
  await page.goto("/");
  await page.evaluate(() => {
    const scope = window as unknown as Record<string, unknown>;
    const internals = scope.__TAURI_INTERNALS__ as {
      invoke: (
        command: string,
        args?: Record<string, unknown>,
      ) => Promise<unknown>;
    };
    const asked: unknown[] = [];
    scope.__asked = asked;
    const invoke = internals.invoke;
    internals.invoke = (command, args) => {
      const plain = Object.fromEntries(
        Object.entries(args ?? {}).filter(([key]) => key !== "onProgress"),
      );
      asked.push({ command, ...plain });
      return invoke(command, args);
    };
  });
}

async function asked(
  page: Page,
  command: string,
): Promise<Record<string, unknown>[]> {
  return page.evaluate(
    (name) =>
      (
        (window as unknown as Record<string, unknown>).__asked as {
          command: string;
        }[]
      ).filter((a) => a.command === name),
    command,
  ) as Promise<Record<string, unknown>[]>;
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Publish page, ${name}`, () => {
    test.use({ viewport });

    test("Home says an update waits, and the page shows each mod's card and the chosen one's page", async ({
      page,
    }) => {
      await open(page);
      await expect(
        page.getByText(
          "One of your Workshop items has a newer version than the one on Steam.",
        ),
      ).toBeVisible();
      await page.getByRole("button", { name: "Go to Publish" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Publish your mods",
      );
      const list = page.getByRole("navigation", {
        name: "Your mods, dependencies first",
      });
      await expect(
        list.getByRole("button", { name: /SampleBase.*A newer version waits/ }),
      ).toBeVisible();
      await expect(
        list.getByRole("button", {
          name: /SampleContent.*Not on Steam yet.*Held back/,
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 2, name: "Sample Base" }),
      ).toBeVisible();
      const preview = page.getByRole("region", {
        name: "As Steam will show it",
      });
      await expect(preview.locator("strong").first()).toHaveText("Version:");
      await audit(page);
      await asks(page, "publishing Sample Base", "Is this ready to publish?");
    });

    test("an update asks first, and nothing is sent until the yes", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+W");
      await page.getByRole("button", { name: "Send the update" }).click();
      await expect(
        page.getByText(
          /Send Sample Base 1\.1\.0 to item 3900000001 through The Steam client\?/,
        ),
      ).toBeVisible();
      await page.getByRole("button", { name: "Cancel" }).click();
      expect(await asked(page, "publish_upload")).toEqual([]);
      await page.keyboard.press("Shift+U");
      await page
        .getByRole("group", { name: "Are you sure?" })
        .getByRole("button", { name: "Send the update" })
        .click();
      await expect(
        page.getByText("SampleBase was sent to Steam.", { exact: false }),
      ).toBeVisible();
      expect(await asked(page, "publish_upload")).toEqual([
        {
          command: "publish_upload",
          game: "first",
          repository: "first-mods",
          modName: "SampleBase",
          kind: "update",
          via: "steam",
          pastHold: false,
        },
      ]);
    });

    test("a held mod goes up privately on a yes that names the hold (0.144.1)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+W");
      await page.getByRole("button", { name: /SampleContent/ }).click();
      await page.getByRole("button", { name: "Upload privately" }).click();
      const question = page.getByRole("group", { name: "Are you sure?" });
      await expect(question).toContainText("Held back: Held: not yet released");
      await expect(question).toContainText("only while it is private");
      expect(await asked(page, "publish_upload")).toEqual([]);
      await audit(page);
      await question.getByRole("button", { name: "Upload privately" }).click();
      await expect
        .poll(async () => (await asked(page, "publish_upload"))[0])
        .toMatchObject({
          modName: "SampleContent",
          kind: "create",
          pastHold: true,
        });
    });

    test("making an item public asks twice, the second naming everyone", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+W");
      await page.getByRole("button", { name: /SampleExtra/ }).click();
      await page.getByRole("button", { name: "Make public" }).click();
      await page.getByRole("button", { name: "Go on" }).click();
      expect(await asked(page, "publish_upload")).toEqual([]);
      await expect(
        page.getByText(/Everyone on Steam will be able to see/),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Make it public for everyone" })
        .click();
      expect((await asked(page, "publish_upload"))[0]).toMatchObject({
        modName: "SampleExtra",
        kind: "public",
      });
    });

    test("several at once shows the plan, asks first, and sends only mod names (0.156.0)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+W");
      await page.keyboard.press("Shift+A");
      const batch = page.getByRole("region", { name: "Send several at once" });
      await expect(
        batch.getByText("2 mods go up, in this order", { exact: false }),
      ).toBeVisible();
      await expect(batch).toContainText("Left out");
      await expect(batch).toContainText("Work on it is not committed");
      await expect(batch).toContainText("a new item, private, past its hold");
      await audit(page);
      await batch.getByRole("button", { name: "Send these 2" }).click();
      const question = page.getByRole("group", { name: "Are you sure?" });
      await expect(question).toContainText(
        "Send these 2 mods to Steam through The Steam client",
      );
      await expect(question).toContainText("Held back: SampleContent");
      expect(await asked(page, "publish_batch_run")).toEqual([]);
      await question.getByRole("button", { name: "Send these 2" }).click();
      await expect(
        batch.getByRole("cell", { name: "Sent" }).first(),
      ).toBeVisible();
      expect(await asked(page, "publish_batch_run")).toEqual([
        {
          command: "publish_batch_run",
          game: "first",
          repository: "first-mods",
          mods: ["SampleBase", "SampleContent", "SampleLater"],
          public: false,
          via: "steam",
        },
      ]);
    });

    test("a batch that goes public asks twice, the second naming every item and everyone", async ({
      page,
    }) => {
      await open(page, true);
      await page.keyboard.press("Shift+W");
      await page.getByRole("button", { name: /Send several at once/ }).click();
      const batch = page.getByRole("region", { name: "Send several at once" });
      await expect(
        batch.getByRole("button", { name: "Make them public too" }),
      ).toHaveAttribute("aria-pressed", "true");
      await batch.getByRole("button", { name: "Send these 2" }).click();
      await page.getByRole("button", { name: "Go on" }).click();
      expect(await asked(page, "publish_batch_run")).toEqual([]);
      const question = page.getByRole("group", { name: "Are you sure?" });
      await expect(question).toContainText("Make it public for everyone?");
      await expect(question).toContainText(
        "Sample Base 1.1.0 (item 3900000001)",
      );
      await audit(page);
      await question
        .getByRole("button", { name: "Make them public for everyone" })
        .click();
      await expect
        .poll(async () => (await asked(page, "publish_batch_run"))[0])
        .toMatchObject({
          public: true,
          mods: ["SampleBase", "SampleContent", "SampleLater"],
        });
    });

    test("the page editor shows the problems the tools find and keeps Save off until they are fixed", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+W");
      const source = page.getByRole("textbox", {
        name: "The page, in Steam's BBCode",
      });
      await source.fill('[h1]Sample Base[/h1]\nA "quote"\n');
      await expect(
        page.getByText("1 problem to fix before saving:"),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Save the page" }),
      ).toBeDisabled();
      await audit(page);
    });
  });
}
