import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";

/** The Sessions page and Home's line (0.236.0). Invented sessions, for the audit only; its times are set from the moment it runs. */
const NOW = new Date("2026-12-30T15:20:00");
const ago = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString();

const run = (
  id: string,
  by: string,
  began: number,
  took: number,
  passed = true,
) => ({
  id,
  what: "PC heavy run",
  by,
  began: ago(began),
  ended: ago(began - took),
  passed,
  code: passed ? 0 : 1,
  repository: "first-mods",
});

const waiting = (
  id: string,
  place: number,
  by: string,
  more: Record<string, unknown> = {},
) => ({
  id,
  place,
  by,
  why: "the longest wait of those left",
  stuck: false,
  state: "running",
  kept: null,
  joinedAt: ago(20 - place),
  minutes: 20 - place,
  after: [],
  lands: [],
  note: null,
  command: "check",
  marked: false,
  repository: "first-mods",
  usual: 6,
  ...more,
});

const session = (
  name: string,
  doing: string,
  words: string,
  more: Record<string, unknown> = {},
) => ({
  name,
  typed: [name],
  program: "Claude Code",
  folder: "first-mods",
  state: "running",
  doing,
  words,
  since: null,
  holds: [],
  place: null,
  ...more,
});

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

const ANSWER = {
  lines: [
    {
      what: "PC heavy run",
      holder: {
        by: "Lamp pictures",
        minutes: 3,
        usual: 6,
        stuck: false,
        words: "running 3 min of about 6",
        byHand: false,
        keptUntil: null,
        began: ago(3),
        command: "check",
        repository: "first-mods",
        note: null,
      },
      waiting: [
        waiting("a1a1a1a1a1a1", 1, "Boat engines", {
          lands: ["first-mods 1.3.0"],
        }),
        waiting("b2b2b2b2b2b2", 2, "Garden beds", { usual: null }),
        waiting("c3c3c3c3c3c3", 3, "Stone walls"),
        waiting("d4d4d4d4d4d4", 4, "Harbour lights", {
          stuck: true,
          why: "waits for Boat engines",
          after: ["Boat engines"],
        }),
      ],
    },
  ],
  runs: [
    run("0", "Yesterday's work", 60 * 20, 30),
    run("1", "Rain barrels", 92, 7),
    run("2", "Boat engines", 83, 6),
    run("3", "Garden beds", 74, 2, false),
    run("4", "Rain barrels", 70, 7),
    // Run again from the same place in line after it failed, so with the same ID.
    run("3", "Garden beds", 60, 3),
    run("6", "Stone walls", 52, 9),
    run("7", "Lamp pictures", 38, 8, false),
    run("8", "Boat engines", 20, 12),
  ],
  sessions: [
    session("Beehives", "you", "waits for your answer", { since: ago(12) }),
    session("Lamp pictures", "working", "has PC heavy run", {
      since: ago(3),
      holds: ["first-mods 1.2.0", "first-mods test rows 12 to 14"],
    }),
    session("Boat engines", "line", "waits its turn", { place: 1 }),
    session("Garden beds", "line", "waits its turn, and works meanwhile", {
      place: 2,
    }),
    session("Stone walls", "idle", "finished its turn", { since: ago(41) }),
    session("Old mail", "off", "not running", {
      since: ago(60 * 30),
      holds: ["second-mods 0.4.0"],
    }),
    session("A sample program", "unknown", "typed by hand", { program: "" }),
  ],
  counts: { you: 1, working: 1, line: 2, idle: 1, off: 1, unknown: 1 },
  claims: [
    {
      what: "second-mods 0.4.0",
      by: "Old mail",
      taken: ago(36 * 60),
      hours: 36,
      old: true,
    },
    {
      what: "first-mods 1.2.0",
      by: "Lamp pictures",
      taken: ago(18),
      note: "trying the new lamp",
      hours: 0.3,
      old: false,
    },
  ],
  oldHours: 24,
  landings: [
    {
      id: "aaaa1111",
      by: "Stone walls",
      repository: "first-mods",
      what: "Walls of dressed stone",
      stage: "checked",
      stopped: "The gate failed: python-tests",
      at: ago(44),
    },
  ],
  namesOnlyAsTyped: false,
  away: NOBODY_AWAY,
  trouble: null as unknown,
  lineTrouble: null as string | null,
  at: ago(0),
};

