import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";
import { answer, asked, askedWith, free, hold, live } from "./liveHost";

/**
 * Pages kept in memory (0.210.0; phobos-rimworld's slices sp-s2 and sp-s4; the owner's cards of 22 Dec 2026): a page left comes back
 * as it was, takes a quick look whether anything it reads changed, and reads again only then. Invented readings only.
 */
function lists(...titles: string[]) {
  return [
    {
      repository: "first-mods",
      title: "In-game test pass",
      rows: titles.map((title, at) => ({
        id: `${at + 1}`,
        section: "Boats",
        title,
        status: "open",
        cells: { "#": `${at + 1}`, "What it proves": title },
        seen: [],
        evidence_keys: [`boats.${at + 1}`],
        versions: {},
        verdict: null,
        pending: null,
      })),
      unrowed: [],
      order_problems: [],
      command_line: "python -m phobos_modkit test-pass report",
    },
  ];
}
const MANY = Array.from({ length: 40 }, (_, at) => `Boat ${at + 1} floats`);

const LOOK = { repositories: "a", everywhere: "a", own: "a", game: "a" };

async function start(
  page: Page,
  kept: number,
  answers: Record<string, Answer> = {},
) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    pages_kept: { result: kept },
    // Nothing reads by itself, so a reading counted here is a page's own.
    reading_ahead: { result: false },
    look_for_changes: { result: LOOK },
    test_lists: { result: lists(...MANY) },
    test_code: { result: { doc: "docs/tests.md", places: [], unplaced: [] } },
    decisions_list: { result: { waiting: 0, repositories: [] } },
    ...answers,
  });
  await live(page);
  await page.goto("/");
  await expect.poll(() => asked(page, "pages_kept")).toBe(1);
}

const go = (page: Page, name: string) =>
  page
    .getByRole("navigation")
    .getByRole("button", { name, exact: true })
    .first()
    .click();
/** Opens Tests at its waiting rows, far down the page. */
async function tests(page: Page) {
  await go(page, "Tests");
  await page.getByRole("button", { name: /^Waiting/ }).click();
  await expect(page.getByText("Boat 1 floats").first()).toBeVisible();
}
const passed = (page: Page) =>
  page.getByRole("button", { name: /Passed/ }).first();

test("a page left comes back as it was, and reads nothing when nothing changed", async ({
  page,
}) => {
  await start(page, 1);
  await tests(page);
  await page.evaluate(() => window.scrollTo(0, 700));
  await go(page, "Decisions");
  await expect(page.getByText("Boat 1 floats")).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await go(page, "Tests");
  await expect(page.getByText("Boat 1 floats").first()).toBeAttached();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(700);
  await expect(passed(page)).toBeEnabled();
  expect(await asked(page, "test_lists")).toBe(1);
  await expect(page.getByText("Something changed")).toHaveCount(0);
});

test("nothing is kept at 0, and nothing is looked at", async ({ page }) => {
  await start(page, 0);
  await tests(page);
  await go(page, "Decisions");
  await go(page, "Tests");
  await expect.poll(() => asked(page, "test_lists")).toBe(2);
  expect(await asked(page, "look_for_changes")).toBe(0);
});

test("what changed is read again quietly, with the buttons that change something waiting", async ({
  page,
}) => {
  await start(page, 1);
  await tests(page);
  await go(page, "Decisions");
  await answer(page, {
    look_for_changes: { ...LOOK, repositories: "b" },
    test_lists: lists("Boat 1 sinks"),
  });
  await hold(page, "test_lists");
  await go(page, "Tests");
  await expect(
    page.getByText("Something changed while you were away"),
  ).toBeVisible();
  // The old rows stay to read meanwhile.
  await expect(page.getByText("Boat 1 floats").first()).toBeVisible();
  await expect(passed(page)).toBeDisabled();
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((one) => one.id)).toEqual([]);
  await free(page);
  await expect(page.getByText("Boat 1 sinks").first()).toBeVisible();
  await expect(passed(page)).toBeEnabled();
  await expect(
    page.getByText("Something changed while you were away"),
  ).toHaveCount(0);
  // And the next return compares with the look just taken.
  await go(page, "Decisions");
  await go(page, "Tests");
  await expect(passed(page)).toBeEnabled();
  expect(await asked(page, "test_lists")).toBe(2);
});

test("a change to something the page does not read is let be", async ({
  page,
}) => {
  await start(page, 1);
  await tests(page);
  await go(page, "Decisions");
  await answer(page, { look_for_changes: { ...LOOK, own: "b", game: "b" } });
  await go(page, "Tests");
  await expect(passed(page)).toBeEnabled();
  expect(await asked(page, "test_lists")).toBe(1);
});

test("a page takes no press until its look is in", async ({ page }) => {
  await start(page, 1);
  await tests(page);
  await go(page, "Decisions");
  await hold(page, "look_for_changes");
  await go(page, "Tests");
  const body = page.locator('[data-page="tests"]');
  await expect(body).toHaveAttribute("inert");
  await free(page);
  await expect(body).not.toHaveAttribute("inert");
});

