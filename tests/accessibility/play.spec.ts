import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, toPage, type Answer } from "./host";

/** The small surprises and their switch (0.256.0). Everything here is invented, for the audit only. */
const NOW = new Date("2026-12-30T15:20:00");
const ago = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString();

const NOBODY_AWAY = {
  away: false,
  by: null,
  since: null,
  idleSeconds: 4,
  afterMinutes: 30,
  canTell: true,
  hook: true as boolean | null,
  turned: [] as unknown[],
};

const QUIET_DAY = {
  lines: [],
  // One of two days ago: the line is used here, and nothing ran today.
  runs: [
    {
      id: "old",
      what: "PC heavy run",
      by: "Boat engines",
      began: ago(60 * 48),
      ended: ago(60 * 48 - 7),
      passed: true,
      code: 0,
      repository: "first-mods",
    },
  ],
  sessions: [],
  claims: [],
  landings: [],
  away: NOBODY_AWAY,
  messages: [],
  counts: { you: 0, working: 0, line: 0, idle: 0, off: 0, unknown: 0 },
  trouble: null,
  lineTrouble: null,
  namesOnlyAsTyped: false,
  at: ago(0),
};

const NIGHT = {
  window: {
    from: ago(600),
    to: ago(60),
    why: "away",
    going: false,
    after: null,
    by: "press",
  },
  nights: [],
  counts: {
    landed: 1,
    elsewhere: 0,
    passed: 1,
    failed: 0,
    mended: 0,
    turned: 0,
    sessions: 1,
  },
  events: [
    {
      kind: "run",
      at: ago(300),
      began: ago(310),
      session: "s1",
      repository: "first-mods",
      passed: true,
      what: "PC heavy run",
      note: null,
      command: "check",
      minutes: 10,
      mended: null,
    },
  ],
  sessions: [
    {
      key: "s1",
      id: "id-s1",
      name: "Harbour lights",
      typed: ["Harbour lights"],
      program: "Claude Code",
      folder: "first-mods",
      first: ago(500),
      last: ago(290),
      began: true,
      spans: [[ago(500), ago(290)]],
      edits: 3,
      turns: 4,
      asked: 1,
      midway: false,
      landed: 1,
      elsewhere: 0,
      passed: 1,
      failed: 0,
      open: 0,
      turned: 0,
      now: null,
    },
  ],
  needs: [],
  repositories: [],
  games: {},
  programs: ["Claude Code"],
  leftOut: 0,
  at: ago(0),
};

const ABOUT = {
  version: "0.256.0",
  built_commit: null,
  built_unix: null,
  repository_name: "phobos-companion",
  newer: [],
  built_from: null,
  program: null,
  data_folder: null,
  source: null,
  repository_version: null,
  commits_since: null,
  this_version: null,
  installer: null,
  libraries: [],
  giving: [],
};

async function start(page: Page, answers: Record<string, Answer> = {}) {
  await page.clock.setFixedTime(NOW);
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    sessions_show: { result: QUIET_DAY },
    sessions_setup: {
      result: {
        file: "~\\.claude\\settings.json",
        parts: [
          { id: "away", words: "", set: true },
          { id: "answers", words: "", set: true },
          { id: "holds", words: "", set: true },
        ],
        lines: null,
      },
    },
    sessions_checkouts: { result: { checkouts: [] } },
    decisions_list: { result: [] },
    story_show: { result: NIGHT },
    about: { result: ABOUT },
    ...answers,
  });
  await page.goto("/");
}

async function toTheDragon(page: Page) {
  await toPage(page, "Sessions");
  await page.getByRole("tab", { name: "At work" }).click();
  await expect(page.getByText("so the dragon sleeps")).toBeVisible();
}

async function greet(page: Page) {
  await page.getByRole("button", { name: "Go to anything" }).click();
  const box = page.getByRole("dialog").getByRole("searchbox");
  await box.fill("^,==,^");
  return box;
}

const stark = (page: Page) =>
  page.evaluate(() =>
    document.documentElement.toggleAttribute("data-stark", true),
  );

/** The files of the surprises the window fetched. */
function fetched(page: Page): string[] {
  const files: string[] = [];
  page.on("request", (request) => {
    const file = new URL(request.url()).pathname.split("/").pop() ?? "";
    if (/^(Smile|SleepingDragon|Birds|Secrets|Head|found)[.-]/.test(file))
      files.push(file);
  });
  return files;
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
}

/** Pictures for a person to look at, only when asked for: `PLAY_PICTURES=folder`. */
async function picture(page: Page, name: string) {
  const folder = process.env.PLAY_PICTURES;
  if (folder) await page.screenshot({ path: `${folder}/${name}.png` });
}

