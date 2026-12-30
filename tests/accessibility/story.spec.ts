import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";

/** The night's story (0.237.0). An invented night, for the audit only: nothing in it is anybody's work. */
const NOW = new Date("2026-12-30T07:12:00");
const on = (clock: string, day = 30) =>
  new Date(`2026-12-${day}T${clock}:00`).toISOString();

const session = (
  key: string,
  name: string,
  spans: [string, string][],
  more: Record<string, unknown> = {},
) => ({
  key,
  id: `id-${key}`,
  name,
  typed: [name],
  program: "Claude Code",
  folder: "first-mods",
  first: spans[0]![0],
  last: spans.at(-1)![1],
  began: true,
  spans,
  edits: 0,
  turns: 4,
  asked: 1,
  midway: false,
  landed: 0,
  elsewhere: 0,
  passed: 0,
  failed: 0,
  open: 0,
  turned: 0,
  now: { doing: "idle", words: "finished its turn" },
  ...more,
});

let made = 0;
const commit = (
  whose: string | null,
  at: string,
  subject: string,
  files: number,
  more: Record<string, unknown> = {},
) => ({
  kind: "commit",
  at,
  session: whose,
  how: "landing",
  repository: "first-mods",
  hash: String(++made).padStart(40, "a"),
  short: "aaaaaaa",
  subject,
  files,
  added: files * 20,
  removed: files * 4,
  tags: [],
  where: "main",
  ...more,
});

const run = (
  whose: string,
  at: string,
  minutes: number,
  passed: boolean | null = true,
  mended: string | null = null,
) => ({
  kind: "run",
  at,
  began: new Date(Date.parse(at) - minutes * 60_000).toISOString(),
  session: whose,
  repository: "first-mods",
  passed,
  what: "PC heavy run",
  note: null,
  command: "check",
  minutes,
  mended,
});

const EVENTS = [
  commit("s1", on("23:31", 29), "Lamps light the harbour path", 6),
  run("s1", on("23:30", 29), 7),
  run("s2", on("23:58", 29), 4, false, on("00:41")),
  {
    kind: "turned",
    at: on("00:12"),
    session: "s4",
    repository: "first-mods",
    what: "question",
  },
  run("s2", on("00:41"), 9),
  commit("s2", on("00:42"), "Garden beds hold rain for a day", 21, {
    tags: ["v1.3.0"],
  }),
  commit("s3", on("01:05"), "Notes on stone walls", 1, { where: "here" }),
  run("s3", on("01:52"), 12),
  commit("s3", on("01:53"), "Walls of dressed stone, in three heights", 44),
  {
    kind: "stop",
    at: on("02:20"),
    session: "s5",
    repository: null,
    why: "limit",
    again: on("05:01"),
    times: 3,
    to: null,
  },
  commit("s1", on("02:47"), "The lighthouse turns, and ships see it", 13),
  run("s1", on("02:46"), 8),
  run("s4", on("03:20"), 5, false),
  {
    kind: "stopped",
    at: on("03:21"),
    session: "s4",
    repository: "first-mods",
    id: "aaaa1111",
    subject: "Boats come home before a storm",
    why: "The check failed: python-tests",
  },
  commit(null, on("04:10"), "A tidy-up nobody signed", 2),
  run("s5", on("05:49"), 15),
  commit("s5", on("05:50"), "Beehives swarm in spring", 30),
  {
    kind: "turned",
    at: on("06:02"),
    session: "s4",
    repository: "second-mods",
    what: "permission",
  },
].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

