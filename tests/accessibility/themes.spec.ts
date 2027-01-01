import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { healthyKit, mockHost, openTab, sampleHome } from "./host";
import { comeBack, halfWritten, remembers } from "./remembering";

/** Themes (0.33.0): the Companion's own three, read from their files, as the host would offer them. */
const own = (file: string) =>
  JSON.parse(readFileSync(`themes/${file}.json`, "utf-8"));
const house = own("house-dthorga");
const phobos = own("phobos-dthorga");
const high = own("high-contrast");

const status = (active: typeof house) => ({
  chosen: active.id,
  active,
  themes: [house, phobos, high].map((theme) => ({ theme, built_in: true })),
  unreadable: [],
  fell_back: null,
  turning: turning("never"),
});

/** How the changing by itself stands (0.254.0): High contrast is the one not ticked, as the host starts it. */
function turning(when: string, ticked = [house.id, phobos.id]) {
  return { when, turns_at: 4, ticked, enough: ticked.length >= 2 };
}

async function open(page: Page, more: Record<string, unknown> = {}) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    settings_list: {
      result: {
        central_file: "C:\\Sample\\settings.json",
        central_exists: false,
        settings: [],
      },
    },
    records_status: {
      result: {
        folder: null,
        folderExists: false,
        records: [],
        copies: [],
        newest: null,
        ageDays: null,
        staleDays: 7,
        stale: true,
      },
    },
    records_automatic: { result: null },
    cleanup_list: {
      result: { groups: [], bytes: 0, daemons: 0, notes: [] },
    },
    theme_status: { result: status(house) },
    choose_theme: { result: status(phobos) },
    import_theme: { result: { status: status(house), file: null } },
    ...more,
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await openTab(page, "Look and keys");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

/** A picture to look at, where THEME_PICTURES names a folder. */
async function picture(page: Page, name: string) {
  const folder = process.env.THEME_PICTURES;
  if (folder)
    await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}

const canvas = (page: Page) =>
  page.evaluate(() =>
    document.documentElement.style.getPropertyValue("--colour-canvas"),
  );

