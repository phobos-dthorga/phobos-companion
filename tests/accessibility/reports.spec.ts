import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  asks,
  chooseGame,
  healthyKit,
  keepSentNotes,
  mockHost,
  sampleHome,
  savedNote,
  sentNote,
} from "./host";

const CONTROL_MIN_PX = 44;

const catalogue = {
  result: [
    {
      command: "sample-save",
      report: "summary",
      question: "What's in my save?",
    },
    { command: "sample-log", report: null, question: "Why did it log errors?" },
  ],
};

function sampleReport(rows: number) {
  return {
    format: 1,
    title: "Sample report",
    lines: ["An opening line that says what was read."],
    blocks: [],
    sections: [
      {
        heading: "Sample table",
        level: 2,
        blocks: [
          {
            type: "table",
            headers: ["Name", "Share"],
            rows: [
              ["Apple", "5%"],
              ["Pear", "12.5%"],
              ["Plum", "1%"],
              ...Array.from({ length: rows - 3 }, (_, i) => [
                `Extra ${i}`,
                "2%",
              ]),
            ],
            values: [
              [null, 5],
              [null, 12.5],
              [null, 1],
              ...Array.from({ length: rows - 3 }, () => [null, 2]),
            ],
            total: 8,
          },
        ],
      },
      {
        heading: "Sample notes",
        level: 2,
        blocks: [
          { type: "text", text: "A paragraph from the report." },
          { type: "bullets", items: ["First point", "Second point"] },
          { type: "code", language: "text", lines: ["line one", "line two"] },
        ],
      },
    ],
  };
}