const file = (path: string, whose: string, who: string[] = []) => ({
  path,
  whose,
  who,
  change: "changed",
  lastEdit: null,
  changedLater: false,
});

const CHECKOUTS = {
  checkouts: [
    {
      repository: "first-mods",
      root: "C:\\Sample\\first-mods",
      main: "origin/main",
      behind: 0,
      ahead: 1,
      files: [
        file("src/Lamp.cs", "one", ["Lamp pictures"]),
        file("src/Boat.cs", "one", ["Boat engines"]),
        file("docs/tests.md", "two", ["Boat engines", "Garden beds"]),
        file("notes.txt", "nobody"),
      ],
      worktrees: [],
    },
    {
      repository: "second-mods",
      root: "C:\\Sample\\second-mods",
      main: "origin/main",
      behind: 18,
      ahead: 0,
      files: [],
      worktrees: [],
    },
    {
      repository: "third-mods",
      root: "C:\\Sample\\third-mods",
      main: "origin/main",
      behind: 0,
      ahead: 0,
      files: [],
      worktrees: [],
    },
  ],
};

async function start(page: Page, answers: Record<string, Answer> = {}) {
  await page.clock.setFixedTime(NOW);
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    sessions_show: { result: ANSWER },
    sessions_checkouts: { result: CHECKOUTS },
    sessions_put_next: {
      result: { ok: true, id: "c3", by: "Stone walls", marked: true },
    },
    sessions_away: { result: { ...NOBODY_AWAY, away: true } },
    decisions_list: { result: [] },
    ...answers,
  });
  await page.goto("/");
}

async function open(page: Page, answers: Record<string, Answer> = {}) {
  await start(page, answers);
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Who is at work on this PC" }),
  ).toBeVisible();
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
}

