import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, toPage } from "./host";

/** The Changes page's clutch (0.241.0): a version is an egg, an entry a band of its shell, and the next page a nest further back. */

const CONTROL_MIN_PX = 44;

const SECTIONS = ["Added", "Fixed", "Save compatibility"];

/** An invented changelog, for the audit only: one version not out yet, then thirteen numbered ones. */
const versions = Array.from({ length: 14 }, (_, i) => {
  const version = i === 0 ? "Unreleased" : `0.${14 - i}.0`;
  return {
    version,
    heading: i === 0 ? "" : "2026-11-18 - Draft",
    summary: `Sample release ${i}`,
    entries: Array.from({ length: (i % 4) + 1 }, (_, n) => ({
      version,
      section: SECTIONS[n % SECTIONS.length],
      text: `**Boats ${i}.${n}.** Sample change.`,
      lead: `Boats ${i}.${n}.`,
      aboutSaves: false,
      commit: "4d332ddf0123",
    })),
  };
});

const row = (id: string) => ({
  id,
  title: "The sample boat floats",
  section: "One",
  status: "open",
  cells: {},
  seen: [],
  evidence_keys: [],
  verdict: null,
  pending: null,
  versions: { "Sample Boats": "0.12.0" },
});

async function open(page: Page, width = 1920) {
  await page.setViewportSize({ width, height: 1000 });
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    changes_list: {
      result: [
        {
          repository: "first-mods",
          changelogs: [
            {
              changelog: "mods/Boats/CHANGELOG.md",
              product: "Sample Boats",
              versionsInAll: 13,
              versions,
            },
          ],
        },
      ],
    },
    test_lists: {
      result: [
        {
          repository: "first-mods",
          title: "In-game test pass",
          rows: [row("SB1"), row("SB2")],
          waiting: { "Sample Boats": { "0.12.0": ["SB1", "SB2"] } },
          unrowed: [],
          order_problems: [],
          command_line: "",
        },
      ],
    },
  } as never);
  await page.goto("/");
  await toPage(page, "Changes");
  await expect(nest(page)).toBeVisible();
}

const nest = (page: Page) =>
  page.getByRole("group", {
    name: "The versions on this page, each drawn as a dragon's egg",
  });
const eggs = (page: Page) => nest(page).locator("button.egg-press");

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

/** Every button of the picture is large enough to press, holds all its words, and stays inside the picture. */
async function fits(page: Page) {
  const faults = await nest(page).evaluate((el, least) => {
    const box = el.getBoundingClientRect();
    const said: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth)
      said.push("the page scrolls sideways");
    for (const button of el.querySelectorAll("button")) {
      const name = button.getAttribute("aria-label") ?? button.textContent;
      const own = button.getBoundingClientRect();
      if (own.width < least || own.height < least) said.push(`small: ${name}`);
      if (own.left < box.left - 1 || own.right > box.right + 1)
        said.push(`outside: ${name}`);
      for (const words of button.querySelectorAll("span")) {
        const at = words.getBoundingClientRect();
        if (parseFloat(getComputedStyle(words).fontSize) < 12)
          said.push(`tiny words: ${name}`);
        if (at.bottom > own.bottom + 1 || at.right > own.right + 1)
          said.push(`words cut: ${name}`);
      }
    }
    return said;
  }, CONTROL_MIN_PX);
  expect(faults).toEqual([]);
}