const ready = (rows: number) => ({
  result: {
    report: sampleReport(rows),
    command_line: "python -m phobos_modkit sample-save summary --top 100",
  },
});

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function openReports(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample today",
  );
  await page.getByRole("button", { name: "Reports", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "What do you want to know about First Sample?",
  );
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`reports ${name}`, () => {
    test.use({ viewport });

    test.describe("with reports", () => {
      test.beforeEach(async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await mockHost(page, {
          home_status: { result: sampleHome() },
          kit_status: healthyKit,
          report_catalogue: catalogue,
          run_report: ready(3),
          run_report_more: ready(8),
        });
        await openReports(page);
      });

      test("lists questions and passes the audit", async ({ page }) => {
        await expect(
          page.getByRole("button", { name: "What's in my save?" }),
        ).toBeVisible();
        await audit(page);
      });

      test("opens a report from the keyboard and moves there", async ({
        page,
      }) => {
        await page.getByRole("button", { name: "What's in my save?" }).focus();
        await page.keyboard.press("Enter");
        const heading = page.getByRole("heading", { level: 1 });
        await expect(heading).toContainText("What's in my save?");
        await expect(heading).toBeFocused();
        await expect(page.locator(".canvas")).toContainText(
          "An opening line that says what was read.",
        );
        await expect(page.locator(".canvas")).toContainText("First point");
        await page.screenshot({
          path: `artifacts/report-${name}.png`,
          fullPage: true,
        });
      });

      test.describe("an open report", () => {
        test.beforeEach(async ({ page }) => {
          await page
            .getByRole("button", { name: "What's in my save?" })
            .click();
          await expect(page.locator("table")).toBeVisible();
        });

        test("passes the audit and holds its layout", async ({ page }) => {
          await audit(page);
          await noSidewaysScroll(page);
          await asks(
            page,
            "the answer to “What's in my save?”",
            "What does this tell me, and is there anything to do?",
          );
        });

        test("keeps every control big enough", async ({ page }) => {
          // The page list's 40 px rows are the owner's one exception (0.66.0; shell.spec.ts checks them).
          const heights = await page
            .locator("button:not(.rail .page)")
            .evaluateAll((all) =>
              all.map((b) => b.getBoundingClientRect().height),
            );
          expect(Math.min(...heights)).toBeGreaterThanOrEqual(CONTROL_MIN_PX);
        });

        test("sorts a column of percentages as numbers", async ({ page }) => {
          await page.getByRole("button", { name: "Share" }).click();
          const firstColumn = page.locator("tbody tr td:first-child");
          await expect(firstColumn).toHaveText(["Pear", "Apple", "Plum"]);
          await expect(
            page.getByRole("columnheader", { name: /Share/ }),
          ).toHaveAttribute("aria-sort", "descending");
          await page.getByRole("button", { name: /Share/ }).click();
          await expect(firstColumn).toHaveText(["Plum", "Apple", "Pear"]);
        });

        test("says how much is shown, and shows more", async ({ page }) => {
          await expect(page.locator(".canvas")).toContainText(
            "Showing 3 of 8.",
          );
          await page.getByRole("button", { name: "Show more" }).click();
          await expect(page.locator("tbody tr")).toHaveCount(8);
          await expect(
            page.getByRole("button", { name: "Show more" }),
          ).toHaveCount(0);
        });

        test("copies the command and says so", async ({ page }) => {
          await page.getByRole("button", { name: "Copy as command" }).click();
          await expect(page.locator(".toolbar")).toContainText("Copied.");
          const text = await page.evaluate(() =>
            navigator.clipboard.readText(),
          );
          expect(text).toBe(
            "python -m phobos_modkit sample-save summary --top 100",
          );
        });

        test("goes back to the list", async ({ page }) => {
          await page.getByRole("button", { name: "Back to the list" }).click();
          await expect(
            page.getByRole("button", { name: "Why did it log errors?" }),
          ).toBeVisible();
        });
      });

      test("changing game goes back to that game's list", async ({ page }) => {
        await page.getByRole("button", { name: "What's in my save?" }).click();
        await expect(page.locator("table")).toBeVisible();
        await chooseGame(page, "Second Sample");
        await expect(page.getByRole("heading", { level: 1 })).toContainText(
          "What do you want to know about Second Sample?",
        );
      });
    });

    test("a wide table keeps its words whole and scrolls", async ({ page }) => {
      const headers = Array.from({ length: 14 }, (_, i) => `Column ${i}`);
      const words = headers.map(() => "Humanlike");
      const report = sampleReport(3);
      report.sections = [
        {
          heading: "Wide",
          level: 2,
          blocks: [
            {
              type: "table",
              headers,
              rows: [words],
              values: [headers.map(() => null)],
              total: 1,
            } as never,
          ],
        },
      ];
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        report_catalogue: catalogue,
        run_report: { result: { report, command_line: "x" } },
      });
      await openReports(page);
      await page.getByRole("button", { name: "What's in my save?" }).click();
      const firstCell = page.locator("tbody td").first();
      await expect(firstCell).toHaveText("Humanlike");
      const lines = await firstCell.evaluate((cell) => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        return range.getClientRects().length;
      });
      expect(lines).toBe(1);
      const scrolls = await page
        .locator(".scroll")
        .evaluate((box) => box.scrollWidth > box.clientWidth);
      expect(scrolls).toBe(true);
      await noSidewaysScroll(page);
      await audit(page);
    });

    test("a chart is drawn, named, and its numbers are a click away", async ({
      page,
    }) => {
      const names = ["Ash", "Birch", "Cedar", "Damson", "Elder", "Fir"];
      const levels = [0, 4.5, 12.5, 27, 48, 81];
      const band = (level: number) =>
        level < 5 ? 0 : level < 20 ? 1 : level < 35 ? 2 : 3;
      const report = sampleReport(3);
      report.sections = [
        {
          heading: "Who is closest to breaking",
          level: 2,
          blocks: [
            {
              type: "chart",
              kind: "bar",
              title: "Mood against breaking point",
              description: "Each pawn's mood, coloured by risk.",
              unit: "%",
              value_label: "Mood",
              stacked: true,
              categories: names,
              series: (
                [
                  ["Extreme break risk", "risk"],
                  ["Major break risk", "accent"],
                  ["Minor break risk", "comparison"],
                  ["Fine", "success"],
                ] as const
              ).map(([label, role], index) => ({
                label,
                role,
                values: levels.map((l) => (band(l) === index ? l : null)),
              })),
              lines: [
                { label: "Minor break", value: 35, role: "comparison" },
                { label: "Major break", value: 20, role: "accent" },
                { label: "Extreme break", value: 5, role: "risk" },
              ],
            } as never,
          ],
        },
      ];
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        report_catalogue: catalogue,
        run_report: { result: { report, command_line: "x" } },
      });
      await openReports(page);
      await page.getByRole("button", { name: "What's in my save?" }).click();
      const picture = page.getByRole("img", {
        name: /Chart: Mood against breaking point/,
      });
      await expect(picture).toBeVisible();
      await expect(picture.locator("svg")).toHaveCount(1);
      await expect(picture.locator("svg")).toContainText("48%");
      const key = page.getByRole("list", {
        name: "What the colours and lines mean",
      });
      await expect(key).toContainText("Extreme break risk");
      await expect(key).toContainText("Dashed line: Minor break at 35%");
      const toggle = page.getByRole("button", { name: "Show the numbers" });
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await page.screenshot({
        path: `artifacts/chart-${name}.png`,
        fullPage: true,
      });
      await toggle.click();
      await expect(
        page.getByRole("button", { name: "Hide the numbers" }),
      ).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator("tbody tr")).toHaveCount(names.length);
      await expect(page.locator("tbody tr").first()).toContainText(
        "Extreme break risk",
      );
      await noSidewaysScroll(page);
      await audit(page);
    });

    test("a game with no reports says so", async ({ page }) => {
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        report_catalogue: { result: [] },
      });
      await openReports(page);
      await expect(page.locator(".canvas")).toContainText(
        "No reports for First Sample yet.",
      );
      await audit(page);
    });

    test("a report that fails says what happened and offers another go", async ({
      page,
    }) => {
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        report_catalogue: catalogue,
        run_report: {
          failure: { code: "tool_failed", detail: "No save was found." },
        },
        save_screen_note: savedNote,
      });
      await keepSentNotes(page);
      await openReports(page);
      await page.getByRole("button", { name: "What's in my save?" }).click();
      const canvas = page.locator(".canvas");
      await expect(canvas).toContainText(
        "The tool kit started but stopped with an error.",
      );
      await expect(canvas).toContainText("Nothing was changed.");
      await expect(
        page.getByRole("button", { name: "Try again" }),
      ).toBeVisible();
      await audit(page);

      // Whatever goes wrong, on any page, can be asked about, its details included (0.132.0).
      await page
        .getByRole("button", {
          name: "Ask an agent session about the problem “The tool kit started but stopped with an error.”",
        })
        .click();
      await expect(page.getByLabel("What do you want to ask?")).toHaveValue(
        "What went wrong here, and how do I fix it?",
      );
      await page.getByRole("button", { name: "Save the note" }).click();
      const note = await sentNote(page);
      expect(note.shown).toContain("tool_failed: No save was found.");
    });
  });
}