test("a reading that fails on the way back is said", async ({ page }) => {
  await start(page, 1);
  await tests(page);
  await go(page, "Decisions");
  await answer(page, { look_for_changes: { ...LOOK, repositories: "b" } });
  await page.evaluate(() => {
    Object.defineProperty(window.host.now, "test_lists", {
      enumerable: true,
      get: () => {
        throw { kind: "failed", detail: "The sample tool stopped." };
      },
    });
  });
  await go(page, "Tests");
  // Its details are folded under the page's own words for a failure.
  await expect(
    page.getByText("The sample tool stopped.").first(),
  ).toBeAttached();
  await expect(page.getByText("Boat 1 floats")).toHaveCount(0);
});

test("only as many as chosen stay, and Settings chooses at once", async ({
  page,
}) => {
  await start(page, 1, { choose_pages_kept: { result: 3 } });
  await tests(page);
  await go(page, "Decisions");
  await go(page, "About");
  await go(page, "Tests");
  await expect.poll(() => asked(page, "test_lists")).toBe(2);

  await go(page, "Settings");
  await page.getByRole("tab", { name: "Games" }).click();
  const panel = page.getByRole("region", { name: "Pages kept in memory" });
  await expect(
    panel.getByRole("button", { name: "1", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await panel.getByRole("button", { name: "3", exact: true }).click();
  await expect(panel).toContainText(
    "Kept: the last 3 pages you left stay in memory.",
  );
  await expect(panel).toContainText(
    "What a page holds on this PC is not known",
  );
  await go(page, "Tests");
  await expect(passed(page)).toBeVisible();
  await go(page, "Decisions");
  await go(page, "About");
  await go(page, "Tests");
  await expect(passed(page)).toBeEnabled();
  expect(await asked(page, "test_lists")).toBe(2);
});

test("pages are let go while the PC runs short of memory", async ({ page }) => {
  await start(page, 1);
  await tests(page);
  await go(page, "Settings");
  await page.getByRole("tab", { name: "Games" }).click();
  await page.evaluate((one) => (window.host.now.activity = [one]), {
    at: 0,
    cpu: 0,
    memoryUsed: 95,
    memoryTotal: 100,
    diskRead: 0,
    diskWrite: 0,
    netDown: 0,
    netUp: 0,
    ours: { cpu: 0, memory: 1, diskRead: 0, diskWrite: 0 },
  });
  await expect(
    page.getByText("no page is kept until there is more"),
  ).toBeVisible({ timeout: 8_000 });
  await go(page, "Tests");
  await expect.poll(() => asked(page, "test_lists")).toBe(2);
});

test("a page whose look cannot be told opens once, and is made afresh once for each return", async ({
  page,
}) => {
  await start(page, 1, { look_for_changes: { result: {} } });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await go(page, "Decisions");
  const before = await asked(page, "look_for_changes");
  await go(page, "Home");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // One look on coming back, and one by the page made afresh.
  await expect.poll(() => asked(page, "look_for_changes")).toBe(before + 2);
  await page.waitForTimeout(300);
  expect(await asked(page, "look_for_changes")).toBe(before + 2);
});

/** Look again (0.217.0; phobos-rimworld's slice cg-s1). */
const lookAgain = (page: Page) =>
  page.getByRole("button", { name: "Look again", exact: true });

test("Look again reads the page in front, asked afresh, though nothing seems changed", async ({
  page,
}) => {
  await start(page, 1);
  await tests(page);
  await answer(page, { test_lists: lists("Boat 1 sinks") });
  await hold(page, "test_lists");
  await lookAgain(page).click();
  await expect(
    page.getByText("Reading this page again. What you have not finished stays"),
  ).toBeVisible();
  // The old rows stay to read, and take no verdict until the new ones are in.
  await expect(page.getByText("Boat 1 floats").first()).toBeVisible();
  await expect(passed(page)).toBeDisabled();
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((one) => one.id)).toEqual([]);
  await free(page);
  await expect(page.getByText("Boat 1 sinks").first()).toBeVisible();
  await expect(passed(page)).toBeEnabled();
  await expect(page.getByText("Reading this page again")).toHaveCount(0);
  const asks = await askedWith(page, "test_lists");
  expect(asks.map((one) => one.fresh ?? false)).toEqual([false, true]);
  // The games are read as before, and coming back compares with this reading.
  expect(await asked(page, "home_status")).toBe(2);
  await go(page, "Decisions");
  await go(page, "Tests");
  await expect(passed(page)).toBeEnabled();
  expect(await asked(page, "test_lists")).toBe(2);
});

test("the R key does what the button does, once, and the reading is timed apart", async ({
  page,
}) => {
  await start(page, 1);
  await tests(page);
  await hold(page, "test_lists");
  await page.keyboard.press("r");
  await page.keyboard.press("r");
  await expect(page.getByText("Reading this page again")).toHaveCount(2);
  await free(page);
  await expect(lookAgain(page)).toBeEnabled();
  expect(await asked(page, "test_lists")).toBe(2);
  const opened = await askedWith(page, "page_opening");
  expect(opened.at(-1)).toMatchObject({ page: "tests", came: "again" });
});

test("a page with nothing to read says so, and Home is made afresh", async ({
  page,
}) => {
  await start(page, 1);
  await go(page, "Guide");
  await lookAgain(page).click();
  await expect(
    page.getByText("There is nothing on this page to read again."),
  ).toBeVisible();
  await go(page, "Home");
  await expect(
    page.getByText("There is nothing on this page to read again."),
  ).toHaveCount(0);
  const before = await asked(page, "sessions_show");
  await lookAgain(page).click();
  await expect.poll(() => asked(page, "sessions_show")).toBeGreaterThan(before);
});
