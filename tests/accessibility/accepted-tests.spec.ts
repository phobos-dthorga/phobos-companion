import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";
import { answer, askedWith, live } from "./liveHost";
import { comeBack, halfWritten, remembers } from "./remembering";

/**
 * The Tests page's shelves of accepted rows, taking one back, and the week's spot check (0.219.0; phobos-rimworld's slice ta-s5).
 * Invented rows only.
 */
const standing = (extra: Record<string, unknown> = {}) => ({
  way: null,
  text: null,
  but_for: {},
  owner: {},
  claims: 1,
  claims_state: "checked",
  short: {},
  taken_back: false,
  by_owner: false,
  mod: "Boats",
  version: "0.2.0",
  last: "2026-12-20T10:00:00Z",
  faults: [],
  ...extra,
});
const row = (id: string, title: string, stands: Record<string, unknown>) => ({
  id,
  section: "Boats",
  title,
  status: "open",
  cells: {
    "#": id,
    "What it proves": title,
    "What to do": "Launch it",
    "What passes": `${title}, and the tide carries it`,
  },
  seen: [
    {
      key: `boats.${id}`,
      first: "2026-12-18T10:00:00Z",
      last: "2026-12-20T10:00:00Z",
      count: 12,
      mod: "Boats",
      version: "0.2.0",
      detail: "Dinghy",
    },
  ],
  evidence_keys: [`boats.${id}`],
  versions: {},
  standing: standing(stands),
  verdict: null,
  pending: null,
});
const spot = (rows: string[], answered = 0) => ({
  week: "2026-W52",
  a_week: 3,
  rows,
  answered,
  recent: { asked: 0, no: 0, of: 12, stop: 3 },
  stopped: false,
});
const lists = (rows: unknown[], check: unknown) => [
  {
    repository: "first-mods",
    title: "Test pass",
    rows,
    unrowed: [],
    order_problems: [],
    spot_check: check,
    own_errors: [],
    command_line: "python scripts/test-pass.py report",
  },
];
const ROWS = [
  row("1", "It floats", { way: "often" }),
  row("2", "It turns", { way: "often" }),
  row("3", "Its sail is drawn", {
    way: "proof",
    owner: { "the sail bellies out": "look" },
    but_for: { "the sail bellies out": "look" },
  }),
  row("4", "It docks", {
    taken_back: true,
    faults: [
      {
        kind: "failed",
        mod: "Boats",
        version: "0.2.0",
        time: "2026-12-21T10:00:00Z",
        text: "boats.4 it hit the pier",
      },
    ],
  }),
];

async function open(page: Page, rows: unknown[] = ROWS, drawn = ["2"]) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    reading_ahead: { result: false },
    test_lists: { result: lists(rows, spot(drawn)) },
    test_code: { result: { doc: "docs/tests.md", places: [], unplaced: [] } },
    decisions_list: { result: { waiting: 0, repositories: [] } },
    record_verdict: {
      result: { row: "2", verdict: "taken-back", time: "2026-12-24T10:00:00Z" },
    },
  });
  await live(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Tests", exact: true }).click();
}
const shelf = (page: Page, name: RegExp) =>
  page.getByRole("group").getByRole("button", { name });
async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test("the page opens at what only the owner can judge, and says what that is", async ({
  page,
}) => {
  await open(page);
  await expect(shelf(page, /^Yours to look at \(1\)/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("Look: the sail bellies out")).toBeVisible();
  await audit(page);
  await shelf(page, /^Taken back \(1\)/).click();
  await expect(page.getByText("it hit the pier")).toBeVisible();
  await audit(page);
});

test("an accepted row can be taken back, and is then the owner's to judge", async ({
  page,
}) => {
  await open(page);
  await shelf(page, /^Accepted \(2\)/).click();
  const floats = page.getByRole("article", { name: /It floats/ });
  await expect(floats).toContainText("Weaker than proof");
  await floats.getByRole("button", { name: "Take back" }).click();
  await expect(page.locator("p.status")).toContainText("Row 1: taken back");
  await expect(shelf(page, /^Accepted \(1\)/)).toBeVisible();
  await expect(shelf(page, /^Taken back \(2\)/)).toBeVisible();
  // Taking a row back is no answer to the spot check.
  expect((await askedWith(page, "record_verdict"))[0]).toMatchObject({
    row: "1",
    verdict: "taken-back",
    spot: null,
  });
});

test("a row accepted but for its wording is read last, and says so in the spot check too", async ({
  page,
}) => {
  const reads = { "the letter reads well": "words" };
  const rows = [
    row("5", "It writes home", { way: "often", owner: reads, but_for: reads }),
    ...ROWS,
  ];
  await open(page, rows, ["5"]);
  await expect(shelf(page, /^Yours to look at \(2\)/)).toBeVisible();
  const shown = page.getByRole("article");
  await expect(shown.nth(0)).toContainText("Its sail is drawn");
  await expect(shown.nth(1)).toContainText("Read: the letter reads well");
  await expect(shown.nth(1)).toContainText("Weaker than proof");
  await shelf(page, /^Accepted \(2\)/).click();
  const check = page.getByRole("region", { name: /spot check: 1 of 1 left/ });
  await expect(check).toContainText("Read: the letter reads well");
  await expect(check).toContainText("press Failed on this row");
  await audit(page);
});

test("a no in the spot check says how the row was accepted, and the lists are read again", async ({
  page,
}) => {
  await open(page);
  await shelf(page, /^Accepted \(2\)/).click();
  const check = page.getByRole("region", { name: /spot check: 1 of 1 left/ });
  await expect(check).toContainText("It turns");
  await audit(page);
  const gone = ROWS.map((one) =>
    ["1", "2"].includes(one.id)
      ? { ...one, standing: standing({ taken_back: true }) }
      : one,
  );
  await answer(page, { test_lists: lists(gone, spot([], 1)) });
  await check.getByRole("button", { name: "No", exact: true }).click();
  await expect(shelf(page, /^Taken back \(3\)/)).toBeVisible();
  await expect(shelf(page, /^Accepted \(0\)/)).toBeVisible();
  await expect(page.getByText("This week's spot check is done")).toBeVisible();
  expect((await askedWith(page, "record_verdict"))[0]).toMatchObject({
    row: "2",
    verdict: "taken-back",
    spot: "often",
  });
});

test("a note on a row stands open after a power cut, and goes with its verdict (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await page.getByRole("button", { name: "Tests", exact: true }).click();
  await page.getByRole("button", { name: "Add a note" }).first().click();
  await page.locator(".note-field input").fill("The sail is torn");
  await comeBack(page);
  await expect(page.locator(".note-field input")).toHaveValue(
    "The sail is torn",
  );
  await page
    .locator("article", { has: page.locator(".note-field") })
    .getByRole("button", { name: /Failed/ })
    .click();
  await expect.poll(() => halfWritten(page)).toEqual({});
});