const STORY = {
  window: {
    from: on("22:55", 29),
    to: on("07:05"),
    why: "away",
    going: false,
    after: null,
    by: "press",
  },
  nights: [
    {
      from: on("22:55", 29),
      to: on("07:05"),
      going: false,
      by: "press",
      after: null,
    },
    {
      from: "2026-12-28T12:10:00+00:00",
      to: "2026-12-28T20:40:00+00:00",
      going: false,
      by: "press",
      after: null,
    },
  ],
  counts: {
    landed: 6,
    elsewhere: 1,
    passed: 5,
    failed: 2,
    mended: 1,
    turned: 2,
    sessions: 6,
  },
  events: EVENTS,
  sessions: [
    session(
      "s1",
      "Harbour lights",
      [
        [on("22:58", 29), on("23:40", 29)],
        [on("01:58"), on("02:52")],
      ],
      { landed: 2, passed: 2, edits: 14 },
    ),
    session("s2", "Garden beds", [[on("23:02", 29), on("00:50")]], {
      landed: 1,
      passed: 1,
      failed: 1,
      edits: 19,
    }),
    session("s3", "Stone walls", [[on("23:20", 29), on("01:58")]], {
      landed: 1,
      elsewhere: 1,
      passed: 1,
      edits: 40,
    }),
    session(
      "s4",
      "Boats and storms",
      [
        [on("23:45", 29), on("00:14")],
        [on("02:30"), on("03:22")],
        [on("05:58"), on("06:10")],
      ],
      {
        failed: 1,
        open: 1,
        turned: 2,
        edits: 9,
        now: { doing: "you", words: "waits for your answer" },
      },
    ),
    session(
      "s5",
      "Beehives",
      [
        [on("01:30"), on("02:20")],
        [on("05:01"), on("05:52")],
      ],
      { landed: 1, passed: 1, edits: 28, now: null },
    ),
    session(
      "s6",
      "A question about mice",
      [[on("23:10", 29), on("23:14", 29)]],
      { folder: "second-mods" },
    ),
  ],
  needs: [
    { kind: "waits", session: "s4", at: on("06:10") },
    {
      kind: "turned",
      count: 2,
      at: on("06:02"),
      repositories: ["first-mods", "second-mods"],
    },
    {
      kind: "stopped",
      session: "s4",
      at: on("03:21"),
      repository: "first-mods",
      subject: "Boats come home before a storm",
      why: "The check failed: python-tests",
    },
  ],
  repositories: [
    {
      name: "first-mods",
      root: "C:\\Sample\\first-mods",
      commits: 7,
      landed: 6,
      others: 3,
    },
  ],
  games: { "first-mods": "first" },
  programs: ["Claude Code"],
  leftOut: 0,
  at: on("07:11"),
};

async function open(page: Page, answers: Record<string, Answer> = {}) {
  await page.clock.setFixedTime(NOW);
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    story_show: { result: STORY },
    ...answers,
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "The night's story", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "What happened while you were away" }),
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

/** Pictures of the page for a person to look at, only when asked for: `STORY_PICTURES=folder`. */
async function picture(page: Page, name: string) {
  const folder = process.env.STORY_PICTURES;
  if (folder)
    await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}

