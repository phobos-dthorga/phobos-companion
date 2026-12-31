import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { Answer } from "./host";
import { answer, askedWith, live } from "./liveHost";
import { asks, healthyKit, mockHost, sampleHome, SAMPLE_PNG } from "./host";
import { comeBack, halfWritten, remembers } from "./remembering";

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

/** A mod Steam has at this version, whose Workshop page changed since (0.227.0). */
const pageChanged = {
  waiting: true,
  known: true,
  words: true,
  pictures: ["workshop/SampleExtra/images/header.png"],
  tag: "SampleExtra-v1.1.0-page2",
  modFiles: true,
  why: null,
};
const extraReading = {
  ...reading,
  repositories: reading.repositories.map((found) => ({
    ...found,
    pending: {
      mods: found.pending.mods.map((one) =>
        one.mod === "SampleExtra" ? { ...one, page: pageChanged } : one,
      ),
    },
  })),
};
const extraCard = {
  ...card,
  mod: "SampleExtra",
  title: "Sample Extra",
  itemId: "3900000003",
  uploadedVersion: "1.1.0",
  due: false,
  page: {
    ...pageChanged,
    problem: null,
    fingerprint: "0123456789abcdef",
    bytes: 900,
  },
};

const pageText = {
  mod: "SampleBase",
  path: "workshop/SampleBase/page.bbcode",
  exists: true,
  text:
    "[h1]Sample Base[/h1]\n[b]Version:[/b] 1.1.0\n[b]Publication status:[/b] Private\n\n" +
    "[img]https://example.org/repo/workshop/SampleBase/images/header.png[/img]\nWhat it does.\n" +
    "[img]https://pictures.example.net/elsewhere.png[/img]\n",
  title: "Sample Base",
  version: "1.1.0",
  bytes: 210,
  budget: 7500,
  problems: [],
  pictures: [
    {
      address: "https://example.org/repo/workshop/SampleBase/images/header.png",
      path: "workshop/SampleBase/images/header.png",
    },
    { address: "https://pictures.example.net/elsewhere.png", path: null },
  ],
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
      lines: [
        "In the batch: SampleBase 1.1.0, an update, private",
        "--- SampleBase 1.1.0",
        "Writing its release notes...",
        "Preparing the upload...",
        "Warning: the candidate was prepared from uncommitted changes; acceptable only for a private test.",
        "Item: https://example.org/item?id=1",
        "Uploading the files.",
        "Steam is saving the change",
        "Next: open https://example.org/item?id=1 and check the title.",
        "--- SampleContent 1.1.0",
        "Preparing the upload...",
        "Recorded version 1.1.0 (private) as uploaded.",
        "Batch finished: 2 sent, 0 failed, 1 left out.",
      ],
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

async function open(
  page: Page,
  publicToo = false,
  overrides: Record<string, Answer> = {},
) {
  await mockHost(page, {
    publish_batch_plan: { result: batchPlan(publicToo) },
    publish_batch_run: batchSent,
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    publish_waiting: { result: { waiting: 1, mods: ["SampleBase"] } },
    publish_read: { result: reading },
    publish_show: { result: card },
    publish_page_text: { result: pageText },
    publish_page_picture: { result: SAMPLE_PNG },
    publish_check_page: {
      result: {
        ...pageText,
        problems: [
          "the page must not contain ASCII double quotes or backslashes; use typographic quotes",
        ],
      },
    },
    publish_upload: sent,
    publish_send_page: sent,
    publish_prepare: sent,
    publish_gallery_read: {
      result: {
        itemId: "3900000001",
        hasChanges: false,
        wanted: null,
        base: [
          {
            index: 0,
            filename: "one.png",
            type: 0,
            picture: "X:/gallery/one.png",
          },
          {
            index: 1,
            filename: "two.png",
            type: 0,
            picture: "X:/gallery/two.png",
          },
        ],
      },
    },
    publish_gallery_plan: {
      result: {
        itemId: "3900000001",
        hasChanges: true,
        fingerprint: "gallery-plan",
        base: [],
        wanted: [
          {
            index: 1,
            prepared: "X:/gallery/copy.jpg",
            sourceBytes: 2000000,
            bytes: 400000,
            converted: true,
          },
          {
            index: 0,
            prepared: "X:/gallery/one.png",
            sourceBytes: 500,
            bytes: 500,
            converted: false,
          },
          {
            source: "X:/chosen.png",
            prepared: "X:/gallery/chosen.png",
            sourceBytes: 600,
            bytes: 600,
            converted: false,
          },
        ],
      },
    },
    publish_gallery_send: sent,
    publish_gallery_choose: { result: "X:/chosen.png" },
    publish_gallery_accepted: { result: { list: [], available: false } },
    game_screenshots: {
      result: { name: "Sample", folders: [], list: [], count: 0, bytes: 0 },
    },
    screenshot: { result: SAMPLE_PNG },
    show_game_file: { result: null },
    ...overrides,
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
          name: /SampleContent.*Held back.*Not on Steam yet/,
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

    test("a page that changed on its own goes alone, for the page shown, on a yes (0.227.0)", async ({
      page,
    }) => {
      await open(page, false, {
        publish_read: { result: extraReading },
        publish_show: { result: extraCard },
      });
      await page.keyboard.press("Shift+W");
      await page
        .getByRole("button", { name: /SampleExtra.*Its page changed/ })
        .click();
      await expect(
        page.getByText("its words and 1 picture", { exact: false }),
      ).toContainText("They stay here until its next version.");
      await expect(
        page.getByRole("button", { name: "Send the update" }),
      ).toHaveCount(0);
      await page.keyboard.press("Shift+U");
      const question = page.getByRole("group", { name: "Are you sure?" });
      await expect(question).toContainText("it stays at 1.1.0");
      await audit(page);
      expect(await asked(page, "publish_send_page")).toEqual([]);
      await question
        .getByRole("button", { name: "Send the page alone" })
        .click();
      await expect(
        page.getByText("SampleExtra's Workshop page was sent to Steam.", {
          exact: false,
        }),
      ).toBeVisible();
      expect(await asked(page, "publish_send_page")).toEqual([
        {
          command: "publish_send_page",
          game: "first",
          repository: "first-mods",
          modName: "SampleExtra",
          via: "steam",
          fingerprint: "0123456789abcdef",
          pastHold: false,
        },
      ]);
      expect(await asked(page, "publish_upload")).toEqual([]);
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

    test("what the tools said is laid out in parts, warnings counted, and plain text one press away (0.174.0)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+W");
      await page.keyboard.press("Shift+A");
      const batch = page.getByRole("region", { name: "Send several at once" });
      await batch.getByRole("button", { name: "Send these 2" }).click();
      await page
        .getByRole("group", { name: "Are you sure?" })
        .getByRole("button", { name: "Send these 2" })
        .click();
      const fold = batch.getByText("What the tools said (13 lines)");
      await expect(batch.getByText("1 warning").first()).toBeVisible();
      await fold.click();
      await expect(
        batch.getByRole("heading", { name: "SampleBase 1.1.0 1 warning" }),
      ).toBeVisible();
      await expect(
        batch.getByRole("heading", { name: "SampleContent 1.1.0" }),
      ).toBeVisible();
      await expect(
        batch
          .locator("code", { hasText: "https://example.org/item?id=1" })
          .first(),
      ).toBeVisible();
      await audit(page);
      if (process.env.TOOL_LINES_PICTURE) {
        await batch.screenshot({ path: process.env.TOOL_LINES_PICTURE });
      }
      await batch.getByRole("button", { name: "Plain text" }).click();
      await expect(batch.locator("pre")).toContainText(
        "--- SampleBase 1.1.0\nWriting its release notes...",
      );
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

    test("the page's own pictures show from the repository, and any other is named, never fetched (0.171.0)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+W");
      const preview = page.getByRole("region", {
        name: "As Steam will show it",
      });
      const picture = preview.getByRole("img", {
        name: "A picture on the page, from the repository: https://example.org/repo/workshop/SampleBase/images/header.png",
      });
      await expect(picture).toBeVisible();
      await expect(picture).toHaveAttribute("src", /^blob:/);
      await expect(
        preview.getByText(
          "A picture from outside the repository. Steam will show it; this preview fetches nothing from the internet: https://pictures.example.net/elsewhere.png",
        ),
      ).toBeVisible();
      await expect(preview.getByText("[img]")).toHaveCount(0);
      await audit(page);
    });
  });
}

test("gallery order uses keyboard controls and pictures wait for their own yes", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press("Shift+W");
  await page.getByRole("tab", { name: "Gallery", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Wanted order" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Move up: picture 2", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Steam screenshots", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Game screenshots", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Accepted screen pictures", exact: true })
    .click();
  await expect(
    page.getByText(/This repository has no accepted screen pictures/),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Choose a file…", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Prepare gallery pictures", exact: true })
    .click();
  const plans = await asked(page, "publish_gallery_plan");
  expect(plans.at(-1)?.entries).toEqual([
    { index: 1 },
    { index: 0 },
    { source: "X:/chosen.png" },
  ]);
  await expect(
    page.getByText("Original: 2,000,000 bytes. Copy to send: 400,000 bytes."),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open copy.jpg", exact: true })
    .click();
  const picture = page.getByRole("dialog", { name: "copy.jpg", exact: true });
  await expect(picture).toBeVisible();
  await expect(picture.getByText(/1970/)).toHaveCount(0);
  await picture
    .getByRole("button", { name: "Show in folder", exact: true })
    .click();
  expect(await asked(page, "show_game_file")).toHaveLength(1);
  await picture.getByRole("button", { name: "Close", exact: true }).click();
  await page
    .getByRole("button", { name: "Send pictures only", exact: true })
    .click();
  expect(await asked(page, "publish_gallery_send")).toEqual([]);
  const question = page.getByRole("dialog", {
    name: "Send these gallery pictures?",
  });
  await expect(
    question.getByText(/wanted order of 3 pictures for SampleBase/),
  ).toBeVisible();
  await question.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByText(/Steam accepted the gallery update/),
  ).toBeVisible();
  expect(await asked(page, "publish_gallery_send")).toHaveLength(1);
  expect(await asked(page, "publish_upload")).toEqual([]);
  expect(await asked(page, "game_screenshots")).toHaveLength(2);
  await audit(page);
});

test("a stale gallery can be discarded when its initial reading fails", async ({
  page,
}) => {
  await open(page, false, {
    publish_gallery_read: {
      failure: {
        code: "tool-failed",
        detail:
          "The Workshop item number changed. Discard the gallery plan and read the new item first.",
      },
    },
    publish_gallery_discard: {
      result: {
        itemId: "3900000009",
        base: null,
        wanted: null,
        hasChanges: false,
      },
    },
  });
  await page.keyboard.press("Shift+W");
  await page.getByRole("tab", { name: "Gallery", exact: true }).click();
  await expect(
    page.getByText(/The Workshop item number changed/),
  ).toBeAttached();
  const discard = page.getByRole("button", {
    name: "Discard the gallery plan",
    exact: true,
  });
  await expect(discard).toBeEnabled();
  await discard.click();
  await page
    .getByRole("dialog", { name: "Discard this gallery plan?" })
    .getByRole("button", { name: "Continue", exact: true })
    .click();
  await expect(
    page.getByText(/Read the gallery from Steam first/),
  ).toBeVisible();
  expect(await asked(page, "publish_gallery_discard")).toHaveLength(1);
  expect(await asked(page, "publish_gallery_send")).toEqual([]);
});

test("Look again never takes words typed in a mod's page, and reads the page when there are none (0.217.0)", async ({
  page,
}) => {
  await open(page);
  await live(page);
  await page.reload();
  // A key pressed before the page listens is lost, and the page stays on Home.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Shift+W");
  const words = page.getByRole("textbox", {
    name: "The page, in Steam's BBCode",
  });
  const lookAgain = page.getByRole("button", {
    name: "Look again",
    exact: true,
  });
  await expect(words).toHaveValue(/What it does/);

  await words.fill("Words of my own");
  await answer(page, { publish_page_text: { ...pageText, text: "Theirs" } });
  await lookAgain.click();
  await expect(
    page.getByText("This text was not read again, so your unsaved changes"),
  ).toBeVisible();
  await expect(lookAgain).toBeEnabled();
  await expect(words).toHaveValue("Words of my own");
  expect((await askedWith(page, "publish_read")).at(-1)).toMatchObject({
    fresh: true,
  });

  await words.fill(pageText.text);
  await lookAgain.click();
  await expect(words).toHaveValue("Theirs");
});

const bbcode = (page: Page) =>
  page.getByRole("textbox", { name: "The page, in Steam's BBCode" });

test("a page not saved stands in its editor after a power cut (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await live(page);
  await remembers(page);
  await page.keyboard.press("Shift+W");
  await bbcode(page).fill("Words of my own");
  await comeBack(page);
  await expect(bbcode(page)).toHaveValue("Words of my own");
  await page
    .getByRole("button", { name: "Undo", exact: false })
    .first()
    .click();
  await expect(bbcode(page)).toHaveValue(pageText.text);
  expect(await halfWritten(page)).toEqual({});
});

