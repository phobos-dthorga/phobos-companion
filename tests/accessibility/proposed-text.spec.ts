import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** Ask a session changes things (0.225.0; phobos-rimworld's cg-s6), on the Publish page's own editor. Everything here is invented. */

const TEXT = "[h1]Sample Base[/h1]\nWhat it does.\nWhat it does, again.\n";
const SHORTER = "[h1]Sample Base[/h1]\nWhat it does.\n";

const publishing = {
  uploads: true,
  steamBack: true,
  repositories: [
    {
      repository: "first-mods",
      status: {
        game: "Sample",
        appId: "100",
        mods: [
          {
            mod: "SampleBase",
            version: "1.1.0",
            itemId: "3900000001",
            operation: "update",
            package: "ready",
            blockers: [],
            requires: [],
          },
        ],
      },
      pending: {
        mods: [
          {
            mod: "SampleBase",
            version: "1.1.0",
            itemId: "3900000001",
            uploadedVersion: "1.0.0",
            uploadedVisibility: "private",
            needsUpload: true,
          },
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
  receipts: [],
  reminders: [],
  title: "Sample Base",
  version: "1.1.0",
  tags: ["Mod"],
  operation: "update",
  blockers: [],
  requiredItems: [],
  changeNote: "[h1]Sample Base 1.1.0[/h1]\n",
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
  text: TEXT,
  title: "Sample Base",
  version: "1.1.0",
  bytes: 63,
  budget: 7500,
  problems: [],
  pictures: [],
  fingerprint: "0123456789abcdef",
  files: ["workshop/SampleBase/page.bbcode", "workshop/SampleBase/cards.json"],
};

const ai = {
  services: [],
  chosen: "ollama",
  length: "short",
  tools: false,
  onlineOn: false,
  keyStore: null,
  ready: true,
  month: {
    month: "2026-12",
    answers: 0,
    inputTokens: 0,
    outputTokens: 0,
    spent: 0,
  },
};

const said = (text: string, stop = "finished") => ({
  result: {
    step: "answered",
    answer: {
      text,
      stop,
      problem: null,
      inputTokens: 10,
      outputTokens: 10,
    },
    calls: [],
    toolsUnavailable: false,
  },
});
const proposing = (text: string) =>
  `Took the repeated line out.\n-----BEGIN NEW TEXT-----\n${text}-----END NEW TEXT-----`;

const chat = (notes: boolean) => ({
  result: {
    on: true,
    chosen: "claude",
    agents: [
      { id: "claude", name: "Claude (Claude Agent)", found: true, get: "" },
    ],
    running: null,
    commands: "ask",
    notes,
  },
});

type Sent = { command: string; args: Record<string, unknown> };

async function open(page: Page, more: Record<string, unknown> = {}) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    ai_status: { result: ai },
    publish_read: { result: publishing },
    publish_show: { result: card },
    publish_page_text: { result: pageText },
    publish_check_page: { result: pageText },
    publish_save_page: {
      result: {
        ok: true,
        refusal: null,
        data: { fingerprint: "fedcba9876543210" },
      },
    },
    ai_prepare_proposal: {
      result: {
        id: 3,
        what: "propose-text",
        service: "Ollama",
        model: "sample-model:8b",
        local: true,
        kind: "local",
        charged: false,
        tools: false,
        instruction: "You help a person change one text.",
        text: "What I want: shorter",
        characters: 20,
      },
    },
    ai_send: said(proposing(SHORTER)),
    save_screen_note: {
      result: {
        id: "20261227-101500",
        folder: "C:/Sample/screen-notes/20261227-101500",
      },
    },
    note_session_way: {
      result: {
        state: "ready",
        panel: "Claude Code",
        editor: "Visual Studio Code",
      },
    },
    note_session_start: {
      result: {
        state: "ready",
        panel: "Claude Code",
        editor: "Visual Studio Code",
      },
    },
    ...more,
  } as Parameters<typeof mockHost>[1]);
  await page.addInitScript(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
      };
      sent: { command: string; args: unknown }[];
    };
    scope.sent = [];
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    scope.__TAURI_INTERNALS__.invoke = (command, args, options) => {
      const note = (options as { headers?: Record<string, string> } | undefined)
        ?.headers?.["x-screen-note"];
      scope.sent.push({
        command,
        args: note
          ? JSON.parse(decodeURIComponent(note))
          : args && !(args instanceof Uint8Array)
            ? JSON.parse(JSON.stringify(args))
            : {},
      });
      return invoke(command, args, options);
    };
  });
  await page.goto("/");
  await page.keyboard.press("Shift+W");
  await expect(source(page)).toHaveValue(TEXT);
}

