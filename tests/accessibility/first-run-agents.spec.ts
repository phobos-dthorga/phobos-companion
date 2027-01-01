import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";

/**
 * The first run of a person with Claude Code and git, no game and no list (0.240.0, `docs/first-run-with-agents.md`). Invented names, for
 * the audit only.
 */
const NOW = new Date("2026-12-30T15:20:00");
const ago = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString();
const HOME = {
  list_found: false,
  games: [],
  git_found: true,
  list_file: "C:\\Sample\\games.json",
};
const plugins = (on: boolean) => [
  {
    id: "agent-sessions",
    choice: "found",
    on,
    signs: on
      ? [{ kind: "program", what: "claude-code", repository: null }]
      : [],
  },
];
const session = (name: string, doing: string, words: string) => ({
  name,
  typed: [],
  program: "Claude Code",
  folder: "C:\\Sample\\recipes",
  doing,
  words,
  since: ago(12),
  holds: [],
  place: null,
});
const ANSWER = {
  lines: [],
  runs: [],
  sessions: [
    session("Search by what is in the pantry", "you", "waits for your answer"),
    session("Print a recipe on one page", "working", "working"),
  ],
  counts: { you: 1, working: 1, line: 0, idle: 0, off: 0, unknown: 0 },
  claims: [],
  landings: [],
  namesOnlyAsTyped: false,
  away: {
    away: false,
    by: null,
    since: null,
    afterMinutes: 240,
    canTell: true,
    hook: false,
    turned: [],
  },
  trouble: null,
  lineTrouble: null,
  at: NOW.toISOString(),
};
const LINES = '{\n  "hooks": {\n    "SessionStart": []\n  }\n}';
const SET_UP = {
  file: "C:\\Sample\\.claude\\settings.json",
  parts: [
    { id: "away", words: "a", set: false },
    { id: "answers", words: "b", set: false },
    { id: "notes", words: "d", set: false },
    { id: "holds", words: "c", set: false },
  ],
  lines: LINES,
  begins: '"C:/Sample/python.exe" -m phobos_modkit',
  told: "- Claim a file before you rework it: `tool claims take`\n",
  toldFile: "C:\\Sample\\.claude\\CLAUDE.md",
};
const CLASHES = {
  repositories: [
    {
      repository: "recipes",
      root: "C:\\Sample\\recipes",
      pieces: 2,
      old: 0,
      refusal: null,
      clashes: [
        {
          kind: "clash",
          path: "src/print.ts",
          place: "both sides changed line 12",
          sides: [
            {
              where: "checkout",
              name: "the shared checkout",
              folder: "C:\\Sample\\recipes",
              who: [
                {
                  name: "Print a recipe on one page",
                  id: null,
                  state: "running",
                  stands: true,
                },
              ],
              at: ago(10),
            },
            {
              where: "worktree",
              name: "pantry",
              folder: "C:\\Sample\\pantry",
              who: [],
              at: ago(30),
            },
          ],
          changes: null,
          why: "nobody knows",
        },
      ],
    },
  ],
  at: NOW.toISOString(),
};
const DECISIONS = {
  waiting: 1,
  repositories: [
    {
      repository: "recipes",
      root: "C:\\Sample\\recipes",
      told: false,
      decisions: [
        {
          id: "paper-size",
          question: "Which paper should a recipe be laid out for?",
          context: "",
          options: [
            { id: "a4", label: "A4", detail: "" },
            { id: "both", label: "A4 and Letter", detail: "" },
          ],
          lean: "a4",
          why: "",
          from: "",
          asked: "2026-12-30",
          answer: { option: "both", words: "A4 first", time: ago(20) },
        },
        {
          id: "family-ab12",
          question: "Bring the two lists together?",
          context: "",
          options: [
            { id: "yes", label: "Yes", detail: "" },
            { id: "no", label: "No", detail: "" },
          ],
          lean: "",
          why: "",
          from: "",
          asked: "2026-12-30",
          raised: true,
          answer: { option: "yes", words: "", time: ago(10) },
        },
      ],
    },
    {
      repository: "recipes",
      worktree: "pantry",
      root: "C:\\Sample\\pantry",
      told: false,
      decisions: [
        {
          id: "pantry-kept",
          question: "Where should the pantry list be kept?",
          context: "",
          options: [
            { id: "file", label: "In a file", detail: "" },
            { id: "browser", label: "In the browser", detail: "" },
          ],
          lean: "file",
          why: "",
          from: "",
          asked: "2026-12-30",
          answer: null,
        },
      ],
    },
  ],
};

