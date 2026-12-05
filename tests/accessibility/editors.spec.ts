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
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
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
  await openTab(page, "Look and keys");
  const panel = page.locator("#settings-editor");
  await expect(panel).toContainText("In use now: Visual Studio Code.");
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