const source = (page: Page) =>
  page.getByRole("textbox", { name: "The page, in Steam's BBCode" });

async function sent(page: Page, command: string) {
  const all = await page.evaluate(
    () => (window as unknown as { sent: Sent[] }).sent,
  );
  return all.filter((each) => each.command === command).map((e) => e.args);
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

async function ask(page: Page) {
  await page
    .getByRole("button", {
      name: "Ask a session about The Workshop page of Sample Base",
    })
    .click();
  return page.getByRole("dialog", {
    name: "A question about The Workshop page of Sample Base",
  });
}

async function propose(page: Page) {
  const dialog = await ask(page);
  await dialog.getByRole("button", { name: "Ask for a new text" }).click();
  await dialog.getByRole("button", { name: "Send", exact: true }).click();
  return dialog;
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`A text being edited, ${name}`, () => {
    test.use({ viewport });

    test("the AI's new text shows line by line, goes into the editor unsaved, and the person's own can come back", async ({
      page,
    }) => {
      await open(page);
      const dialog = await propose(page);
      await expect(dialog).toHaveCount(0);
      const proposed = page.getByRole("region", { name: "Proposed text" });
      await expect(proposed).toContainText("Took the repeated line out.");
      await expect(proposed).toContainText("0 lines added, one removed.");
      await expect(proposed.getByRole("listitem")).toContainText([
        "What it does.",
        "What it does, again.",
      ]);
      await expect(source(page)).toHaveValue(TEXT);
      await audit(page);
      const asked = (await sent(page, "ai_prepare_proposal"))[0] as {
        question: { editing: Record<string, unknown> };
      };
      expect(asked.question.editing).toEqual({
        name: "The Workshop page of Sample Base",
        source: TEXT,
        unsaved: false,
        cut: false,
      });

      await proposed.getByRole("button", { name: "Use this text" }).click();
      await expect(proposed).toHaveCount(0);
      await expect(source(page)).toHaveValue(SHORTER);
      await expect(
        page.getByText("The new text is in the editor, not saved."),
      ).toBeVisible();
      expect(await sent(page, "publish_save_page")).toEqual([]);
      await page.getByRole("button", { name: "Go back to my text" }).click();
      await expect(source(page)).toHaveValue(TEXT);
    });

    test("a note can let a session change the page's files, and opens in Claude Code's panel", async ({
      page,
    }) => {
      await open(page);
      await source(page).fill("Words of my own");
      const dialog = await ask(page);
      await expect(dialog).toContainText(
        "with your changes that are not saved yet",
      );
      const tick = dialog.getByRole("checkbox", {
        name: /A session may change these files in first-mods/,
      });
      await expect(tick).not.toBeChecked();
      await tick.check();
      await audit(page);
      await dialog.getByRole("button", { name: "Save the note" }).click();
      const start = page.getByRole("button", {
        name: "Open in Visual Studio Code",
      });
      await expect(start).toBeEnabled();
      await audit(page);
      const note = (await sent(page, "save_screen_note"))[0];
      expect(note.mayChange).toEqual({
        repository: "first-mods",
        files: pageText.files,
      });
      expect(note.editing).toMatchObject({
        source: "Words of my own",
        unsaved: true,
      });
      await start.click();
      await expect(
        page.getByText(
          "Opened in Visual Studio Code, with the note filled in.",
        ),
      ).toBeVisible();
      expect(await sent(page, "note_session_start")).toEqual([
        { id: "20261227-101500" },
      ]);
    });
  });
}