test.describe("Changes as a clutch of eggs", () => {
  test("each version is an egg with its entries, and a press goes to it", async ({
    page,
  }) => {
    await open(page);
    await expect(eggs(page)).toHaveCount(6);
    await expect(
      nest(page).getByRole("button", {
        name: /^Not yet in a version, one entry/,
      }),
    ).toBeVisible();
    await expect(
      nest(page).getByRole("button", {
        name: /^0\.12\.0, 3 entries, 2 .*waiting/,
      }),
    ).toBeVisible();

    const egg = nest(page).getByRole("button", { name: /^0\.11\.0, / });
    await expect(egg.locator(".name")).toHaveText("0.11.0");
    await egg.focus();
    await page.keyboard.press("Enter");
    const heading = page.getByRole("heading", { name: /^0\.11\.0/ });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
  });

  test("the key counts each kind of entry on the page", async ({ page }) => {
    await open(page);
    const key = nest(page).getByRole("listitem");
    await expect(key.filter({ hasText: "Added" })).toContainText("7 entries");
    await expect(key.filter({ hasText: "Fixed" })).toContainText("4 entries");
    await expect(key.filter({ hasText: "not yet in a version" })).toHaveCount(
      1,
    );
    await expect(key.filter({ hasText: "tests still waiting" })).toHaveCount(1);
  });

  test("the nests beside it turn the page, both ways", async ({ page }) => {
    await open(page);
    const older = nest(page).getByRole("button", { name: /^Older versions/ });
    const newer = nest(page).getByRole("button", { name: /^Newer versions/ });
    await expect(newer).toHaveCount(0);
    await expect(older).toContainText("0.8.0, back to 0.3.0");
    await older.click();
    await expect(eggs(page).first().locator(".name")).toHaveText("0.8.0");
    await expect(newer).toBeVisible();
    await older.click();
    await expect(eggs(page)).toHaveCount(2);
    // The last page has no older nest, so the keyboard goes to an egg and is not lost.
    await expect(older).toHaveCount(0);
    await expect(eggs(page).first()).toBeFocused();
    await newer.click();
    await expect(eggs(page).first().locator(".name")).toHaveText("0.8.0");
  });

  test("the filter leaves only the eggs that fit, or an empty nest that says so", async ({
    page,
  }) => {
    await open(page);
    const box = page.getByRole("searchbox");
    await box.fill("Boats 5.1.");
    await expect(eggs(page)).toHaveCount(1);
    await expect(eggs(page).locator(".name")).toHaveText("0.9.0");
    await box.fill("no such words");
    await expect(eggs(page)).toHaveCount(0);
    await expect(nest(page).locator(".none")).toBeVisible();
  });

  for (const [width, letters] of [
    [2560, 100],
    [1366, 100],
    [480, 100],
    [1366, 150],
    [480, 150],
  ] as const)
    test(`everything fits at ${width} px with words at ${letters}%`, async ({
      page,
    }) => {
      await open(page, width);
      await page.evaluate((size) => {
        document.documentElement.style.fontSize = `${size}%`;
      }, letters);
      await expect(() => fits(page)).toPass({ timeout: 4000 });
    });

  test("a narrow window keeps the eggs and leaves the turning to the pager", async ({
    page,
  }) => {
    await open(page, 480);
    await expect(eggs(page)).toHaveCount(6);
    await expect(
      nest(page).getByRole("button", { name: /^Older versions/ }),
    ).toHaveCount(0);
    const tops = await eggs(page).evaluateAll((all) =>
      all.map((e) => Math.round(e.getBoundingClientRect().y)),
    );
    expect(new Set(tops).size).toBe(2);
    await audit(page);
  });

  test("a stark theme shows the eggs and no cavern", async ({ page }) => {
    await open(page);
    await expect(nest(page).locator(".scenery").first()).toBeVisible();
    await page.evaluate(() =>
      document.documentElement.toggleAttribute("data-stark", true),
    );
    await expect(nest(page).locator(".scenery").first()).toBeHidden();
    await expect(eggs(page).first()).toBeVisible();
    await fits(page);
  });

  test("nothing moves when less motion is asked for", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    const moving = await nest(page).evaluate(
      (el) =>
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === "running").length,
    );
    expect(moving).toBe(0);
  });

  test("it passes the audit at 1440 px", async ({ page }) => {
    await open(page, 1440);
    await audit(page);
  });
});
