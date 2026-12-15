import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, sampleHome } from "./host";

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

/** Home's note after a crash (0.105.0): crashes since you last looked, and the look after an unexpected shutdown. */
test.describe("After a crash on Home (0.105.0)", () => {
  test("names the crashes, looks once after the shutdown, and Got it puts the crashes away", async ({
    page,
  }) => {
    // A fixed clock, so the stand-in crash is within the last week whatever today's date is.
    await page.clock.setFixedTime(new Date("2026-11-27T09:00:00Z"));
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      crash_status: {
        result: {
          lastShutdown: "2026-11-22T15:24:15+00:00",
          lastCheck: null,
          due: true,
          days: 6,
          dumps: [
            {
              file: "Sample.exe.70556.dmp",
              program: "Sample",
              time: "2026-11-23T13:02:24+00:00",
              size: 73314872,
            },
          ],
        },
      },
      crash_put_back: {
        result: { restored: ["Sample/mods/Version.txt"], files: [] },
      },
      crash_look_now: {
        result: {
          lastShutdown: "2026-11-22T15:24:15+00:00",
          days: 6,
          files: [
            {
              path: "~\Sample\mods\Version.txt",
              kind: "tracked",
              repository: "~\Sample",
              size: 12,
              advice:
                "git's last commit holds a real copy: `zeroed restore --apply` writes it back.",
              restorable: true,
              what: "all zero bytes (12 bytes)",
              claimedBy: null,
            },
          ],
        },
      },
    });
    await page.goto("/");
    const crashed = page.getByRole("listitem", { name: "A program crashed" });
    const look = page.getByRole("listitem", {
      name: "After the unexpected shutdown",
    });
    await expect(crashed).toContainText(
      "A program crashed since you last looked",
    );
    await expect(crashed).toContainText("Sample,");
    await expect(look).toContainText("damaged one file");
    await look.getByText("The file and what puts it right").click();
    await expect(look).toContainText("Version.txt");
    await expect(look).toContainText("all zero bytes (12 bytes)");
    await audit(page);
    await asks(
      page,
      "the crash Windows noted",
      "Why did this happen, and will it happen again?",
    );
    await asks(
      page,
      "the files a sudden shutdown damaged",
      "What should I do about these files?",
    );
    await crashed.getByRole("button", { name: "Got it" }).click();
    await expect(crashed).toHaveCount(0);
    await expect(look).toContainText("damaged one file");
    // Put back (0.123.0; the owner's answer "A Put back button, after a yes"): asks first, then the note says what was done.
    await look
      .getByRole("button", { name: "Put back the one git keeps…" })
      .click();
    const card = page.getByRole("group", {
      name: "Put back the files git keeps?",
    });
    await expect(card).toContainText("last commit");
    await audit(page);
    await card.getByRole("button", { name: "Yes, put them back" }).click();
    const done = page.getByRole("listitem", {
      name: "Put back after the crash",
    });
    await expect(done).toContainText(
      "One file was put back from the last commit.",
    );
    await expect(look).toHaveCount(0);
    await audit(page);
  });

  // 0.190.0 (phobos-modkit 1.268.0): Steam took a game's Workshop mods after the cut, as it did on 15 Dec 2026.
  test("names a game whose Workshop mods went, says how they come back, and restores them from the safe copies after a yes", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      crash_status: {
        result: {
          lastShutdown: "2026-12-15T09:26:00+00:00",
          lastCheck: null,
          due: true,
          days: 3,
          dumps: [],
        },
      },
      crash_restore_workshop: {
        result: {
          game: "Sample",
          folder: "C:\\Steam\\steamapps\\workshop\\content\\999001",
          restored: 40,
          same: 0,
          kept: 2,
          mods: 12,
        },
      },
      crash_look_now: {
        result: {
          lastShutdown: "2026-12-15T09:26:00+00:00",
          days: 3,
          files: [],
          workshop: [
            {
              game: "Sample",
              appId: 999001,
              folder: "C:\\Steam\\steamapps\\workshop\\content\\999001",
              items: null,
              steamRecord: null,
              copied: 12,
              copiedAt: "2026-12-15T05:00:00+00:00",
              restorable: true,
              problems: ["Its Workshop folder is gone."],
              recover: [
                "Steam downloads it again.",
                "Or from the safe copies (12 mods).",
              ],
            },
          ],
        },
      },
    });
    await page.goto("/");
    const gone = page.getByRole("listitem", {
      name: /Workshop mods are gone/,
    });
    await expect(gone).toContainText("Its Workshop folder is gone.");
    await expect(gone).toContainText("Steam downloads it again.");
    await expect(
      page.getByRole("listitem", { name: "After the unexpected shutdown" }),
    ).toHaveCount(0);
    await audit(page);
    await gone
      .getByRole("button", {
        name: "Restore the 12 mods from your safe copies…",
      })
      .click();
    const card = page.getByRole("group", {
      name: "Restore the Workshop mods from your safe copies?",
    });
    await expect(card).toContainText("Close Steam first");
    await audit(page);
    await card.getByRole("button", { name: "Yes, restore them" }).click();
    await expect(gone).toContainText("40 files were copied back.");
    await expect(gone).toContainText("2 that differ from your copy");
    await audit(page);
  });

  test("says nothing when nothing crashed and no look is due", async ({
    page,
  }) => {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
    });
    await page.goto("/");
    await expect(
      page.getByRole("listitem", { name: "A program crashed" }),
    ).toHaveCount(0);
  });
});