test.describe("Look up (0.106.0)", () => {
  test("looks one definition up three ways, and says when a game's tools can't", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      report_catalogue: catalogue,
      look_up: {
        result: {
          available: true,
          ok: true,
          refusal: null,
          report: {
            ...sampleReport(2),
            title: "Def Sample_Thing, with every patch applied",
          },
          data: null,
        },
      },
    });
    await openReports(page);
    await page.getByRole("tab", { name: "Look up" }).click();
    const name = page.getByLabel("A definition's name");
    await page.getByRole("button", { name: "As patched" }).click();
    await expect(
      page.getByText("Type a definition's name first"),
    ).toBeVisible();
    await name.fill("Sample_Thing");
    await page.getByRole("button", { name: "As patched" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Def Sample_Thing, with every patch applied",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "As patched" }),
    ).toHaveAttribute("aria-pressed", "true");
    await audit(page);
    await noSidewaysScroll(page);
  });

  test("a game whose tools have no look-up is told so in words", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      report_catalogue: catalogue,
      look_up: {
        result: {
          available: false,
          ok: false,
          refusal: null,
          report: null,
          data: null,
        },
      },
    });
    await openReports(page);
    await page.getByRole("tab", { name: "Look up" }).click();
    await page.getByLabel("A definition's name").fill("Anything");
    await page.getByRole("button", { name: "Who defines it" }).click();
    await expect(page.getByText("can't look definitions up yet")).toBeVisible();
    await audit(page);
  });
});