async function start(
  page: Page,
  on = true,
  answers: Record<string, Answer> = {},
) {
  await page.clock.setFixedTime(NOW);
  await mockHost(page, {
    home_status: { result: HOME },
    kit_status: healthyKit,
    plugins_status: { result: plugins(on) },
    choose_plugin: { result: plugins(true) },
    sessions_show: { result: ANSWER },
    sessions_setup: { result: SET_UP },
    sessions_checkouts: { result: { checkouts: [] } },
    sessions_clashes: { result: CLASHES },
    decisions_list: { result: DECISIONS },
    ...answers,
  });
  await page.goto("/");
}

/** What was copied. Windows gives its own line ends back. */
const copiedText = async (page: Page) =>
  (await page.evaluate(() => navigator.clipboard.readText())).replace(
    /\r\n/g,
    "\n",
  );

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
}

/** Pictures for a person to look at, only when asked for: `FIRST_RUN_PICTURES=folder`. */
async function picture(page: Page, name: string) {
  const folder = process.env.FIRST_RUN_PICTURES;
  if (folder)
    await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}

const open = (page: Page, name: string) =>
  page
    .getByRole("navigation")
    .getByRole("button", { name, exact: true })
    .click();

test.describe("A first run with agent sessions and no game", () => {
  test("Claude Code found: Home's first steps have the sessions' line, and lead to setting them up", async ({
    page,
  }) => {
    await start(page);
    const line = page.getByRole("region", { name: "Agent sessions" });
    await expect(line).toContainText("1 session waits for you. 1 is working.");
    await expect(line).toContainText("no question is turned back yet");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Welcome to D'thorga Companion",
    );
    await expect(
      page.getByText("One decision waits for your word."),
    ).toBeVisible();
    await picture(page, "home");
    await audit(page);
    await line.getByRole("button", { name: "How to set it up" }).click();
    await expect(
      page.getByText("While you are away, a question"),
    ).toBeVisible();
  });

  test("the pages about games are one line, which a press or a page's key opens, and a game unfolds (0.243.0)", async ({
    page,
  }) => {
    await start(page);
    const rail = page.getByRole("navigation", { name: "Pages" });
    const play = rail.getByRole("button", { name: /^Play/ });
    const mods = rail.getByRole("button", { name: "Mods", exact: true });
    await expect(play).toHaveAttribute("aria-expanded", "false");
    await expect(rail.getByRole("button").first()).toHaveText(/Home/);
    await expect(mods).toHaveCount(0);
    await play.click();
    await expect(mods).toBeVisible();
    await picture(page, "play-open");
    await audit(page);
    await play.click();
    await expect(mods).toHaveCount(0);
    await page.keyboard.press("2");
    await expect(mods).toHaveAttribute("aria-current", "page");
    await play.click();
    await expect(play).toHaveAttribute("aria-current", "page");
    await audit(page);
    const [game] = sampleHome().games;
    const only = (kind: "game" | "tools") => ({
      home_status: { result: { ...HOME, games: [{ ...game, kind }] } },
    });
    await start(page, true, only("tools"));
    await expect(play).toHaveAttribute("aria-expanded", "false");
    await start(page, true, only("game"));
    await expect(mods).toBeVisible();
    await expect(play).toHaveCount(0);
  });

  test("nothing found: one press shows the pages, and opens Sessions", async ({
    page,
  }) => {
    await start(page, false);
    await expect(
      page.getByRole("heading", {
        name: "You work with agent sessions, such as Claude Code?",
      }),
    ).toBeVisible();
    await picture(page, "home-off");
    await audit(page);
    await page.getByRole("button", { name: "Show these pages" }).click();
    await expect(
      page.getByRole("heading", { name: "What can start, and who is at work" }),
    ).toBeVisible();
  });

  test("Sessions begins with the sessions, the line folded away and the lines to add one press off", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await start(page);
    await open(page, "Sessions");
    await page.getByRole("tab", { name: "At work" }).click();
    await expect(page.locator(".lead")).toHaveText(
      "1 session waits for you. 1 is working.",
    );
    await expect(page.locator(".dragon")).toHaveCount(0);
    await expect(
      page.getByText("Nobody uses the line for the PC"),
    ).toBeVisible();
    await expect(page.getByText("none is on your list")).toBeVisible();
    const clash = page.getByRole("region", { name: "Where work would clash" });
    await expect(clash).toContainText(
      "Print a recipe on one page (works in this folder)",
    );
    await expect(clash).toContainText(
      "Ask Print a recipe on one page first, the one session at work in that folder.",
    );
    await picture(page, "sessions");
    await audit(page);
    const setUp = page.getByRole("region", {
      name: "Let your sessions work together",
    });
    await setUp.getByText("4 things are not set up yet").click();
    await expect(setUp.getByRole("listitem")).toHaveCount(4);
    await setUp.getByRole("button", { name: "Copy for a session" }).click();
    await expect(setUp.getByText("Copied.")).toBeVisible();
    const copied = await copiedText(page);
    expect(copied).toContain("Keep everything that is in it");
    expect(copied).toContain(LINES);
    await setUp.getByText("Show the lines").click();
    await expect(setUp.locator("pre")).toHaveText(LINES);
    await setUp
      .getByRole("button", { name: "Copy the words for CLAUDE.md" })
      .click();
    expect(await copiedText(page)).toContain("tool claims take");
    await picture(page, "sessions-set-up");
    await audit(page);
  });

  const PLUGIN = {
    on: false,
    works: false,
    name: "D'thorga Sessions",
    command:
      'claude plugin install dthorga-sessions --marketplace sample/dthorga-sessions --config python="C:/Sample/python.exe"',
    twice: [] as string[],
    remove: "claude plugin uninstall dthorga-sessions@dthorga",
    page: "https://example.com/dthorga-sessions",
  };

  test("one command comes before the lines to copy, each under its own name (0.246.0)", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await start(page, true, {
      sessions_setup: { result: { ...SET_UP, plugin: PLUGIN } },
    });
    await page.getByRole("button", { name: "How to set it up" }).click();
    const setUp = page.getByRole("region", {
      name: "Let your sessions work together",
    });
    await expect(setUp.getByRole("heading", { level: 3 })).toHaveText([
      "One command",
      "Or the lines to copy",
    ]);
    await setUp.getByRole("button", { name: "Copy the command" }).click();
    expect(await copiedText(page)).toBe(PLUGIN.command);
    await picture(page, "sessions-plugin");
    await audit(page);
  });

  test("both ways at once, or a plugin that finds nothing, is said even with nothing missing (0.246.0)", async ({
    page,
  }) => {
    const all = {
      ...SET_UP,
      lines: null,
      parts: SET_UP.parts.map((part) => ({ ...part, set: true })),
    };
    const setUp = page.getByRole("region", {
      name: "Let your sessions work together",
    });
    await start(page, true, {
      sessions_setup: {
        result: {
          ...all,
          plugin: { ...PLUGIN, on: true, works: true, twice: ["holds"] },
        },
      },
    });
    await open(page, "Sessions");
    await expect(setUp).toContainText("run twice at every step");
    await expect(setUp.getByRole("listitem")).toHaveCount(1);
    await expect(setUp.locator("pre")).toHaveText(PLUGIN.remove);
    await picture(page, "sessions-plugin-twice");
    await audit(page);
    await start(page, true, {
      sessions_setup: { result: { ...all, plugin: { ...PLUGIN, on: true } } },
    });
    await open(page, "Sessions");
    await expect(setUp).toContainText("it does not find the Companion");
    await audit(page);
  });

  test("led there twice, the panel opens again; all set up, the words for CLAUDE.md are by the line", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await start(page);
    const fold = page
      .getByRole("region", { name: "Let your sessions work together" })
      .locator("details")
      .first();
    for (const time of [1, 2]) {
      await page.getByRole("button", { name: "How to set it up" }).click();
      await expect(fold, `time ${time}`).toHaveAttribute("open", "");
      await fold.locator("summary").first().click();
      await expect(fold).not.toHaveAttribute("open", "");
      await open(page, "Home");
    }
    await start(page, true, {
      sessions_setup: {
        result: {
          ...SET_UP,
          lines: null,
          parts: SET_UP.parts.map((part) => ({ ...part, set: true })),
        },
      },
    });
    await open(page, "Sessions");
    await page.getByRole("tab", { name: "At work" }).click();
    await page.getByText("Nobody uses the line for the PC").click();
    await expect(
      page.getByRole("region", { name: "Let your sessions work together" }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Copy the words for CLAUDE.md" })
      .click();
    await expect(page.getByText("Copied.")).toBeVisible();
    expect(await copiedText(page)).toContain("tool claims take");
    await audit(page);
  });

  test("a set-up that cannot be read says so, since no panel means all is set", async ({
    page,
  }) => {
    await start(page, true, {
      sessions_setup: {
        failure: { code: "refused", detail: "a sample reason" },
      },
    });
    await open(page, "Sessions");
    const setUp = page.getByRole("region", {
      name: "Let your sessions work together",
    });
    await expect(setUp).toContainText("What is set up could not be read");
    await audit(page);
  });

  test("two repositories of one name are both shown, each with its folder", async ({
    page,
  }) => {
    const app = (root: string) => ({
      repository: "app",
      root,
      files: [{ path: "a.ts", whose: "nobody", who: [] }],
    });
    await start(page, true, {
      sessions_checkouts: {
        result: {
          checkouts: [app("C:\\Sample\\one\\app"), app("C:\\Sample\\two\\app")],
        },
      },
    });
    await open(page, "Sessions");
    await page.getByRole("tab", { name: "At work" }).click();
    await expect(page.getByText("C:\\Sample\\one\\app")).toBeVisible();
    await expect(page.getByText("C:\\Sample\\two\\app")).toBeVisible();
    await audit(page);
  });

  test("a question about a decision can be asked with no game on the list", async ({
    page,
  }) => {
    await start(page);
    await open(page, "Decisions");
    await page
      .getByRole("button", { name: /^Ask a session/ })
      .first()
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save the note" }),
    ).toBeVisible();
    await audit(page);
  });

  test("every hook turned off is said, since adding lines would not help", async ({
    page,
  }) => {
    await start(page, true, {
      sessions_setup: { result: { ...SET_UP, off: true } },
    });
    await page.getByRole("button", { name: "How to set it up" }).click();
    await expect(
      page.getByText("turn every hook off (disableAllHooks)"),
    ).toBeVisible();
    await audit(page);
  });

  test("Decisions: a worktree's own question, and the answers to give a session nobody tells", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await start(page);
    await open(page, "Decisions");
    await expect(
      page.getByRole("heading", { level: 2, name: /recipes/ }),
    ).toHaveCount(2);
    await expect(
      page.getByText("in the session's own worktree pantry"),
    ).toBeVisible();
    await expect(page.getByText("are not told of your answers")).toBeVisible();
    await page
      .getByRole("button", { name: "Copy my answers for a session" })
      .click();
    const copied = await copiedText(page);
    expect(copied).toContain(
      "- paper-size: Which paper should a recipe be laid out for? My answer: A4 and Letter (A4 first)",
    );
    // One raised on the page is in no file of the repository, and is taken off the list by a command.
    const [ofTheFile, raised] = copied.split(
      "My answers to questions I raised",
    );
    expect(ofTheFile).not.toContain("family-ab12");
    expect(raised).toContain(
      "- family-ab12: Bring the two lists together? My answer: Yes",
    );
    expect(raised).toContain(
      '"C:/Sample/python.exe" -m phobos_modkit decisions settle --root . --id NAME',
    );
    await picture(page, "decisions");
    await audit(page);
  });

  test("with no question at all, Decisions says how one comes there", async ({
    page,
  }) => {
    await start(page, true, {
      decisions_list: { result: { waiting: 0, repositories: [] } },
    });
    await open(page, "Decisions");
    await expect(
      page.locator("main").getByText("config/decisions.json").first(),
    ).toBeVisible();
    await audit(page);
  });

  test("a page about a game says there is none yet, under its own title", async ({
    page,
  }) => {
    await start(page);
    await open(page, "Changes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Changes");
    await expect(page.getByText("there is none yet")).toBeVisible();
    await picture(page, "no-game");
    await audit(page);
    await page.getByRole("button", { name: "Add one on Home" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Welcome to D'thorga Companion",
    );
  });

  test("a project's folder is added, or refused with the reason", async ({
    page,
  }) => {
    await start(page, true, {
      pick_path: { result: "C:\\Sample\\notes" },
      add_project_folder: {
        failure: {
          code: "refused",
          detail:
            "C:\\Sample\\notes is not kept with git: there is no .git in it",
        },
      },
    });
    const panel = page.getByRole("region", {
      name: "Add a project that isn't a game",
    });
    await panel
      .getByRole("button", { name: "Choose the project's folder…" })
      .click();
    await expect(panel.getByRole("status")).toContainText(
      "Nothing was added: C:\\Sample\\notes is not kept with git",
    );
  });

  for (const [name, stark] of [
    ["narrow", false],
    ["stark", true],
  ] as const)
    test(`${name}: everything stays in reach`, async ({ page }) => {
      await page.setViewportSize({ width: stark ? 1440 : 700, height: 900 });
      await start(page);
      await page.evaluate(
        (on) => document.documentElement.toggleAttribute("data-stark", on),
        stark,
      );
      await expect(
        page.getByRole("region", { name: "Agent sessions" }),
      ).toBeVisible();
      const beyond = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(beyond).toBeLessThanOrEqual(1);
      await picture(page, `home-${name}`);
      await audit(page);
    });
});
