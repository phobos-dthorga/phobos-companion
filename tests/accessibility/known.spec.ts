import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, toPage } from "./host";

/** Invented records, for the audit only: statements as phobos-modkit 1.394.0's `known` gives them. */
const ready = {
  id: "JS7",
  kind: "row-ready",
  words: "Ready to test: Sample Boats 1.3.0 is in your game.",
  values: { product: "Sample Boats", version: "1.3.0", have: "1.3.0" },
  sure: "exact",
  tone: "good",
};

const row = (id: string, title: string, line: unknown) => ({
  id,
  section: "Boats",
  title,
  status: "open",
  cells: { "#": id, "What it proves": title },
  seen: [],
  evidence_keys: [],
  versions: { "Sample Boats": "1.3.0" },
  verdict: null,
  pending: null,
  line,
});

const lists = [
  {
    repository: "first-mods",
    title: "In-game test pass",
    rows: [row("12", "Boats float", ready), row("13", "Boats sink", null)],
    waiting: { "Sample Boats": { "1.3.0": ["12", "13"] } },
    unrowed: [],
    order_problems: [],
    command_line: "",
  },
];

const account = {
  repository: "first-mods",
  game: "first",
  read: "2026-12-05T01:00:00+00:00",
  thing: { id: "12", title: "Boats float" },
  statements: [
    {
      ...ready,
      source: "the test list and the install records",
      read: "2026-12-05T01:00:00+00:00",
      to: [{ kind: "version", product: "Sample Boats", version: "1.3.0" }],
      line: true,
    },
    {
      id: "JS8",
      kind: "row-code-changed",
      words: "",
      values: {
        count: 2,
        things: 1,
        thing: "Boat.Tick",
        subject: "Nearest helper goes",
        last: "2026-12-04T01:00:00+00:00",
        left: 0,
      },
      sure: "time",
      tone: "look",
      source: "your verdict, the install records and git",
      read: "2026-12-05T01:00:00+00:00",
      to: [],
      line: false,
    },
    {
      id: "JS10",
      kind: "row-log-unknown",
      words: "",
      values: { why: "no code notes this row" },
      sure: "unknown",
      tone: "plain",
      source: "the last log",
      read: "2026-12-05T01:00:00+00:00",
      to: [],
      line: false,
    },
  ],
};

const version = {
  version: "1.3.0",
  heading: "2026-11-18 - Draft",
  summary: "Boats",
  entries: [
    {
      version: "1.3.0",
      section: "Added",
      text: "**Sample sails.** Boats have sails.",
      lead: "Sample sails.",
      aboutSaves: false,
      commit: "4d332ddf0123",
    },
  ],
};

async function open(page: Page, width = 1600) {
  await page.setViewportSize({ width, height: 900 });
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
              versionsInAll: 1,
              versions: [version],
            },
          ],
        },
      ],
    },
    test_lists: { result: lists },
    test_code: { result: { doc: "", places: [], unplaced: [] } },
    known_about: { result: account },
  });
  await page.goto("/");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

const about = (page: Page) => page.getByRole("region", { name: "About this" });
const line = (page: Page) =>
  page.getByRole("button", {
    name: /^.?\s*Ready to test: Sample Boats 1\.3\.0/,
  });

async function waitingRows(page: Page) {
  await toPage(page, "Tests");
  await page.getByRole("button", { name: /^Waiting/ }).click();
}

test.describe("What is known about one thing", () => {
  test("a row's line opens the whole account beside the page", async ({
    page,
  }) => {
    await open(page);
    await waitingRows(page);
    await expect(about(page)).toContainText("Press the line of a row");
    const pressed = line(page);
    expect((await pressed.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await pressed.click();
    await expect(about(page)).toContainText("12 Boats float");
    await expect(about(page)).toContainText(
      "Its code changed since your verdict: 2 commits to Boat.Tick. Your verdict stands.",
    );
    await expect(about(page)).toContainText("by time");
    await expect(about(page)).toContainText(
      "Can't tell: no code notes this row.",
    );
    await expect(pressed).toHaveAttribute("aria-current", "true");
    // A row with nothing to say still offers the question.
    await expect(
      page.getByRole("button", { name: "What is known about row 13" }),
    ).toBeVisible();
    await page.screenshot({ path: "artifacts/known/row.png" });
    await audit(page);
  });

  test("a statement leads to the version it names, which the page goes to", async ({
    page,
  }) => {
    await open(page);
    await waitingRows(page);
    await line(page).click();
    await about(page)
      .getByRole("button", { name: "Open Sample Boats 1.3.0" })
      .click();
    await expect(
      page.getByRole("region", { name: "1.3.0", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: /1\.3\.0/ }),
    ).toBeFocused();
  });

  test("its key goes to the panel and back", async ({ page }) => {
    await open(page);
    await waitingRows(page);
    await line(page).click();
    await page.keyboard.press("Alt+v");
    await expect(
      page.getByRole("heading", { name: "About this" }),
    ).toBeFocused();
    await page.keyboard.press("Alt+v");
    await expect(line(page)).toBeFocused();
  });

  test("in a narrow window, where the panel is under the page, a press goes to it", async ({
    page,
  }) => {
    await open(page, 900);
    await waitingRows(page);
    await line(page).click();
    await expect(
      page.getByRole("heading", { name: "About this" }),
    ).toBeInViewport();
    await audit(page);
  });
});