test.describe("The small surprises", () => {
  test("a greeting in Go to anything is answered, and Enter goes nowhere", async ({
    page,
  }) => {
    await start(page);
    const box = await greet(page);
    const answer = page.getByRole("status").filter({ hasText: "^,==,^" });
    await expect(answer).toContainText("The dragon smiles and answers:");
    await expect(page.locator(".smile svg")).toBeVisible();
    await audit(page);
    await picture(page, "smile");
    await box.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await stark(page);
    await expect(page.locator(".smile svg")).toBeHidden();
    await expect(answer).toBeVisible();
    await picture(page, "smile-stark");
    await box.fill("settings");
    await expect(page.locator(".smile")).toHaveCount(0);
  });

  test("the sleeping dragon is petted with the keyboard, looks up and sleeps again", async ({
    page,
  }) => {
    await start(page);
    await toTheDragon(page);
    const dragon = page.getByRole("button", { name: "The sleeping dragon" });
    const size = (await dragon.boundingBox())!;
    expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
    await expect(page.locator(".dragon .closed")).toHaveCount(1);
    await picture(page, "asleep");
    await dragon.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".dragon .iris")).toHaveCount(1);
    await expect(page.locator(".smoke")).toBeVisible();
    await expect(page.getByText("opens one eye")).toHaveCount(1);
    await picture(page, "petted");
    await audit(page);
    await expect(page.locator(".dragon .closed")).toHaveCount(1, {
      timeout: 8_000,
    });
    await stark(page);
    await expect(dragon).toBeVisible();
    await dragon.click();
    await expect(page.locator(".puff")).toBeVisible();
    await picture(page, "petted-stark");
    await audit(page);
  });

  test("the sleeping dragon fits a narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 900 });
    await start(page);
    await toTheDragon(page);
    await page.getByRole("button", { name: "The sleeping dragon" }).click();
    await expect(page.locator(".smoke")).toBeVisible();
    await page.locator(".dragon").scrollIntoViewIfNeeded();
    await picture(page, "petted-narrow");
  });

  test("with less motion asked for the bird sits, and is named when pressed", async ({
    page,
  }) => {
    await start(page);
    await toPage(page, "The night's story");
    const bird = page.getByRole("button", {
      name: /^A (pelican|magpie|cockatoo)$/,
    });
    await bird.scrollIntoViewIfNeeded();
    const before = await bird.boundingBox();
    await picture(page, "bird-sits");
    await bird.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("status").filter({ hasText: "Turkey!" }),
    ).toBeVisible();
    expect(await bird.boundingBox()).toEqual(before);
    await audit(page);
    await picture(page, "turkey");
    await expect(page.getByText("Turkey!")).toHaveCount(0, { timeout: 8_000 });
    await stark(page);
    await bird.click();
    await expect(page.getByText("Turkey!")).toBeVisible();
    await expect(page.locator(".peeks")).toBeHidden();
    await picture(page, "turkey-stark");
  });

  for (const [which, chance] of [
    ["pelican", 0],
    ["magpie", 0.4],
    ["cockatoo", 0.8],
  ] as const)
    test(`a ${which} crosses the sky, and waits while it is pointed at`, async ({
      page,
    }) => {
      test.slow();
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.addInitScript((value) => (Math.random = () => value), chance);
      await start(page);
      await toPage(page, "The night's story");
      const bird = page.getByRole("button", { name: `A ${which}` });
      await expect(bird).toBeVisible({ timeout: 25_000 });
      // Well inside the sky, from whichever side it came.
      await expect
        .poll(
          async () => {
            const { x } = (await bird.boundingBox())!;
            return x > 420 && x < 900;
          },
          { timeout: 25_000 },
        )
        .toBe(true);
      await bird.focus();
      const held = (await bird.boundingBox())!.x;
      await picture(page, `bird-${which}`);
      await page.waitForTimeout(400);
      // In flight it would be some ten pixels further.
      expect(Math.abs((await bird.boundingBox())!.x - held)).toBeLessThan(2);
      await bird.click();
      await expect(page.getByText("Turkey!")).toBeVisible();
      // Its words are on the other side, so they never hide the bird.
      const words = (await page.locator(".dragon p").boundingBox())!;
      const at = (await bird.boundingBox())!;
      expect(words.x + words.width <= at.x || at.x + at.width <= words.x).toBe(
        true,
      );
      await page.waitForTimeout(500);
      await picture(page, `turkey-${which}`);
    });

  test("About names every secret, folded, and marks the ones found", async ({
    page,
  }) => {
    await start(page);
    await greet(page);
    await expect(page.locator(".smile")).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Close" })
      .click();
    await toPage(page, "About");
    await page.getByRole("tab", { name: "Secrets" }).click();
    await expect(
      page.getByText("There are 3 secrets. You have found 1."),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "The dragon smiles back" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Secret 3" })).toBeVisible();
    await picture(page, "secrets-folded");
    await audit(page);
    await page.getByRole("button", { name: "Show me all" }).click();
    await expect(
      page.getByText(
        "A bird sometimes crosses the night sky. Press it. The dragon is quite sure what it is.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(page.getByText("Found", { exact: true })).toHaveCount(1);
    await picture(page, "secrets-open");
    await audit(page);
    await page.getByRole("button", { name: "Go to secret 2" }).click();
    await expect(page.getByText("so the dragon sleeps")).toBeVisible();
  });

  test("with Play off none of it is fetched, and the pages are as they were", async ({
    page,
  }) => {
    const files = fetched(page);
    await start(page);
    await toPage(page, "Settings");
    const panel = page.getByRole("region", { name: "Play" });
    await expect(panel.getByRole("button", { name: "On" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await panel.getByRole("button", { name: "Off" }).click();
    await expect(panel).toContainText("None of them is loaded.");
    await panel.scrollIntoViewIfNeeded();
    await picture(page, "switch");
    await page.reload();
    await greet(page);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Close" })
      .click();
    await toTheDragon(page);
    await toPage(page, "The night's story");
    await expect(page.getByRole("img", { name: /^A night sky/ })).toBeVisible();
    await toPage(page, "About");
    await page.getByRole("tab", { name: "Secrets" }).click();
    await expect(page.getByText("Play is off")).toBeVisible();
    await expect(page.locator(".smile, .pet, .bird")).toHaveCount(0);
    expect(files).toEqual([]);
    await page
      .getByRole("button", { name: "The Play switch in Settings" })
      .click();
    await page
      .getByRole("region", { name: "Play" })
      .getByRole("button", { name: "On" })
      .click();
    await greet(page);
    await expect(page.locator(".smile")).toBeVisible();
    expect(files.length).toBeGreaterThan(0);
  });
});