test.describe("The night's story", () => {
  test("says the night in a few sentences, what is left, and draws it", async ({
    page,
  }) => {
    await open(page);
    await expect(page.locator(".lead")).toHaveText(
      "You were away from Tue, 29 Dec, 10:55 pm to 7:05 am. 6 pieces of work reached main. 2 checks failed, and 1 of them is not put right yet. 2 questions or requests were turned back. 1 session waits for you.",
    );
    const left = page.getByRole("region", { name: "Left for you" });
    await expect(left.getByRole("listitem").first()).toContainText(
      "Boats and storms",
    );
    await expect(left).toContainText("The check failed: python-tests");
    await expect(
      page.getByRole("img", { name: /^A night sky with 6 sessions/ }),
    ).toBeVisible();
    // Six sessions, and one lane for what nobody is known to have done.
    await expect(page.locator(".sky .lane")).toHaveCount(7);
    await expect(page.locator('.sky [data-mark="landed"]')).toHaveCount(6);
    await expect(page.locator('.sky [data-mark="failed"]')).toHaveCount(1);
    await expect(page.locator('.sky [data-mark="mended"]')).toHaveCount(1);
    await expect(page.locator(".sky .hill")).toHaveCount(7);
    await audit(page);
    await picture(page, "story-dark");
    if (process.env.STORY_PICTURES) {
      await page.setViewportSize({ width: 2200, height: 1300 });
      await picture(page, "story-wide");
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await left.getByRole("button", { name: "Open Decisions" }).click();
    await expect(page.locator("h1")).not.toHaveText(
      "What happened while you were away",
    );
  });

  test("lists what happened in order, narrowed by kind, with checks that passed on asking", async ({
    page,
  }) => {
    await open(page);
    const order = page.getByRole("region", { name: "In order" });
    await expect(order.locator("[data-event]")).toHaveCount(13);
    await expect(order.locator("[data-event]").first()).toContainText(
      "Lamps light the harbour path",
    );
    await expect(order).toContainText("version v1.3.0");
    await expect(order).toContainText("put right at Wed, 30 Dec, 12:41 am");
    await expect(order).toContainText("Reached its usage limit");
    await expect(order).toContainText("No session named");
    await order.getByRole("button", { name: "5 passed checks" }).click();
    await expect(order.locator("[data-event]")).toHaveCount(5);
    await order.getByRole("button", { name: "2 turned back" }).click();
    await expect(order.locator("[data-event]")).toHaveCount(2);
    await order.getByRole("button", { name: "All but passed checks" }).click();
    await page.keyboard.press("j");
    await expect(order.locator("[data-event]").first()).toBeFocused();
    await page.keyboard.press("j");
    await page.keyboard.press("k");
    await expect(order.locator("[data-event]").first()).toBeFocused();
  });

  test("one session alone: its own list, and the rest of the sky dimmed", async ({
    page,
  }) => {
    await open(page);
    await page
      .getByRole("button", { name: "Only this one: Stone walls" })
      .click();
    const order = page.getByRole("region", { name: "In order" });
    await expect(order.locator("[data-event]")).toHaveCount(2);
    await expect(page.locator(".sky .lane.dim")).toHaveCount(6);
    await audit(page);
    // The counts are that session's own, and the keyboard keeps a place once it is let go.
    await expect(
      order.getByRole("button", { name: "2 commits" }),
    ).toBeVisible();
    await order.getByRole("button", { name: "Only Stone walls" }).click();
    await expect(
      order.getByRole("button", { name: "All but passed checks" }),
    ).toBeFocused();
    await expect(order.locator("[data-event]")).toHaveCount(13);
  });

  test("a session's last words show on a press, under the mark that pictures cover, and are let go", async ({
    page,
  }) => {
    await open(page, {
      story_last_words: {
        result: {
          finished: false,
          cut: false,
          messages: [
            { at: on("01:53"), text: "Walls are in.\n\n- **Three** heights" },
            { at: on("01:58"), text: "The gate passed." },
          ],
        },
      },
    });
    const card = page.locator("li[data-session]", { hasText: "Stone walls" });
    await expect(card).not.toContainText("Walls are in");
    const press = card.getByRole("button", { name: /^Its last words/ });
    await expect(press).toHaveAttribute("aria-expanded", "false");
    await press.click();
    const said = card.locator("[data-secret]");
    await expect(said).toContainText("Walls are in.");
    await expect(said).toContainText("The gate passed.");
    await expect(said.locator("strong")).toHaveText("Three");
    await expect(card).toContainText(
      "It was still working after it said this.",
    );
    await expect(card).toContainText("It is not kept or sent");
    await audit(page);
    await picture(page, "story-words");
    // The kit numbers the sessions afresh in every answer: the words stay with their own session.
    await page.evaluate(() => {
      type Host = {
        invoke: (command: string, args?: unknown) => Promise<unknown>;
      };
      const host = (window as never as { __TAURI_INTERNALS__: Host })
        .__TAURI_INTERNALS__;
      const real = host.invoke;
      host.invoke = async (command, args) => {
        const answer = await real(command, args);
        if (command !== "story_show") return answer;
        const story = structuredClone(answer) as {
          sessions: { key: string }[];
          window: { to: string };
        };
        story.window.to = new Date(
          Date.parse(story.window.to) + 60_000,
        ).toISOString();
        story.sessions.reverse();
        story.sessions.forEach((one, i) => (one.key = `s${i + 1}`));
        return story;
      };
    });
    await page.getByRole("button", { name: "Look again" }).first().click();
    await expect(page.locator("li[data-session]").first()).toContainText(
      "A question about mice",
    );
    await expect(page.locator("li[data-session] [data-secret]")).toHaveCount(1);
    await expect(said).toContainText("Walls are in.");
    await expect(card).toContainText("The page was read again since.");
    await picture(page, "story-words-older");
    await card
      .getByRole("button", { name: "Read its last words again" })
      .click();
    await expect(said).toContainText("Walls are in.");
    await expect(card).not.toContainText("The page was read again since.");
    await card.getByRole("button", { name: /^Hide its last words/ }).click();
    await expect(said).toHaveCount(0);
    // Another night, or leaving the page, lets them go too.
    await card.getByRole("button", { name: /^Its last words/ }).click();
    await expect(said).toHaveCount(1);
    await page.getByRole("button", { name: "Last 24 hours" }).click();
    await expect(card.getByRole("button", { name: /^Its/ })).toBeVisible();
    await expect(page.locator("[data-secret]")).toHaveCount(0);
    await card.getByRole("button", { name: /^Its last words/ }).click();
    await expect(said).toHaveCount(1);
    await page.getByRole("button", { name: "Home", exact: true }).click();
    await expect(page.locator("[data-secret]")).toHaveCount(0);
  });

  test("a session with no record any more says why its last words cannot be read", async ({
    page,
  }) => {
    await open(page, {
      story_last_words: {
        failure: { code: "tool_failed", detail: "no record of it is left" },
      },
    });
    await page
      .getByRole("button", { name: "Its last words: Stone walls" })
      .click();
    await expect(page.getByText("no record of it is left")).toBeAttached();
  });

  test("a plan turned back is not sent to Decisions, and a session with no night of its own is named", async ({
    page,
  }) => {
    const plan = {
      ...EVENTS.find((event) => event.kind === "turned")!,
      what: "plan",
    };
    await open(page, {
      story_show: {
        result: {
          ...STORY,
          waitingKnown: false,
          events: [plan],
          needs: [
            { kind: "waits", session: null, name: "Mice", at: null },
            { kind: "turned", count: 1, at: plan.at, repositories: ["a"] },
          ],
        },
      },
    });
    const left = page.getByRole("region", { name: "Left for you" });
    await expect(left).toContainText("could not be told");
    await expect(left.getByRole("listitem")).toHaveCount(2);
    await expect(left.getByRole("listitem").first()).toContainText("Mice");
    await expect(left).toContainText("A plan of its own was turned back");
    await expect(
      left.getByRole("button", { name: "Open Decisions" }),
    ).toHaveCount(0);
  });

  test("another stretch of time is asked of the host, and an earlier night by its beginning", async ({
    page,
  }) => {
    await open(page);
    const asked = page.waitForFunction(() =>
      document
        .querySelector('.times [aria-pressed="true"]')
        ?.textContent?.includes("24"),
    );
    await page.getByRole("button", { name: "Last 24 hours" }).click();
    await asked;
    const times = page.getByRole("group", { name: "Which stretch of time" });
    await times.getByRole("button", { name: /28 Dec|29 Dec/ }).click();
    await expect(
      times.getByRole("button", { name: /28 Dec|29 Dec/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("an earlier night's button stays while it is read, and a night kept no more gives its reason", async ({
    page,
  }) => {
    await open(page);
    const times = page.getByRole("group", { name: "Which stretch of time" });
    const night = times.getByRole("button", { name: /28 Dec|29 Dec/ });
    await page.evaluate(() => {
      const host = (window as never as { __TAURI_INTERNALS__: Host })
        .__TAURI_INTERNALS__;
      type Host = { invoke: (command: string, args?: unknown) => unknown };
      const real = host.invoke;
      host.invoke = async (command, args) => {
        if (command !== "story_show") return real(command, args);
        await new Promise((resolve) => setTimeout(resolve, 400));
        throw {
          code: "tool_failed",
          detail: "that time away is not kept any more",
        };
      };
    });
    await night.click();
    await expect(page.getByRole("progressbar")).toBeVisible();
    await expect(night).toBeFocused();
    await expect(
      page.getByText("that time away is not kept any more"),
    ).toBeAttached();
    await expect(night).toBeFocused();
    await expect(night).toHaveAttribute("aria-pressed", "true");
  });

  test("a stranger's quiet computer: nothing happened, and what to do next", async ({
    page,
  }) => {
    await open(page, {
      story_show: {
        result: {
          ...STORY,
          window: { ...STORY.window, why: "hours", hours: 12, going: true },
          nights: [],
          counts: {
            landed: 0,
            elsewhere: 0,
            passed: 0,
            failed: 0,
            mended: 0,
            turned: 0,
            sessions: 0,
          },
          events: [],
          sessions: [],
          needs: [],
          repositories: [],
          programs: [],
        },
      },
    });
    await expect(page.locator(".lead")).toHaveText(
      "The last 12 hours. No agent session worked.",
    );
    await expect(
      page.getByText("Press I'm off to sleep, on Home"),
    ).toBeVisible();
    await expect(
      page.getByText("No records of Claude Code were found"),
    ).toBeVisible();
    await expect(page.locator(".sky")).toHaveCount(0);
    await audit(page);
  });

  test("a stark theme has the same lanes with blocks for hills, and nothing behind them", async ({
    page,
  }) => {
    await open(page);
    await page.evaluate(() =>
      document.documentElement.toggleAttribute("data-stark", true),
    );
    await expect(page.locator(".sky .round").first()).toBeHidden();
    await expect(page.locator(".sky .block").first()).toBeVisible();
    await expect(page.locator(".sky .dust").first()).toBeHidden();
    await audit(page);
    await picture(page, "story-stark");
  });

  test("a narrow window and large text keep everything in reach", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await open(page);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await expect(page.locator(".sky .lane")).toHaveCount(7);
    const beyond = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(beyond).toBeLessThanOrEqual(1);
    await audit(page);
    await picture(page, "story-narrow");
  });
});
