import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  healthyKit,
  keepSentNotes,
  mockHost,
  sampleHome,
  savedNote,
  sentNote,
} from "./host";
import { comeBack, remembers } from "./remembering";

const CONTROL_MIN_PX = 44;

/** An invented recording, for the audit only. The program itself never shows sample data. */
const finding = {
  text: "The main thread stalled for 2,445 ms in Boats.Hull.Float, 21.1 s in; caused by Sample Boats 99.5%.",
  role: "risk",
  value: 2445,
  unit: "ms",
  refs: [
    {
      kind: "method",
      id: "Boats.Hull.Float",
      of: "Sample Boats",
      of_kind: "mod",
    },
    { kind: "mod", id: "Sample Boats", package: "sample.boats" },
  ],
};

const summary = {
  recording: "20261118-081449-a-sample-raid",
  label: "a sample raid",
  recorded_at: "2026-11-18 08:14:49",
  seconds: 30,
  game: { ticks_a_second: 570, frames_a_second: 55 },
  findings: [finding],
};

const older = {
  ...summary,
  recording: "20261117-190038-calm",
  label: "calm",
  recorded_at: "2026-11-17 19:00:38",
  findings: [],
};

const report = {
  format: 1,
  title: "sample-perf: 20261118-081449-a-sample-raid",
  facts: [
    { label: "Recorded", value: "2026-11-18 08:14:49" },
    { label: "Ticks a second", value: "570" },
  ],
  lines: ["Recorded 30 s of the sample game."],
  blocks: [{ type: "findings", items: [finding] }],
  sections: [
    {
      heading: "Ticking: who caused the time",
      level: 2,
      blocks: [
        {
          type: "table",
          headers: ["Caused by", "Share"],
          rows: [
            ["Sample Boats", "57.1%"],
            ["First Sample", "30.0%"],
          ],
          values: [
            [null, 57.1],
            [null, 30],
          ],
          total: 2,
          refs: [
            [
              {
                kind: "mod",
                id: "Sample Boats",
                column: 0,
                package: "sample.boats",
              },
            ],
            [],
          ],
        },
      ],
    },
  ],
};

const reading = (data: unknown, shown: unknown = null) => ({
  result: {
    available: true,
    report: shown,
    data,
    command_line: "python -m phobos_modkit sample-perf report",
  },
});

async function open(page: Page, available = true) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    performance_list: available
      ? reading({ recordings: [summary, older] })
      : {
          result: {
            available: false,
            report: null,
            data: null,
            command_line: "",
          },
        },
    performance_report: reading({ recording: summary.recording }, report),
    performance_look: reading({}, report),
    save_screen_note: savedNote,
  });
  await keepSentNotes(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Shift+F");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Where First Sample spends its time",
  );
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

async function smallControls(page: Page) {
  return page
    .locator("main")
    .evaluate(
      (root, min) =>
        [...root.querySelectorAll("button, summary, input")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height < min).length,
      CONTROL_MIN_PX,
    );
}