test("the keys use or leave a proposed text, and a save names the file it read", async ({
  page,
}) => {
  await open(page);
  await propose(page);
  const proposed = page.getByRole("region", { name: "Proposed text" });
  await expect(proposed).toBeVisible();
  await page.keyboard.press("n");
  await expect(proposed).toHaveCount(0);
  await expect(source(page)).toHaveValue(TEXT);
  await propose(page);
  await expect(proposed).toBeVisible();
  await page.keyboard.press("y");
  await expect(source(page)).toHaveValue(SHORTER);
  await page.getByRole("button", { name: "Save the page" }).click();
  await expect(page.getByText("Saved. Commit the page")).toBeVisible();
  expect((await sent(page, "publish_save_page"))[0]).toMatchObject({
    text: SHORTER,
    expect: "0123456789abcdef",
  });
  // The next save is held to the file as this one left it.
  await source(page).fill("Again");
  await page.getByRole("button", { name: "Save the page" }).click();
  await expect
    .poll(async () => (await sent(page, "publish_save_page")).at(-1)?.expect)
    .toBe("fedcba9876543210");
});

test("nothing is proposed from an answer that ended early, or that changes nothing", async ({
  page,
}) => {
  await open(page, {
    ai_send: said("Shorter.\n-----BEGIN NEW TEXT-----\n[h1]Sam", "cut"),
  });
  const dialog = await propose(page);
  await expect(dialog).toContainText("none of it is used");
  await expect(page.getByRole("region", { name: "Proposed text" })).toHaveCount(
    0,
  );
});

test("an answer that changes nothing says so", async ({ page }) => {
  await open(page, { ai_send: said(proposing(TEXT)) });
  const dialog = await propose(page);
  await expect(dialog).toContainText("The AI proposed no change.");
});

test("where Claude Code is missing the button stays, greyed, and says what it needs; Chat shows only once switched on", async ({
  page,
}) => {
  await open(page, {
    chat_status: chat(false),
    note_session_way: {
      result: {
        state: "no-panel",
        panel: "Claude Code",
        editor: "Visual Studio Code",
      },
    },
  });
  const dialog = await ask(page);
  await dialog.getByRole("button", { name: "Save the note" }).click();
  await expect(
    page.getByRole("button", { name: "Open in Visual Studio Code" }),
  ).toBeDisabled();
  await expect(
    page.getByText("Needs Claude Code in Visual Studio Code"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Open in Chat" })).toHaveCount(
    0,
  );
  await audit(page);
});

test("a note opened in Chat fills in the message and sends nothing", async ({
  page,
}) => {
  await open(page, {
    chat_status: chat(true),
    chat_end: { result: null },
    chat_start: {
      result: {
        agent: "Claude (Claude Agent)",
        repository: "first-mods",
        kitReports: true,
      },
    },
    note_session_words: {
      result: "The owner left a question, as screen note 20261227-101500.",
    },
  });
  const dialog = await ask(page);
  await dialog.getByRole("button", { name: "Save the note" }).click();
  await page.getByRole("button", { name: "Open in Chat" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Screen note 20261227-101500 is ready to send",
    }),
  ).toBeVisible();
  await expect(page.locator("main:visible")).toContainText(
    "This is not a sandbox",
  );
  await audit(page);
  await page
    .getByRole("button", { name: "Start Claude (Claude Agent)" })
    .click();
  await expect(
    page.getByRole("textbox", { name: /Your message to Claude/ }),
  ).toHaveValue("The owner left a question, as screen note 20261227-101500.");
  expect(await sent(page, "chat_prompt")).toEqual([]);
});