test("a page whose file changed since is not written over: both are kept until the person says (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await live(page);
  await remembers(page);
  await page.keyboard.press("Shift+W");
  await bbcode(page).fill("Words of my own");
  // The file is another one by the time the window is back.
  await page.addInitScript(
    (theirs) => (window.host.now.publish_page_text = theirs),
    { ...pageText, text: "Theirs" },
  );
  await comeBack(page);
  const since = page.getByRole("region", {
    name: "Your unsaved changes from before",
  });
  await expect(since).toBeVisible();
  await expect(bbcode(page)).toHaveValue("Theirs");
  await audit(page);
  await comeBack(page);
  await expect(since).toBeVisible();
  // What is typed meanwhile is kept beside it.
  await bbcode(page).fill("Theirs, and mine");
  expect(Object.values(await halfWritten(page)).sort()).toEqual([
    "Theirs, and mine",
    "Words of my own",
  ]);
  await since.getByRole("button", { name: "Put my changes in" }).click();
  await expect(bbcode(page)).toHaveValue("Words of my own");
  await since.getByRole("button", { name: "Let my changes go" }).click();
  await since.getByRole("button", { name: "Yes, let it go" }).click();
  await expect(since).toHaveCount(0);
  expect(Object.values(await halfWritten(page))).toEqual(["Words of my own"]);
});