test.describe("The Sessions page", () => {
  test("says who has the PC, who goes next and when, and draws today's runs", async ({
    page,
  }) => {
    await open(page);
    await expect(page.locator(".lead")).toHaveText(
      "Lamp pictures has the PC. 4 sessions wait. Boat engines goes next, at about 3:23 pm.",
    );
    await expect(
      page.getByRole("img", {
        name: /^8 heavy runs today, each drawn as a stretch/,
      }),
    ).toBeVisible();
    await expect(page.locator(".dragon .run")).toHaveCount(8);
    // A plate a minute on the runs that passed: 7 + 6 + 7 + 3 + 9 + 12.
    await expect(page.locator(".dragon .plate")).toHaveCount(44);
    await expect(page.locator(".dragon .gap")).toHaveCount(2);
    const next = page.getByRole("region", { name: "Who goes next" });
    await expect(next.getByRole("listitem").nth(1)).toContainText(
      "about 3:29 pm",
    );
    await expect(next.getByRole("listitem").nth(1)).toContainText("perhaps");
    await expect(next).toContainText("The gate failed: python-tests");
    await audit(page);
  });

  test("Put next sends the place, says what it did, and is off with its reason where a session cannot go", async ({
    page,
  }) => {
    await open(page);
    await expect(
      page.getByRole("button", { name: "Put next: Boat engines" }),
    ).toHaveCount(0);
    const stuck = page.getByRole("button", {
      name: "Put next: Harbour lights",
    });
    await expect(stuck).toBeDisabled();
    await expect(stuck).toHaveAccessibleDescription("waits for Boat engines");
    await page.getByRole("button", { name: "Put next: Stone walls" }).click();
    await expect(
      page.getByText("Stone walls goes next. The run going on now"),
    ).toBeVisible();
  });

  test("a refusal says why, and that nothing was changed", async ({ page }) => {
    await open(page, {
      sessions_put_next: {
        result: { ok: false, refusal: "Stone walls waits in no line now" },
      },
    });
    await page.getByRole("button", { name: "Put next: Stone walls" }).click();
    await expect(
      page.getByText("Nothing was changed: Stone walls waits in no line now"),
    ).toBeVisible();
  });

  test("the counts filter the sessions, and J and K step through them", async ({
    page,
  }) => {
    await open(page);
    const every = page.getByRole("region", { name: "Every session" });
    await expect(every.locator("[data-session]")).toHaveCount(7);
    await page.keyboard.press("j");
    await expect(every.locator("[data-session]").first()).toBeFocused();
    await page.keyboard.press("j");
    await expect(every.locator("[data-session]").nth(1)).toBeFocused();
    await page.keyboard.press("k");
    await expect(every.locator("[data-session]").first()).toBeFocused();
    await every.getByRole("button", { name: "2 In the line" }).click();
    await expect(every.locator("[data-session]")).toHaveCount(2);
    await every.getByRole("button", { name: "2 In the line" }).click();
    await expect(every.locator("[data-session]")).toHaveCount(7);
  });

  test("the checkouts and the claims say whose each thing is", async ({
    page,
  }) => {
    await open(page);
    const checkouts = page.getByRole("region", { name: "Checkouts" });
    await expect(checkouts).toContainText(
      "2 files are one session's. 1 file nobody claimed. 1 file has two sessions' work.",
    );
    await expect(checkouts).toContainText("18 commits behind main");
    await expect(checkouts).toContainText("1 more has nothing unfinished.");
    const claims = page.getByRole("region", { name: "Who is working on what" });
    await claims.getByText("2 claims, 1 of them a day or more old").click();
    await expect(claims).toContainText("Old mail, for 36 hours: old");
    await expect(claims).toContainText("Lamp pictures, for 18 minutes");
    await expect(claims).toContainText("trying the new lamp");
  });

  test("no run today: the dragon sleeps, and an empty page says what to do", async ({
    page,
  }) => {
    await open(page, {
      sessions_show: {
        result: {
          ...ANSWER,
          lines: [],
          runs: [],
          sessions: [],
          claims: [],
          landings: [],
          counts: { you: 0, working: 0, line: 0, idle: 0, off: 0, unknown: 0 },
        },
      },
      sessions_checkouts: {
        result: { checkouts: [CHECKOUTS.checkouts[2]] },
      },
    });
    await expect(page.locator(".lead")).toHaveText(
      "The PC is free. Nobody waits.",
    );
    await expect(page.getByText("so the dragon sleeps")).toBeVisible();
    await expect(page.locator(".dragon .flame")).toHaveCount(0);
    await expect(page.locator(".dragon .closed")).toHaveCount(1);
    await expect(
      page.getByText("No session has joined the line."),
    ).toBeVisible();
    await expect(
      page.getByText("No agent session is at work here"),
    ).toBeVisible();
    await audit(page);
  });

  test("a damaged board and line are said at the top, with the age of what is shown", async ({
    page,
  }) => {
    await open(page, {
      sessions_show: {
        result: {
          ...ANSWER,
          trouble: {
            why: "could not be read",
            asOf: ago(25),
            copy: true,
          },
          lineTrouble: "it is not JSON",
          namesOnlyAsTyped: true,
        },
      },
    });
    await expect(
      page.getByText(
        "What you see is its last good copy, from 2:55 pm, 25 minutes ago",
      ),
    ).toBeVisible();
    await expect(page.getByText("it is not JSON")).toBeVisible();
    await expect(page.getByText("names only as typed")).toBeVisible();
  });

  test("a stark theme gets plain bars of the same lengths", async ({
    page,
  }) => {
    await open(page);
    await page.evaluate(() =>
      document.documentElement.toggleAttribute("data-stark", true),
    );
    await expect(page.locator(".dragon")).toBeHidden();
    await expect(page.locator(".bars .bar")).toHaveCount(9);
    const widths = await page
      .locator(".bars .bar")
      .evaluateAll((bars) =>
        bars.map((bar) => bar.getBoundingClientRect().width),
      );
    expect(widths[7]! / widths[0]!).toBeCloseTo(12 / 7, 0);
    await audit(page);
  });

  test("a narrow window and large text keep everything in reach", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await open(page);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await expect(page.locator(".dragon .run")).toHaveCount(8);
    const beyond = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(beyond).toBeLessThanOrEqual(1);
    await audit(page);
  });
});