test.describe("Appearance", () => {
  test("offers the three themes, and Use this changes the window at once", async ({
    page,
  }) => {
    await open(page);
    const panel = page.getByRole("region", { name: "Appearance" });
    const cards = panel.getByRole("list", { name: "Themes on offer" });
    await expect(cards.getByRole("listitem")).toHaveCount(3);
    await expect(
      panel.getByRole("button", { name: "Use this theme: House D'thorga" }),
    ).toHaveAttribute("aria-pressed", "true");
    await audit(page);
    await panel
      .getByRole("button", { name: "Use this theme: Phobos D'thorga" })
      .click();
    await expect(panel.getByRole("status")).toContainText(
      "Phobos D'thorga is in use now.",
    );
    expect((await canvas(page)).toUpperCase()).toBe("#1A0609");
    await audit(page);
  });

  test("text size: 200% doubles the words, is kept for the next start, and nothing runs off the side (0.168.0)", async ({
    page,
  }) => {
    await open(page);
    const panel = page.getByRole("region", { name: "Appearance" });
    const sizes = panel.getByRole("group", { name: "Text size" });
    await expect(sizes.getByRole("button", { name: "100%" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await sizes.getByRole("button", { name: "200%" }).click();
    await expect(panel.getByRole("status")).toContainText(
      "Words are drawn at 200% from now on.",
    );
    const rootPx = () =>
      page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).fontSize),
      );
    expect(await rootPx()).toBe(32);
    const overflow = () =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
    expect(await overflow()).toBeLessThanOrEqual(0);
    await audit(page);
    await page.reload();
    expect(await rootPx()).toBe(32);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await openTab(page, "Look and keys");
    await expect(
      page
        .getByRole("group", { name: "Text size" })
        .getByRole("button", { name: "200%" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page
      .getByRole("group", { name: "Text size" })
      .getByRole("button", { name: "100%" })
      .click();
    expect(await rootPx()).toBe(16);
  });

  test("a closed Open dialog changes nothing, and says so", async ({
    page,
  }) => {
    await open(page);
    const panel = page.getByRole("region", { name: "Appearance" });
    await panel.getByRole("button", { name: "Bring in a theme file…" }).click();
    await expect(panel.getByRole("status")).toContainText(
      "The dialog was closed without choosing a file",
    );
  });

  test("code colours: VS Code's themes on this computer are listed, one is brought in, and the sample takes its colours (0.77.0)", async ({
    page,
  }) => {
    const modern = {
      id: "dark-modern",
      name: "Dark Modern",
      plain: "#CCCCCC",
      rules: [
        { scope: ["keyword.control"], foreground: "#C586C0" },
        { scope: ["entity.name.function"], foreground: "#DCDCAA" },
      ],
      replaced: 26,
      notes: [
        "It builds on dark_plus.json and dark_vs.json, read from the same folder.",
      ],
    };
    const kept = {
      chosen: "dark-modern",
      sets: [
        {
          id: "dark-modern",
          name: "Dark Modern",
          from: "dark_modern.json",
          kind: "dark",
          rules: 65,
        },
      ],
      active: modern,
      unreadable: [],
      fell_back: null,
    };
    await open(page, {
      vscode_themes: {
        result: [
          {
            label: "Dark Modern",
            extension: "Default Themes",
            kind: "dark",
            file: "C:\\Sample\\VS Code\\themes\\dark_modern.json",
          },
          {
            label: "Light Modern",
            extension: "Default Themes",
            kind: "light",
            file: "C:\\Sample\\VS Code\\themes\\light_modern.json",
          },
        ],
      },
      bring_in_vscode_theme: {
        result: {
          status: kept,
          file: "C:\\Sample\\VS Code\\themes\\dark_modern.json",
        },
      },
      choose_code_colours: {
        result: { ...kept, chosen: "theme", active: null },
      },
    });
    const panel = page.getByRole("region", {
      name: "Code colours",
      exact: true,
    });
    await expect(
      panel.getByRole("button", {
        name: "Use these code colours: This theme's own",
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await panel
      .getByRole("button", { name: "Find VS Code's themes on this computer" })
      .click();
    const found = panel.getByRole("list", {
      name: "VS Code's themes on this computer",
    });
    await expect(found).toContainText("Default Themes, a light theme");
    await audit(page);
    await found
      .getByRole("button", { name: "Bring in Dark Modern's code colours" })
      .click();
    await expect(panel.getByRole("status")).toContainText(
      "Dark Modern's code colours are kept and in use now.",
    );
    await expect(panel).toContainText(
      "26 of Dark Modern's colours can't be read on this theme",
    );
    await expect(panel).toContainText(
      "From dark_modern.json, a dark theme, 65 colour rules",
    );
    const sample = panel.getByRole("region", {
      name: "A few lines of code in the code colours in use",
    });
    await expect(
      sample.locator('span[style="color:#C586C0"]').first(),
    ).toHaveText("if");
    await audit(page);
    await panel
      .getByRole("button", { name: "Use these code colours: This theme's own" })
      .click();
    await expect(sample.locator(".tok-flow").first()).toHaveText("if");
  });

  test("making a theme: each pair that cannot be read is named, and Keep waits until all can", async ({
    page,
  }) => {
    const mine = {
      ...house,
      id: "house-d-thorga-mine",
      name: "House D'thorga, mine",
      colours: { ...house.colours, accent: "#FFC266" },
    };
    await open(page, {
      keep_theme: {
        result: {
          ...status(mine),
          themes: [...status(house).themes, { theme: mine, built_in: false }],
        },
      },
    });
    const panel = page.getByRole("region", { name: "Appearance" });
    // 0.189.0: a card's other moves fold under More, and only one card's at a time.
    await expect(
      panel.getByRole("button", {
        name: "Make your own from this theme: House D'thorga",
      }),
    ).toHaveCount(0);
    await panel
      .getByRole("button", { name: "More for House D'thorga" })
      .click();
    await panel
      .getByRole("button", {
        name: "Make your own from this theme: House D'thorga",
      })
      .click();
    const maker = panel.getByRole("region", {
      name: "Make your own theme, starting from House D'thorga",
    });
    await expect(maker.getByLabel("Its name")).toHaveValue(
      "House D'thorga, mine",
    );
    await expect(maker).toContainText("Every colour can be read.");
    await audit(page);

    const quieter = maker.getByLabel("Quieter words", { exact: true });
    await quieter.fill("#333333");
    await expect(maker).toContainText("cannot be read well enough");
    await expect(maker).toContainText("Quieter words on Background");
    await expect(
      maker.getByRole("button", { name: "Keep and use" }),
    ).toBeDisabled();
    await expect(
      maker.getByRole("button", { name: "Save as a file…" }),
    ).toBeEnabled();

    await quieter.fill("#D4C4DC");
    await maker.getByLabel("Accent and focus", { exact: true }).fill("FFC266");
    await expect(maker).toContainText("Every colour can be read.");
    await maker.getByRole("button", { name: "Keep and use" }).click();
    await expect(panel.getByRole("status")).toContainText(
      "House D'thorga, mine is kept and in use now.",
    );
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue("--colour-accent"),
      ),
    ).toBe("#FFC266");
    await panel
      .getByRole("button", { name: "More for House D'thorga, mine" })
      .click();
    await expect(
      panel.getByRole("button", { name: "Remove House D'thorga, mine" }),
    ).toBeVisible();
  });
});

test.describe("a theme that changes by itself (0.254.0)", () => {
  const daily = { ...status(house), turning: turning("day") };
  const next = { ...status(phobos), turning: turning("day") };
  const asked = (page: Page, command: string) =>
    page.evaluate(
      (name) =>
        (window as unknown as { askedWith: Record<string, unknown> }).askedWith[
          name
        ],
      command,
    );

  test("Each day is chosen with the hour it starts at, and the status bar names the theme from then on", async ({
    page,
  }) => {
    await open(page, { choose_theme_turning: { result: daily } });
    const panel = page.getByRole("region", { name: "Appearance" });
    const whens = panel.getByRole("group", { name: "Change by itself" });
    await expect(whens.getByRole("button", { name: "Never" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("button", { name: /^Today: / })).toHaveCount(0);
    await expect(
      panel.getByRole("checkbox", {
        name: "May come by itself: High contrast",
      }),
    ).not.toBeChecked();
    await whens.getByRole("button", { name: "Each day" }).click();
    await expect(panel.getByRole("status")).toContainText(
      "Today keeps this one.",
    );
    expect(await asked(page, "choose_theme_turning")).toEqual({
      when: "day",
      turnsAt: 4,
    });
    await panel
      .getByRole("group", { name: "A new day starts at" })
      .getByRole("button", { name: "Noon" })
      .click();
    await expect
      .poll(() => asked(page, "choose_theme_turning"))
      .toEqual({ when: "day", turnsAt: 12 });
    await expect(
      page.getByRole("button", { name: "Today: House D'thorga" }),
    ).toBeVisible();
    await audit(page);
    await picture(page, "turning-day");
  });

  test("the first look of a new day changes it on any page, and the next start waits for the host", async ({
    page,
  }) => {
    await open(page, {
      theme_status: { result: daily },
      look_at_theme: { result: next },
    });
    await page.getByRole("button", { name: "Home", exact: true }).click();
    expect((await canvas(page)).toUpperCase()).not.toBe("#1A0609");
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    const today = page.getByRole("button", { name: "Today: Phobos D'thorga" });
    await expect(today).toBeVisible();
    expect((await canvas(page)).toUpperCase()).toBe("#1A0609");
    expect(await asked(page, "look_at_theme")).toEqual({ opening: false });
    await today.click();
    await expect(
      page.getByRole("region", { name: "Appearance" }),
    ).toBeVisible();
    await page.reload();
    await expect(today).toBeVisible();
    expect(await asked(page, "look_at_theme")).toEqual({ opening: true });
  });

  test("Surprise me takes another, a tick is kept, and Keep puts the focus on Never", async ({
    page,
  }) => {
    await open(page, {
      theme_status: { result: daily },
      look_at_theme: { result: daily },
      surprise_theme: { result: next },
      tick_theme: {
        result: { ...next, turning: turning("day", [phobos.id]) },
      },
      choose_theme_turning: {
        result: { ...next, turning: turning("never", [phobos.id]) },
      },
    });
    const panel = page.getByRole("region", { name: "Appearance" });
    await panel.getByRole("button", { name: "Surprise me" }).click();
    await expect(panel.getByRole("status")).toContainText(
      "Phobos D'thorga is in use now.",
    );
    await panel
      .getByRole("checkbox", { name: "May come by itself: House D'thorga" })
      .click();
    expect(await asked(page, "tick_theme")).toEqual({
      id: house.id,
      on: false,
    });
    await expect(panel).toContainText("Tick two themes or more below");
    await expect(
      panel.getByRole("button", { name: "Surprise me" }),
    ).toBeDisabled();
    await audit(page);
    await panel.getByRole("button", { name: "Keep Phobos D'thorga" }).click();
    await expect(
      panel
        .getByRole("group", { name: "Change by itself" })
        .getByRole("button", { name: "Never" }),
    ).toBeFocused();
    await expect(page.getByRole("button", { name: /^Today: / })).toHaveCount(0);
  });
});

test("a theme half made opens again in its maker after a power cut, and Cancel lets it go (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const panel = page.getByRole("region", { name: "Appearance" });
  await panel.getByRole("button", { name: "More for House D'thorga" }).click();
  await panel
    .getByRole("button", {
      name: "Make your own from this theme: House D'thorga",
    })
    .click();
  const words = panel.getByLabel("Quieter words", { exact: true });
  const as = await words.inputValue();
  expect(await halfWritten(page)).toEqual({});
  await words.fill("#E4D4EC");
  await comeBack(page);
  await expect(words).toHaveValue("#E4D4EC");
  expect(as).not.toBe("#E4D4EC");
  await panel.getByRole("button", { name: "Cancel" }).click();
  await expect(words).toHaveCount(0);
  expect(await halfWritten(page)).toEqual({});
});