test("a gallery's order not prepared is back after a power cut, and names a picture to choose again (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await page.keyboard.press("Shift+W");
  await page.getByRole("tab", { name: "Gallery", exact: true }).click();
  await page
    .getByRole("button", { name: "Move up: picture 2", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Choose a file…", exact: true })
    .click();
  await expect(page.locator(".gallery-order li")).toHaveCount(3);
  await comeBack(page);
  await expect(page.locator(".gallery-order li")).toHaveCount(3);
  await expect(page.getByText(/^Your order is back/)).toContainText(
    "X:/chosen.png",
  );
  expect(Object.keys(await halfWritten(page))).toHaveLength(1);
});

test("a card list not saved, and what a picture should show, are back after a power cut (0.248.0)", async ({
  page,
}) => {
  const tile = { label: "Hut", line: "", card: "features", index: 0 };
  const pictures = {
    list: "workshop/SampleBase/cards.json",
    check: {
      ok: true,
      lists: [],
      totals: {
        pictures: 1,
        stale: 0,
        emptyTiles: 1,
        typedFigures: 0,
        untrackedWords: 0,
      },
    },
    gaps: {
      list: "workshop/SampleBase/cards.json",
      settings: "config/night.json",
      nextNight: 2,
      nextFile: "night-2.json",
      tiles: [
        {
          ...tile,
          state: "gap",
          request: null,
          entry: null,
          subject: null,
          shipsAs: null,
          tries: 0,
          references: [],
        },
      ],
      counts: { gap: 1, waiting: 0, tried: 0, declined: 0, arrived: 0 },
    },
  };
  const spec = {
    cards: [{ name: "features", layout: "grid", headline: "What it adds" }],
  };
  await open(page, false, {
    publish_pictures_read: { result: pictures },
    publish_pictures_list: { result: { list: pictures.list, spec } },
    publish_pictures_offered: {
      result: { pictures: [], folders: [], cut: false },
    },
  });
  await remembers(page);
  await page.keyboard.press("Shift+W");
  await page.getByRole("tab", { name: "Pictures", exact: true }).click();
  const seen = page.getByLabel("What is seen in Hut");
  await seen.fill("A small white hut above the waves");
  await comeBack(page);
  await expect(seen).toHaveValue("A small white hut above the waves");
  await page.getByRole("button", { name: "Edit the cards" }).click();
  const headline = page.getByLabel("Headline", { exact: true });
  await headline.fill("What it brings");
  // The form is open again by itself, since changes to it wait.
  await comeBack(page);
  await expect(headline).toHaveValue("What it brings");
  expect(Object.keys(await halfWritten(page))).toHaveLength(2);
  await page.getByRole("button", { name: "Undo changes" }).click();
  await expect(headline).toHaveValue("What it adds");
  await expect
    .poll(async () => Object.values(await halfWritten(page)))
    .toEqual(["A small white hut above the waves"]);
});