async function overflow(page: Page) {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Performance page, ${name}`, () => {
    test.use({ viewport });

    test("leads with what matters, each finding and row linked to where to act", async ({
      page,
    }) => {
      await open(page);
      const main = page.locator("main");
      await expect(main).toContainText("Read this first");
      await expect(
        page.getByRole("list", {
          name: "What matters most, most important first",
        }),
      ).toContainText("stalled for 2,445 ms");
      await expect(
        page.getByRole("button", {
          name: "Read Boats.Hull.Float on the Code map",
        }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("button", { name: "Open Sample Boats in the Mod list" })
          .first(),
      ).toBeVisible();
      await expect(main).toContainText("Recordings kept, newest first");
      await expect(main).toContainText("570 ticks a second");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    });

    test("whose code it is: what players and the uploader say, for a Workshop mod the findings name", async ({
      page,
    }) => {
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        performance_list: reading({ recordings: [summary, older] }),
        performance_report: reading({ recording: summary.recording }, report),
        mod_list_mods: {
          result: {
            game: "first",
            name: "First Sample",
            supported: true,
            version: "1.7",
            mods: [
              {
                key: "sample.boats_steam",
                id: "sample.boats",
                name: "Sample Boats",
                source: "workshop",
                workshop_id: "123456",
                authors: "A. Sample",
                versions: ["1.7"],
                needs: [],
              },
            ],
            lists: [],
            running: [],
            notes: [],
          },
        },
        players_say: {
          result: {
            available: true,
            ok: true,
            refusal: null,
            report: {
              format: 1,
              title: "Workshop research",
              lines: ["Updated 3 days ago."],
              blocks: [],
              sections: [
                {
                  heading: "The uploader's latest replies",
                  level: 2,
                  blocks: [{ type: "text", text: "Looking into it." }],
                },
              ],
            },
            data: {},
          },
        },
      });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.keyboard.press("Shift+F");
      const panel = page.getByRole("region", { name: "Whose code it is" });
      await expect(panel).toContainText("Sample Boats");
      await audit(page);
      await panel.getByRole("button", { name: "What players say" }).click();
      const dialog = page.getByRole("dialog", {
        name: "What players say about Sample Boats",
      });
      await expect(dialog).toContainText("The uploader's latest replies");
      await audit(page);
      await dialog.getByRole("button", { name: "Close" }).click();
      expect(await smallControls(page)).toBe(0);
    });

    test("Ask a session asks about the recording, or a Look closer answer, by the recording's name (0.131.0)", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("button", {
          name: `Ask a session about recording ${summary.recording}`,
        })
        .click();
      const dialog = page.getByRole("dialog", {
        name: `A question about recording ${summary.recording}`,
      });
      await expect(dialog.getByLabel("What do you want to ask?")).toHaveValue(
        "Does anything here need fixing, and whose is it?",
      );
      await audit(page);
      await dialog.getByRole("button", { name: "Save the note" }).click();
      const note = await sentNote(page);
      expect(note.page).toBe("Performance");
      expect(note.shown).toContain("stalled for 2,445 ms");
      expect(note.shown).toContain("Ticking: who caused the time");
      expect(note.shown).toContain("57.1%");

      await page.getByRole("button", { name: "One mod", exact: true }).click();
      await page.getByLabel("A mod's name").fill("Sample Boats");
      await page.getByRole("button", { name: "Look", exact: true }).click();
      await page
        .getByRole("button", {
          name: `Ask a session about One mod (Sample Boats), recording ${summary.recording}`,
        })
        .click();
      await expect(page.getByLabel("What do you want to ask?")).toHaveValue(
        "What does this tell us?",
      );
      await audit(page);
      await page.getByRole("button", { name: "Cancel" }).click();
      await page
        .getByRole("button", { name: "Our mods across every recording" })
        .click();
      await expect(
        page.getByRole("button", {
          name: `Ask a session about Our mods across every recording, recording ${summary.recording}`,
        }),
      ).toBeVisible();
      expect(await smallControls(page)).toBe(0);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    });

    test("asks first before recording, every time", async ({ page }) => {
      await open(page);
      await page
        .getByRole("button", { name: /^Record for 30 seconds/ })
        .click();
      const card = page.getByRole("group", {
        name: "Record the running game?",
      });
      await expect(card).toContainText("Is your game saved?");
      await expect(card).toContainText("Nothing in the game is changed");
      await audit(page);
      await card.getByRole("button", { name: "Not now" }).click();
      await expect(card).toHaveCount(0);
    });

    test("Home says when the newest recording found a risk, and opens it", async ({
      page,
    }) => {
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        performance_costs: reading({
          newest: summary.recording,
          recorded_at: summary.recorded_at,
          label: summary.label,
          first_finding: finding,
          recordings: 2,
          own: {
            pattern: "D'thorga*",
            share: 2.6,
            earlier_middle: 0.1,
            note: "**up 2.5 points** on the earlier middle (0.1%)",
          },
          mods: [],
          methods: [],
          game: {},
        }),
        performance_list: reading({ recordings: [summary, older] }),
        performance_report: reading({ recording: summary.recording }, report),
      });
      await page.goto("/");
      const note = page.getByRole("listitem", {
        name: "The newest performance recording",
      });
      await expect(note).toContainText("stalled for 2,445 ms");
      await expect(note).toContainText("Our own mods took 2.6% of ticking");
      await audit(page);
      await note.getByRole("button", { name: "Open it" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Where First Sample spends its time",
      );
    });

    test("before the first recording, Home and the Mod list stand and show no costs (0.122.1)", async ({
      page,
    }) => {
      const refused = {
        failure: {
          code: "tool_failed",
          detail:
            "No recordings in K:/cache/rimworld-perf. Make one with: rimworld-perf record",
        },
      };
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        performance_costs: refused,
        performance_list: reading({ recordings: [] }),
      });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(
        page.getByRole("listitem", {
          name: "The newest performance recording",
        }),
      ).toHaveCount(0);
      await page.keyboard.press("Shift+F");
      await expect(page.locator("main")).toContainText(
        "No recordings are kept yet.",
      );
      await audit(page);
    });

    test("says so when the game's tools have no recordings", async ({
      page,
    }) => {
      await open(page, false);
      await expect(page.locator("main")).toContainText(
        "no performance recordings for First Sample",
      );
      await audit(page);
    });
  });
}

test("a recording's label stands there after a power cut (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await page.keyboard.press("Shift+F");
  const label = page.locator(".label-field textarea").first();
  await label.fill("Raid at dusk");
  await comeBack(page);
  await expect(label).toHaveValue("Raid at dusk");
});
