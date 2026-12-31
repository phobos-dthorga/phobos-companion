import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";

const CONTROL_MIN_PX = 44;

const sampleSettings = {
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

async function open(page: Page, saved: unknown = null) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    settings_list: { result: sampleSettings },
    read_shortcuts: { result: saved },
    save_shortcuts: {
      result: { format: 1, enabled: true, keys: { "page.settings": "#" } },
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

const settingsHeading = (page: Page) =>
  page.getByRole("heading", {
    level: 1,
    name: "Where the tools keep and find things",
  });

test.describe("Keyboard shortcuts", () => {
  test("a number goes to its page, and ? lists every shortcut", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("s");
    await expect(settingsHeading(page)).toBeVisible();
    await page.keyboard.press("?");
    const list = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(list).toContainText("Go to Timeline");
    await expect(list).toContainText("7");
    await audit(page);
    await page.keyboard.press("1");
    await expect(settingsHeading(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("never acts while typing in a box", async ({ page }) => {
    await open(page);
    await page.keyboard.press("s");
    await openTab(page, "Folders and files");
    await page.locator("#setting-historyPath .line").click();
    await page
      .getByRole("button", { name: "Type a path for historyPath" })
      .click();
    await page
      .getByLabel("New value for historyPath (a full path)")
      .pressSequentially("D:\\7");
    await expect(settingsHeading(page)).toBeVisible();
  });

  test("changes a key in Settings, and refuses one already taken", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("s");
    await openTab(page, "Look and keys");
    await page
      .getByRole("button", { name: "Change keyboard shortcuts" })
      .click();
    const editor = page.getByRole("dialog", {
      name: "Change keyboard shortcuts",
    });
    await audit(page);
    const small = await editor.evaluate(
      (dialog, min) =>
        [...dialog.querySelectorAll("button")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height < min).length,
      CONTROL_MIN_PX,
    );
    expect(small).toBe(0);
    await editor
      .getByRole("button", { name: "Change the key for: Go to Settings" })
      .click();
    await page.keyboard.press("1");
    await expect(editor.getByRole("status")).toContainText(
      "1 already does: Go to Home.",
    );
    // # is free; S became Mod list's in 0.45.0, Z the code viewer's flick in 0.50.0, ; the tab before in 0.66.0, ` The night's story in 0.237.0, and \ Drive space in 0.247.0.
    await page.keyboard.press("#");
    await expect(editor.getByRole("status")).toContainText(
      "Go to Settings is now #.",
    );
    await editor.getByRole("button", { name: "Close" }).click();
    await page.keyboard.press("1");
    await page.keyboard.press("#");
    await expect(settingsHeading(page)).toBeVisible();
  });

  // 0.66.0: ; and ' step along a page's tabs, Alt + a number jumps, and each tab is a step Back returns from.
  test("steps and jumps along a page's tabs, and Back returns to the tab left", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("s");
    const selected = page.getByRole("tab", { selected: true });
    await expect(selected).toHaveAccessibleName(/^Look and keys/);
    await page.keyboard.press("'");
    await expect(selected).toHaveAccessibleName(/^Games/);
    await page.keyboard.press("Alt+6");
    await expect(selected).toHaveAccessibleName(/^Backups and space/);
    await page.keyboard.press(";");
    await expect(selected).toHaveAccessibleName(/^Going online/);
    await page.keyboard.press(",");
    await expect(selected).toHaveAccessibleName(/^Backups and space/);
    await page.keyboard.press(",");
    await expect(selected).toHaveAccessibleName(/^Games/);
  });

  test("does nothing when the owner turned them off", async ({ page }) => {
    await open(page, { format: 1, enabled: false, keys: {} });
    await page.keyboard.press("s");
    await expect(settingsHeading(page)).toHaveCount(0);
  });
});

// 0.148.0: the easier keys (the owner's choice by card, 6 Dec 2026): Settings switches the set, and a key acts under each.
test.describe("Easier keys", () => {
  async function openKeeping(page: Page, saved: unknown) {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      settings_list: { result: sampleSettings },
      read_shortcuts: { result: null },
      // The host keeps what it is sent; the stand-in answers with the easier set, as the host would.
      save_shortcuts: { result: saved },
    });
    await page.addInitScript(() => {
      const scope = window as unknown as {
        __TAURI_INTERNALS__: {
          invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
        };
        sent: unknown[];
      };
      scope.sent = [];
      const invoke = scope.__TAURI_INTERNALS__.invoke;
      scope.__TAURI_INTERNALS__.invoke = (command, args, options) => {
        if (command === "save_shortcuts") scope.sent.push(args);
        return invoke(command, args, options);
      };
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  const guideHeading = (page: Page) =>
    page.getByRole("heading", {
      level: 1,
      name: "How do I…, and what does it mean?",
    });

  test("switches the set in Settings, and a key acts under each", async ({
    page,
  }) => {
    await openKeeping(page, {
      format: 1,
      enabled: true,
      set: "easier",
      keys: {},
    });
    // Usual keys: Alt + G does nothing, F1 opens the Guide, and its lead names F1.
    await page.keyboard.press("Alt+g");
    await expect(guideHeading(page)).toHaveCount(0);
    await page.keyboard.press("F1");
    await expect(guideHeading(page)).toBeVisible();
    await expect(page.locator("main")).toContainText("Press F1 on any page");

    // The page list's Settings, not the Guide's entry of that name.
    await page
      .getByRole("button", { name: "Settings", exact: true })
      .first()
      .click();
    await openTab(page, "Look and keys");
    const choice = page.getByRole("group", { name: "Keys" });
    await expect(
      choice.getByRole("button", { name: "Usual keys" }),
    ).toHaveAttribute("aria-pressed", "true");
    await audit(page);
    await choice.getByRole("button", { name: "Easier keys" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Easier keys are in use" }),
    ).toBeVisible();
    await expect(
      choice.getByRole("button", { name: "Easier keys" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      await page.evaluate(
        () => (window as unknown as { sent: unknown[] }).sent,
      ),
    ).toEqual([
      { shortcuts: { format: 1, enabled: true, set: "easier", keys: {} } },
    ]);
    await audit(page);

    // The ? list shows the set in use and its keys.
    await page.keyboard.press("?");
    const list = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(list).toContainText("Easier keys are in use");
    await expect(list).toContainText("Alt + G");
    await audit(page);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Easier keys: F1 does nothing, Alt + G opens the Guide, and its lead names the key in use.
    await page.keyboard.press("F1");
    await expect(guideHeading(page)).toHaveCount(0);
    await page.keyboard.press("Alt+g");
    await expect(guideHeading(page)).toBeVisible();
    await expect(page.locator("main")).toContainText(
      "Press Alt + G on any page",
    );
  });
});
