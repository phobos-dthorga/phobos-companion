import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";

/** Open in your editor and Your code editor (0.147.0), with an invented repository's place. */

/** Keeps every request of these commands the window sends, for `sent`. Called after `mockHost`, before the page opens. */
async function keepSent(page: Page, commands: string[]) {
  await page.addInitScript((kept) => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
      };
      sent: { command: string; args: unknown }[];
    };
    scope.sent = [];
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    scope.__TAURI_INTERNALS__.invoke = (command, args, options) => {
      if (kept.includes(command)) scope.sent.push({ command, args });
      return invoke(command, args, options);
    };
  }, commands);
}

async function sent(page: Page) {
  return page.evaluate(
    () =>
      (window as unknown as { sent: { command: string; args: unknown }[] })
        .sent,
  );
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

const guards = {
  available: true,
  data: {
    repository: "first-mods",
    files: 4,
    guards: [
      {
        id: "one-cache",
        rule: "A cache emptied every tick goes through the shared cache.",
        use: "Sample.TickCache",
        pattern: "Dictionary",
        files: ["src/**/*.cs"],
        strings: false,
        except: [],
        new: 1,
        excused: 0,
      },
    ],
    new: [
      {
        guard: "one-cache",
        path: "src/Boats/Sails.cs",
        line: 42,
        text: "static Dictionary<int, int> sailCache = new();",
        rule: "A cache emptied every tick goes through the shared cache.",
        use: "Sample.TickCache",
      },
    ],
    excused: [],
    stale: [],
    unread: [],
    waiting: 1,
  },
};

test("Settings chooses the editor, and says which is in use", async ({
  page,
}) => {
  const zed = {
    id: "zed",
    label: "Zed",
    found: null,
    goesToLine: true,
    system: false,
  };
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    editors_status: {
      result: {
        editors: [
          {
            id: "vscode",
            label: "Visual Studio Code",
            found: "C:/Sample/Code.exe",
            goesToLine: true,
            system: false,
          },
          zed,
          {
            id: "system",
            label: "Your system's own choice",
            found: "",
            goesToLine: false,
            system: true,
          },
        ],
        chosen: null,
        inUse: "vscode",
      },
    },
    choose_editor: {
      result: {
        editors: [
          {
            id: "vscode",
            label: "Visual Studio Code",
            found: "C:/Sample/Code.exe",
            goesToLine: true,
            system: false,
          },
          {
            id: "system",
            label: "Your system's own choice",
            found: "",
            goesToLine: false,
            system: true,
          },
        ],
        chosen: "system",
        inUse: "system",
      },
    },
  });
  await keepSent(page, ["choose_editor"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await openTab(page, "Setup");
  const panel = page.locator("#settings-editor");
  await expect(panel).toContainText("In use now: Visual Studio Code.");
  // 0.189.0: an editor not on this computer is no button, only a name under one folded line.
  await expect(panel.getByRole("button", { name: /^Zed/ })).toHaveCount(0);
  await panel.getByText("Not on this computer (1)").click();
  await expect(panel).toContainText("Zed");
  await expect(
    panel.getByRole("button", { name: "Look again", exact: true }),
  ).toHaveCount(1);
  await audit(page);
  await panel
    .getByRole("button", { name: /^Your system's own choice/ })
    .click();
  await expect(panel).toContainText(
    "Kept: files open in Your system's own choice.",
  );
  expect(await sent(page)).toEqual([
    { command: "choose_editor", args: { editor: "system" } },
  ]);
});

test("Open in your editor sends the file and line, and says where it went", async ({
  page,
}) => {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    code_guards: { result: guards },
    code_repeats: { failure: { code: "refused", detail: "not in this test" } },
    open_in_editor: {
      result: {
        editor: "vscode",
        label: "Visual Studio Code",
        atLine: true,
        line: 42,
      },
    },
  });
  await keepSent(page, ["open_in_editor"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Code health", exact: true }).click();
  await openTab(page, "Code guards");
  await page
    .getByRole("button", { name: "Open in your editor: Sails.cs, line 42" })
    .click();
  await expect(page.locator("main")).toContainText(
    "Opened in Visual Studio Code at line 42.",
  );
  expect(await sent(page)).toEqual([
    {
      command: "open_in_editor",
      args: {
        game: "first",
        repository: "first-mods",
        file: "src/Boats/Sails.cs",
        line: 42,
        column: null,
      },
    },
  ]);
  await audit(page);
});

test("An editor's request to open a place goes there and brings the window forward", async ({
  page,
}) => {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    // The request comes a moment after the window starts, as the add-on's would.
    watch_editors: {
      result: null,
      pauseMs: 600,
      events: [
        { kind: "following", place: null },
        { kind: "open", address: "dthorga://settings" },
        { kind: "open", address: "dthorga://nowhere/first" },
      ],
    },
  });
  await keepSent(page, ["editor_come_forward"]);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Where the tools keep and find things",
  );
  // The second request, to a place the window does not know, is not opened and does not come forward.
  // The stand-in sends its three messages 600 ms apart; wait for all of them.
  await page.waitForTimeout(2_000);
  expect(await sent(page)).toEqual([
    { command: "editor_come_forward", args: {} },
  ]);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Where the tools keep and find things",
  );
  await audit(page);
});
