import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  asks,
  healthyKit,
  keepSentNotes,
  mockHost,
  sampleHome,
  sentNote,
} from "./host";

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
  games: { "first-mods": "first", kit: "tools" },
  repositories: [
    {
      repository: "first-mods",
      root: "C:\\Sample\\first-mods",
      projects: [
        {
          id: "lamp",
          title: "Sample lamps",
          // Named twice on purpose (0.233.2): the page draws it once.
          records: ["docs/lamps.md", "docs/lamps.md"],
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
              rows: ["L2", "L3"],
            }),
            // Built by a commit and a version (kit 1.292.0), as phobos-rimworld's ho-s5 is: 0.200.0 could not draw it.
            slice("lamp-s5", "The lamp's record", {
              built: [
                { commit: "240f656e7" },
                { mod: "Sample Kit", version: "1.0.0", repository: "kit" },
              ],
              // Rows in other repositories' test lists (kit 1.310.0, slice dp-s6): one on the list, one not on this PC.
              tests: [
                { repository: "kit", row: "3" },
                { repository: "gone", row: "4" },
              ],
              seen: {
                named: 2,
                passed: 0,
                partial: 0,
                failed: 0,
                missing: [],
                unread: ["gone 4"],
              },
              steps: {
                designed: true,
                answered: true,
                built: true,
                seenInPlay: false,
              },
              notYet: {},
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

/** The same list with a design whose every slice is built and no sketch left (0.224.0), changed after the lamps. */
const WITH_FINISHED = {
  ...LIST,
  repositories: [
    {
      ...LIST.repositories[0]!,
      projects: [
        {
          id: "bell",
          title: "Sample bells",
          records: ["docs/bells.md"],
          file: "config/designs/bell.json",
          lastChanged: "2026-12-20",
          slices: [
            slice("bell-s1", "The first bell", {
              built: [{ mod: "Sample Mod", version: "1.1.0" }],
              steps: {
                designed: true,
                answered: true,
                built: true,
                seenInPlay: null,
              },
            }),
            slice("bell-s2", "A bell that swims", {
              state: "dropped",
              why: "too wet",
            }),
          ],
        },
        {
          ...LIST.repositories[0]!.projects[0]!,
          slices: LIST.repositories[0]!.projects[0]!.slices.map((one) =>
            one.id === "lamp-s2"
              ? {
                  ...one,
                  waitsFor: [
                    ...one.waitsFor,
                    {
                      kind: "slice",
                      id: "bell-s1",
                      done: true,
                      owner: false,
                      words: "bell-s1",
                    },
                  ],
                }
              : one,
          ),
        },
      ],
    },
  ],
};

/** lamp-s2's handoff to plan, as the kit's `design-progress handoff` gives it (0.202.0, slice ho-s4). */
const HANDOFF = {
  report: {
    title: "Hand off to plan: lamp-s2, A coloured lamp",
    facts: [],
    lines: [
      "A handoff for a session in first-mods, from config/designs/lamp.json.",
      "**lamp-s2 has no go from the owner. Plan it and write its cards; never build it.**",
    ],
    blocks: [],
    sections: [
      {
        heading: "1. What to build",
        level: 2,
        blocks: [
          {
            type: "bullets",
            items: [
              "lamp-s2: A coloured lamp",
              "Record docs/lamps.md, rows L2, L3",
            ],
          },
        ],
      },
    ],
  },
  data: {
    ok: true,
    mode: "plan",
    stops: [],
    repository: "first-mods",
    slice: { id: "lamp-s2", name: "A coloured lamp", rows: ["L2", "L3"] },
    project: {
      id: "lamp",
      title: "Sample lamps",
      file: "config/designs/lamp.json",
      records: ["docs/lamps.md"],
    },
  },
};

function entry(
  id: string,
  name: string,
  wave: number,
  clashes: unknown[] = [],
  more: Record<string, unknown> = {},
) {
  return {
    repository: "first-mods",
    project: "lamp",
    projectTitle: "Sample lamps",
    id,
    name,
    file: "config/designs/lamp.json",
    touches: ["src/Lamps/"],
    knowsTouches: true,
    clashes,
    wave,
    ...more,
  };
}

/** Two waves: lamp-s2 now, and a slice changing the same files after it, with a claim held on the mod's next version. */
const PLAN = {
  waves: [
    [
      entry("lamp-s2", "A coloured lamp", 1, [
        {
          kind: "held",
          hard: false,
          by: "another-session",
          hours: 0.2,
          words: "Held by another-session, 12 min: first-mods Sample Mod 1.3.0",
          slice: { repository: "first-mods", id: "lamp-s2" },
          with: null,
        },
      ]),
      entry("lamp-s7", "A lamp with no list of files", 1, [], {
        touches: [],
        knowsTouches: false,
      }),
    ],
    [
      entry("lamp-s6", "A brighter lamp", 2, [
        {
          kind: "files",
          hard: true,
          words: "Both change src/Lamps/ (with first-mods lamp-s2)",
          slice: { repository: "first-mods", id: "lamp-s6" },
          with: { repository: "first-mods", id: "lamp-s2" },
        },
      ]),
    ],
  ],
  heldBack: [
    {
      repository: "first-mods",
      project: "lamp",
      projectTitle: "Sample lamps",
      id: "lamp-s8",
      name: "A lamp in a picture",
      waitsOn: ["a picture request"],
    },
  ],
  waitingForGo: [
    {
      repository: "first-mods",
      project: "lamp",
      projectTitle: "Sample lamps",
      id: "lamp-s9",
      name: "A lamp that waits",
    },
  ],
  sameMod: [
    {
      mod: "Sample Mod",
      repository: null,
      slices: [
        { repository: "first-mods", id: "lamp-s2", wave: 1 },
        { repository: "first-mods", id: "lamp-s6", wave: 2 },
      ],
    },
  ],
  limit: "The waves are a greedy sort.",
};

/** The sample home, with a set of tools beside its games: the entry "kit" is under. */
function homeWithTools() {
  const home = sampleHome();
  const tools = {
    ...home.games[0],
    id: "tools",
    name: "Sample Tools",
    kind: "tools",
    repositories: ["kit"],
  };
  return { ...home, games: [...home.games, tools] };
}

async function open(page: Page, more: Parameters<typeof mockHost>[1] = {}) {
  await mockHost(page, {
    home_status: { result: homeWithTools() },
    test_lists: { result: [] },
    kit_status: healthyKit,
    designs_list: { result: LIST },
    designs_handoff: { result: HANDOFF },
    designs_plan: { result: PLAN },
    designs_queue_add: {
      result: {
        ok: true,
        handoff: {
          id: "20261220-101500-lamp-s2",
          repository: "first-mods",
          slice: "lamp-s2",
        },
      },
    },
    decisions_list: { result: { waiting: 0, repositories: [] } },
    ...more,
  });
  await keepSentNotes(page);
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

  test("a finished design waits in a fold at the foot, and a link to a slice in it opens the fold (0.224.0)", async ({
    page,
  }) => {
    await open(page, { designs_list: { result: WITH_FINISHED } });
    await page.keyboard.press("Shift+L");
    await expect(
      page.getByRole("heading", { level: 2, name: "Sample lamps" }),
    ).toBeVisible();
    const bells = page.getByRole("heading", { level: 2, name: "Sample bells" });
    await expect(bells).toBeHidden();
    const fold = page.getByText("1 finished design");
    await fold.click();
    await expect(bells).toBeVisible();
    await expect(
      page.getByText("Every slice of these is built, and no sketch is left."),
    ).toBeVisible();
    await audit(page);
    await fold.click();
    await expect(bells).toBeHidden();
    await page.getByRole("button", { name: "bell-s1" }).click();
    await expect(bells).toBeVisible();
    await expect(page.locator("#slice-first-mods\\/bell-s1")).toHaveClass(
      /focused/,
    );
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

  test("a row in another repository's test list opens Tests under that repository's entry, and one not on this PC is only words (0.206.0)", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    const row = page.locator("#slice-first-mods\\/lamp-s5");
    await expect(
      row.getByText(
        "Seen in play: 0 of 2 test rows passed, 1 in a repository or test list not on this computer",
      ),
    ).toBeAttached();
    await expect(row.getByText("gone 4", { exact: true })).toBeVisible();
    await expect(row.getByRole("button", { name: /gone 4/ })).toHaveCount(0);
    await row
      .getByRole("button", {
        name: "kit 3: test row 3 of kit, on Tests",
      })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "What's waiting for you in Sample Tools",
    );
    await expect(page.getByText("Things to look at on screen")).toBeVisible();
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

  test("a record a list names twice is drawn once, and the page still draws (0.233.2, the owner's screen note of 30 Dec 2026)", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    await expect(page.locator("#slice-first-mods\\/lamp-s1")).toBeVisible();
    await expect(page.getByText("docs/lamps.md", { exact: true })).toHaveCount(
      1,
    );
  });

  test("a question it waits on opens Decisions", async ({ page }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    await page.getByRole("button", { name: "card lamp-colour" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Decisions waiting for you",
    );
  });

  test("Hand off opens the slice's prompt under its row and copies it; a built slice says why it has none (0.202.0)", async ({
    page,
  }) => {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    await page.keyboard.press("Shift+L");
    const built = page.locator("#slice-first-mods\\/lamp-s1");
    await expect(
      built.getByRole("button", { name: "Hand off" }),
    ).toBeDisabled();
    await expect(built.getByText("Built: nothing to hand off.")).toBeVisible();
    const row = page.locator("#slice-first-mods\\/lamp-s2");
    await row.getByRole("button", { name: "Hand off to plan" }).click();
    const handoff = page.getByRole("region", {
      name: "The handoff for lamp-s2",
    });
    await expect(handoff).toContainText(
      "A handoff to plan: there is no go yet",
    );
    await expect(handoff.getByLabel("The prompt")).toContainText(
      "## 1. What to build",
    );
    await audit(page);
    await handoff.getByRole("button", { name: "Copy the prompt" }).click();
    await expect(
      handoff.getByText("Copied: paste it into a new session."),
    ).toBeVisible();
    // The clipboard on Windows gives line ends back as CR LF.
    const copied = (
      await page.evaluate(() => navigator.clipboard.readText())
    ).replaceAll("\r\n", "\n");
    expect(copied).toBe(
      [
        "# Hand off to plan: lamp-s2, A coloured lamp",
        "",
        "A handoff for a session in first-mods, from config/designs/lamp.json.",
        "**lamp-s2 has no go from the owner. Plan it and write its cards; never build it.**",
        "",
        "## 1. What to build",
        "",
        "- lamp-s2: A coloured lamp",
        "- Record docs/lamps.md, rows L2, L3",
        "",
      ].join("\n"),
    );
    // The queue (kit 1.295.0): a press saves it, and the page says under which ID and who will be told.
    await handoff.getByRole("button", { name: "Save to the queue" }).click();
    await expect(
      handoff.getByText(
        "Saved to the queue as 20261220-101500-lamp-s2. The next agent session that starts in first-mods is told of it.",
      ),
    ).toBeVisible();
    await audit(page);
    await handoff.getByRole("button", { name: "Close the handoff" }).click();
    await expect(handoff).toHaveCount(0);
  });

  test("a slice built wholly in another repository: the prompt and the queue name that one, not the list's (0.209.0)", async ({
    page,
  }) => {
    await open(page, {
      designs_handoff: {
        result: {
          report: {
            ...HANDOFF.report,
            title: "Hand off: lamp-s2, A coloured lamp",
            lines: [
              "A handoff for a session in lamp-tools, its own checkout. The list is config/designs/lamp.json in first-mods.",
            ],
          },
          data: {
            ...HANDOFF.data,
            mode: "build",
            repository: "lamp-tools",
            listRepository: "first-mods",
            builtIn: {
              repository: "lamp-tools",
              onThisPc: true,
              gate: "python scripts/check-all.py",
              changelogs: ["CHANGELOG.md"],
              release: null,
              pin: null,
            },
          },
        },
      },
      designs_queue_add: {
        result: {
          ok: true,
          handoff: {
            id: "20261222-101500-lamp-s2",
            repository: "lamp-tools",
            listRepository: "first-mods",
            slice: "lamp-s2",
          },
        },
      },
    });
    await page.keyboard.press("Shift+L");
    await page
      .locator("#slice-first-mods\\/lamp-s2")
      .getByRole("button", { name: "Hand off to plan" })
      .click();
    const handoff = page.getByRole("region", {
      name: "The handoff for lamp-s2",
    });
    await expect(handoff.getByLabel("The prompt")).toContainText(
      "A handoff for a session in lamp-tools",
    );
    await handoff.getByRole("button", { name: "Save to the queue" }).click();
    await expect(
      handoff.getByText(
        "Saved to the queue as 20261222-101500-lamp-s2. The next agent session that starts in lamp-tools is told of it.",
      ),
    ).toBeVisible();
  });

  test("Run together shows one block per wave, each clash in words under the slice it holds back, and asks about a wave or a clash (0.202.0)", async ({
    page,
  }) => {
    await open(page);
    await page.keyboard.press("Shift+L");
    await page
      .getByLabel(
        "Run together: show which ready slices can be built side by side",
      )
      .check();
    const first = page.getByRole("region", { name: "Wave 1: 2 slices" });
    await expect(first).toContainText("A coloured lamp");
    await expect(first).toContainText("docs/lamps.md, rows L2, L3");
    await expect(first).toContainText(
      "Held now (mind it): Held by another-session, 12 min",
    );
    await expect(first).toContainText("does not say which files it changes");
    const second = page.getByRole("region", { name: "Wave 2: 1 slice" });
    await expect(second).toContainText(
      "Same files (keeps them apart): Both change src/Lamps/",
    );
    await expect(
      page.getByText("1 slice has a go but is held back"),
    ).toBeVisible();
    await expect(
      page.getByText("1 slice waits only for your go"),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Sample Mod: first-mods lamp-s2 (wave 1); first-mods lamp-s6 (wave 2)",
      ),
    ).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    await audit(page);
    await asks(
      page,
      "wave 1 of the slices that can run together",
      "Do these slices' designs agree in meaning, so they can be built side by side? first-mods lamp-s2 (record docs/lamps.md; rows L2, L3); first-mods lamp-s7",
    );
    // A claim held now is not a question of meaning: only the clash between two designs is asked about.
    await expect(
      first.getByRole("button", {
        name: /^Ask a session about the clash/,
      }),
    ).toHaveCount(0);
    await second
      .getByRole("button", {
        name: "Ask a session about the clash between lamp-s6 and lamp-s2",
      })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "A question about the clash between lamp-s6 and lamp-s2",
    });
    await expect(dialog.getByLabel("What do you want to ask?")).toHaveValue(
      "Do these slices' designs agree in meaning? first-mods lamp-s6; first-mods lamp-s2 (record docs/lamps.md; rows L2, L3). The plan says: Both change src/Lamps/ (with first-mods lamp-s2)",
    );
    await dialog.getByRole("button", { name: "Save the note" }).click();
    const note = await sentNote(page);
    expect(note.shown).toContain("Both change src/Lamps/");
  });
});