test.describe("Home's line on the sessions", () => {
  test("says who has the PC and who waits for you, and opens the page", async ({
    page,
  }) => {
    await start(page);
    const line = page.getByRole("region", { name: "Agent sessions" });
    await expect(line).toContainText("Lamp pictures has the PC.");
    await expect(line).toContainText("1 session waits for you.");
    await audit(page);
    await line.getByRole("button", { name: "Open Sessions" }).click();
    await expect(
      page.getByRole("heading", { name: "Who is at work on this PC" }),
    ).toBeVisible();
  });

  test("I'm off to sleep first says which sessions wait for an answer", async ({
    page,
  }) => {
    await start(page);
    const line = page.getByRole("region", { name: "Agent sessions" });
    await line.getByRole("button", { name: "I'm off to sleep" }).click();
    await expect(line).toContainText("Its question stays on screen");
    await expect(line).toContainText("Beehives");
    await audit(page);
    await line
      .getByRole("button", { name: "Off to sleep all the same" })
      .click();
    await expect(line).not.toContainText("Its question stays on screen");
  });

  test("while away it says since when, with I'm here", async ({ page }) => {
    await start(page, {
      sessions_show: {
        result: {
          ...ANSWER,
          away: { ...NOBODY_AWAY, away: true, by: "press", since: ago(300) },
        },
      },
    });
    const line = page.getByRole("region", { name: "Agent sessions" });
    await expect(line).toContainText("Away since 10:20 am, 5 hours ago");
    await expect(line.getByRole("button", { name: "I'm here" })).toBeVisible();
  });

  test("with no hook set up it says that nothing is turned back, and how to set it up", async ({
    page,
  }) => {
    await start(page, {
      sessions_show: {
        result: {
          ...ANSWER,
          away: { ...NOBODY_AWAY, away: true, hook: false },
        },
      },
    });
    const line = page.getByRole("region", { name: "Agent sessions" });
    await expect(line).toContainText("no question is turned back yet");
    await expect(line).not.toContainText("are turned back until");
    await line.getByRole("button", { name: "How to set it up" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Go to sleep while agent sessions keep working",
      }),
    ).toBeVisible();
  });

  test("once back, Needs you says what was turned back, and leads to Decisions", async ({
    page,
  }) => {
    await start(page, {
      sessions_show: {
        result: {
          ...ANSWER,
          away: {
            ...NOBODY_AWAY,
            turned: [
              {
                at: ago(200),
                kind: "question",
                by: "Beehives",
                repository: "first-mods",
              },
              {
                at: ago(60 * 40),
                kind: "permission",
                by: "Old mail",
                repository: "second-mods",
              },
            ],
          },
        },
      },
    });
    const note = page
      .getByRole("listitem")
      .filter({ hasText: "was turned back while you were away" });
    await expect(note).toContainText("1 question was turned back");
    await note.getByText("What was turned back").click();
    await expect(note).toContainText("A question · Beehives · first-mods");
    await expect(
      note.getByRole("button", { name: "Open Decisions" }),
    ).toBeVisible();
    await audit(page);
  });

  test("Recent work says who claims a repository with work left (0.169.0)", async ({
    page,
  }) => {
    await start(page);
    await page.getByRole("tab", { name: "Recent work" }).click();
    await expect(page.locator(".canvas")).toContainText(
      "Claimed on the board by Lamp pictures",
    );
  });
});
