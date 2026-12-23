import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/**
 * Kept answers (0.116.0; the owner's choice of 28 Nov 2026, "Old at once, then fresh"): a slow page shows its last answer at once,
 * says when it was read, and holds every button that changes something until the fresh answer lands. Invented readings only.
 */
function row(id: string, title: string) {
  return {
    id,
    section: "Boats",
    title,
    status: "open",
    cells: { "#": id, "What it proves": title },
    seen: [],
    evidence_keys: [`boats.${id}`],
    versions: {},
    verdict: null,
    pending: null,
  };
}

function lists(title: string) {
  return [
    {
      repository: "first-mods",
      title: "In-game test pass",
      rows: [row("12", title)],
      unrowed: [],
      order_problems: [],
      command_line: "python -m phobos_modkit test-pass report",
    },
  ];
}

async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    "kept_answer:test_lists": {
      result: {
        at: "2026-11-27T10:00:00Z",
        answer: lists("Boats floated last time"),
        olderKit: false,
        slow: true,
      },
    },
    // The fresh reading takes a moment, so the kept one is seen first.
    test_lists: {
      result: lists("Boats float now"),
      progress: [{}],
      pauseMs: 1500,
    },
    test_code: { result: { doc: "docs/tests.md", places: [], unplaced: [] } },
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Tests", exact: true }).click();
  await page.getByRole("button", { name: /^Waiting/ }).click();
}

test("a slow page shows its last answer at once, holds its changes, then shows the fresh one", async ({
  page,
}) => {
  await open(page);
  await expect(
    page.getByRole("heading", { name: "Boats floated last time" }),
  ).toBeVisible();
  await expect(page.getByText(/^Shown from the last reading/)).toBeVisible();
  const passed = page.getByRole("button", { name: /Passed/ }).first();
  await expect(passed).toBeDisabled();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  await expect(
    page.getByRole("heading", { name: "Boats float now" }),
  ).toBeVisible();
  await expect(page.getByText(/^Shown from the last reading/)).toHaveCount(0);
  await expect(passed).toBeEnabled();
});

test("the page's timing hears when the last answer was there to read, before the fresh one (0.214.0)", async ({
  page,
}) => {
  await page.addInitScript(() => {
    type Invoke = (c: string, a: Record<string, unknown>) => Promise<unknown>;
    const scope = window as unknown as {
      __TAURI_INTERNALS__: { invoke: Invoke };
      opened: Record<string, unknown>[];
    };
    scope.opened = [];
    // Put in once the made-up host is there, whichever script ran first.
    document.addEventListener("DOMContentLoaded", () => {
      const invoke = scope.__TAURI_INTERNALS__.invoke;
      scope.__TAURI_INTERNALS__.invoke = (command, args, ...rest) => {
        if (command === "page_opened") scope.opened.push(args);
        return (invoke as (...all: unknown[]) => Promise<unknown>)(
          command,
          args,
          ...rest,
        );
      };
    });
  });
  await open(page);
  await expect(
    page.getByRole("heading", { name: "Boats float now" }),
  ).toBeVisible();
  const last = () =>
    page.evaluate(() =>
      (
        window as unknown as {
          opened: { readyMs: number; readableMs: number | null }[];
        }
      ).opened.at(-1),
    );
  await expect
    .poll(async () => (await last())?.readyMs ?? 0)
    .toBeGreaterThan(1_400);
  const told = (await last())!;
  expect(told.readableMs).not.toBeNull();
  expect(told.readableMs!).toBeLessThan(told.readyMs - 500);
});

/** One changelog with one entry of an invented mod, named so the old answer and the fresh one are told apart. */
function changes(what: string) {
  return [
    {
      repository: "first-mods",
      changelogs: [
        {
          changelog: "mods/Sample Mod/CHANGELOG.md",
          product: "Sample Mod",
          versionsInAll: 1,
          versions: [
            {
              version: "1.3.0",
              heading: "2026-11-18 - Draft",
              summary: "Boats",
              entries: [
                {
                  version: "1.3.0",
                  section: "Added",
                  text: `**${what}**`,
                  lead: what,
                  aboutSaves: false,
                  commit: "aaaaaaaaaaaa",
                },
              ],
            },
          ],
        },
      ],
    },
  ];
}

async function openChanges(
  page: Page,
  kept: { olderKit: boolean; slow: boolean },
) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    "kept_answer:changes_list": {
      result: {
        at: "2026-12-22T10:00:00Z",
        answer: changes("Boats floated last time."),
        ...kept,
      },
    },
    changes_list: {
      result: changes("Boats float now."),
      progress: [{}],
      pauseMs: 1500,
    },
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Changes", exact: true }).click();
}

test("a page that reads for over a second shows its last answer, and says when another tool kit made it", async ({
  page,
}) => {
  await openChanges(page, { olderKit: true, slow: true });
  await expect(page.getByText("Boats floated last time.")).toBeVisible();
  const note = page.getByText(/^Shown from the last reading/);
  await expect(note).toContainText("tool kit");
  await expect(page.getByText("Boats float now.")).toBeVisible();
  await expect(note).toHaveCount(0);
});

test("a page that is usually quick waits for its fresh answer and never flashes the old one", async ({
  page,
}) => {
  await openChanges(page, { olderKit: false, slow: false });
  // The kept answer has been asked for by now, and the fresh one is still being read.
  await expect(page.getByRole("progressbar").first()).toBeVisible();
  await expect(page.getByText("Boats floated last time.")).toHaveCount(0);
  await expect(page.getByText(/^Shown from the last reading/)).toHaveCount(0);
  await expect(page.getByText("Boats float now.")).toBeVisible();
});
