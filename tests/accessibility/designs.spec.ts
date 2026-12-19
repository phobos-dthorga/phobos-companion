import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/**
 * A made-up design (0.197.0, slice dp-s3): one slice built, one waiting on a go and a question, a sketch and a dropped one. The
 * built one names two test rows, one passed (0.198.0, slice dp-s4).
 */
function slice(id: string, name: string, more: Record<string, unknown> = {}) {
  return {
    id,
    name,
    state: "firm",
    go: "waits",
    built: [],
    pieces: [],
    steps: { designed: true, answered: true, built: false, seenInPlay: null },
    notYet: {
      seenInPlay: "not worked out yet: comes from your test-list verdicts",
    },
    piecesBuilt: 0,
    piecesLive: 0,
    waitsFor: [],
    needsYou: false,
    ...more,
  };
}

const LIST = {
  repositories: [
    {
      repository: "first-mods",
      root: "C:\\Sample\\first-mods",
      projects: [
        {
          id: "lamp",
          title: "Sample lamps",
          records: ["docs/lamps.md"],
          file: "config/designs/lamp.json",
          lastChanged: "2026-12-18",
          slices: [
            slice("lamp-s1", "The first lamp", {
              go: { date: "2026-12-17", words: "Go ahead" },
              built: [{ mod: "Sample Mod", version: "1.2.0" }],
              tests: ["12", "13"],
              seen: { named: 2, passed: 1, partial: 0, failed: 0, missing: [] },
              steps: {
                designed: true,
                answered: true,
                built: true,
                seenInPlay: false,
              },
              notYet: {},
            }),
            slice("lamp-s2", "A coloured lamp", {
              steps: {
                designed: true,
                answered: false,
                built: false,
                seenInPlay: null,
              },
              waitsFor: [
                {
                  kind: "go",
                  id: null,
                  done: false,
                  owner: true,
                  words: "a go",
                },
                {
                  kind: "card",
                  id: "lamp-colour",
                  done: false,
                  owner: true,
                  words: "card lamp-colour",
                },
              ],
              needsYou: true,
            }),
            // Built by a commit and a version (kit 1.292.0), as phobos-rimworld's ho-s5 is: 0.200.0 could not draw it.
            slice("lamp-s5", "The lamp's record", {
              built: [
                { commit: "240f656e7" },
                { mod: "Sample Kit", version: "1.0.0", repository: "kit" },
              ],
              steps: {
                designed: true,
                answered: true,
                built: true,
                seenInPlay: null,
              },
            }),
            slice("lamp-s3", "A lamp that dims", { state: "sketch" }),
            slice("lamp-s4", "A lamp that sings", {
              state: "dropped",
              why: "too loud",
            }),
          ],
        },
      ],
    },
  ],
};

async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    designs_list: { result: LIST },
    decisions_list: { result: { waiting: 0, repositories: [] } },
  });
  await page.goto("/");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("Designs", () => {
  test("Home gives the slice that needs you a row, which opens Designs at it", async ({
    page,
  }) => {
    await open(page);
    const note = page.getByRole("listitem", {
      name: "Slice lamp-s2 of Sample lamps",
    });
    await expect(note).toContainText(
      "Waits on you for a go; card lamp-colour.",
    );
    await note.getByRole("button", { name: "Open in Designs" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "How far along each design is",
    );
    await expect(
      page.getByText("3 slices: 2 built, 0 seen in play, 1 waiting"),
    ).toBeVisible();
    await expect(page.locator("#slice-first-mods\\/lamp-s2")).toHaveClass(
      /focused/,
    );
    await audit(page);
  });

  test("steps carry their words, sketches show, and dropped ones wait behind Show all", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "How far along each design is",
    );
    await expect(page.getByText("Built: done").first()).toBeAttached();
    await expect(
      page
        .getByText("Seen in play: not worked out yet", { exact: false })
        .first(),
    ).toBeAttached();
    await expect(page.getByText("A lamp that dims")).toBeVisible();
    await expect(page.getByText("A lamp that sings")).toHaveCount(0);
    await page.getByLabel("Show dropped and merged slices too").check();
    await expect(page.getByText("dropped, too loud")).toBeVisible();
    await audit(page);
  });

  test("seen in play counts the passed test rows, and each row is a button for Tests", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    const row = page.locator("#slice-first-mods\\/lamp-s1");
    await expect(row).toContainText("1/2");
    await expect(
      row.getByText("Seen in play: 1 of 2 test rows passed"),
    ).toBeAttached();
    await expect(
      row.getByRole("button", { name: "Test row 12, on Tests" }),
    ).toBeVisible();
    await expect(
      row.getByRole("button", { name: "Test row 13, on Tests" }),
    ).toBeVisible();
    await audit(page);
  });

  test("a slice built by a commit draws beside a version (0.201.0, the owner's screen note of 20 Dec 2026)", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    const row = page.locator("#slice-first-mods\\/lamp-s5");
    await expect(
      row.getByRole("button", { name: "Commit 240f656e7" }),
    ).toBeVisible();
    await expect(
      row.getByRole("button", { name: "Sample Kit 1.0.0" }),
    ).toBeVisible();
    await audit(page);
  });

  test("a question it waits on opens Decisions", async ({ page }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    await page.getByRole("button", { name: "card lamp-colour" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Decisions waiting for you",
    );
  });
});
