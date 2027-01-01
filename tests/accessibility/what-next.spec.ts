import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  healthyKit,
  mockHost,
  sampleAiStatus,
  sampleHome,
  type Answer,
  toPage,
} from "./host";
import { readFileSync } from "node:fs";
import { comeBack, halfWritten, remembers } from "./remembering";

/**
 * What next, first on Sessions (0.250.0; `docs/what-next.md`). Every name is invented and the host is a stand-in: no test here writes a
 * handoff, keeps a word about a slice or opens an editor.
 */
const NOW = new Date("2027-01-01T20:24:00");
const ago = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString();

const slice = (id: string, name: string, more: object = {}) => ({
  repository: "first-mods",
  id,
  name,
  projectTitle: "The garden lamp",
  go: { date: "2027-01-01", words: "Go" },
  waitingPieces: [],
  files: ["src/Lamp.cs"],
  filesYours: false,
  first: false,
  apart: false,
  queued: null,
  taken: null,
  ...more,
});
const group = (id: string, wave: number, slices: object[], more = {}) => ({
  id,
  repository: "first-mods",
  project: "lamp",
  projectTitle: "The garden lamp",
  wave,
  first: false,
  slices,
  joinedBy: [],
  suggested: null,
  comesAfter: [],
  alsoHeld: [],
  ...more,
});
const BEEHIVES = {
  id: "beehives",
  name: "Beehives",
  typed: ["Beehives"],
  program: "Claude Code",
  folder: "first-mods",
  state: "running",
  doing: "you",
  words: "",
  since: ago(31),
  holds: [],
  place: null,
  deaf: null,
};
const ANSWER = {
  at: ago(0),
  planAt: ago(4),
  changed: false,
  lists: 3,
  maxTogether: 6,
  sorting: null,
  notPrepared: null,
  refused: [],
  waitingForGo: 28,
  needs: {
    count: 3,
    unread: 1,
    items: [
      {
        kind: "landing",
        since: ago(300),
        what: "Stone walls 1.2.0",
        why: "The gate failed: python-tests",
        by: "Stone walls",
        repository: "first-mods",
      },
      {
        kind: "cards",
        since: ago(200),
        repository: "second-mods",
        cards: 2,
        question: "Should the bell ring at night?",
        id: "bell-night",
      },
      { kind: "session", since: ago(31), session: BEEHIVES },
    ],
  },
  groups: [
    group(
      "lamp-s2",
      1,
      [
        slice("lamp-s2", "A coloured lamp", { first: true }),
        slice("lamp-s3", "The lamp at night", {
          waitingPieces: [{ id: "lamp-s3.2", waitsOn: ["your picks"] }],
        }),
      ],
      { first: true, joinedBy: ["src/Lamp.cs"] },
    ),
    group("well-s1", 1, [
      slice("well-s1", "A deeper well", {
        queued: {
          id: "h1",
          by: "D'thorga Companion",
          at: ago(20),
          opened: null,
          prepared: false,
          slices: ["well-s1"],
        },
      }),
    ]),
    group("mill-s1", 1, [slice("mill-s1", "The mill turns")], {
      alsoHeld: [{ name: "Old mail", file: "src/Mill.cs" }],
    }),
    group("gate-s1", 1, [slice("gate-s1", "A gate that closes")]),
    group("path-s1", 1, [slice("path-s1", "A gravel path")]),
    group("barn-s1", 2, [slice("barn-s1", "The barn door")], {
      comesAfter: [
        { kind: "session", name: "Boat engines", file: "src/Door.cs" },
        { kind: "group", name: "A gate that closes", file: "src/Gate.cs" },
      ],
    }),
  ],
  own: [
    {
      id: "h2",
      name: "Why the well is slow",
      repository: "first-mods",
      at: ago(60),
    },
  ],
  heldBack: [
    {
      repository: "first-mods",
      id: "roof-s1",
      name: "A slate roof",
      projectTitle: "The house",
      kind: "yours",
      why: "Mazzy's drawing of it",
      at: ago(600),
    },
    {
      repository: "first-mods",
      id: "roof-s2",
      name: "A chimney",
      projectTitle: "The house",
      kind: "waits",
      why: "Waits on a slate roof.",
    },
  ],
  unknown: [slice("fence-s4", "A trial fence", { files: [] })],
};

type Asked = [string, Record<string, unknown>][];
async function open(page: Page, answers: Record<string, Answer> = {}) {
  await page.clock.setFixedTime(NOW);
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    sessions_setup: { result: { file: "", parts: [], lines: null } },
    next_work: { result: ANSWER },
    next_work_mark: { result: { ok: true } },
    how_far: { result: 1 },
    choose_how_far: { result: 0 },
    designs_queue_add: { result: { ok: true, handoff: {} } },
    message_leave: { result: { ok: true, message: {} } },
    decisions_list: { result: [] },
    ...answers,
  });
  await page.addInitScript(() => {
    const scope = window as unknown as {
      asked: [string, unknown][];
      __TAURI_INTERNALS__: {
        invoke: (command: string, args?: unknown) => Promise<unknown>;
      };
    };
    const inner = scope.__TAURI_INTERNALS__.invoke;
    scope.asked = [];
    scope.__TAURI_INTERNALS__.invoke = (command, args) => {
      const { onProgress: _, ...plain } = (args ?? {}) as Record<
        string,
        unknown
      >;
      scope.asked.push([command, plain]);
      return inner(command, args);
    };
  });
  await page.goto("/");
  await toPage(page, "Sessions");
}
const asked = (page: Page, command: string) =>
  page.evaluate(
    (which) =>
      (window as unknown as { asked: Asked }).asked
        .filter(([name]) => name === which)
        .map(([, args]) => args),
    command,
  );
async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
}
/** Pictures for a person to look at, only when asked for: `NEXT_PICTURES=folder`. */
async function picture(page: Page, name: string) {
  const folder = process.env.NEXT_PICTURES;
  if (folder)
    await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}
const region = (page: Page, name: string) => page.getByRole("region", { name });
const beyond = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

test("the first tab says what needs you and what can start, and asks for nothing", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole("tab", { name: "What next" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator(".lead")).toHaveText(
    "3 things need you. 5 pieces of work can start now, side by side. 1 is prepared already, and waits for you to open it.",
  );
  const needs = region(page, "Needs you");
  await expect(needs.getByRole("heading", { level: 3 })).toHaveText([
    "Stone walls 1.2.0",
    "second-mods: 2 questions wait",
    "Beehives",
  ]);
  await expect(needs).toContainText("The gate failed: python-tests");
  await expect(needs).toContainText("The questions of 1 repository were not");

  const ready = region(page, "Ready to start");
  await expect(ready.getByText("Side by side now: 5")).toBeVisible();
  await expect(ready.getByRole("heading", { level: 4 })).toHaveCount(4);
  await expect(ready).toContainText("they change the same files, src/Lamp.cs");
  await expect(ready).toContainText(
    "Not in this yet: lamp-s3.2, which waits for your picks",
  );
  await expect(ready).toContainText("Old mail also holds a file this changes");
  await expect(ready).toContainText("28 more slices wait for your go.");
  await ready.getByRole("button", { name: "Show the other 1" }).click();
  await expect(ready.getByText("A gravel path")).toBeVisible();
  await ready.getByText("One after another: 1").click();
  await expect(ready).toContainText("After Boat engines, which is at work:");
  await expect(ready).toContainText("After A gate that closes: src/Gate.cs");
  await audit(page);

  // Sorted from the last reading, and no list read again: none changed, and it is four minutes old.
  for (const args of await asked(page, "next_work"))
    expect(args).toEqual({ kept: true });
  for (const command of [
    "next_work_mark",
    "designs_queue_add",
    "handoff_open",
    "choose_how_far",
  ])
    expect(await asked(page, command)).toEqual([]);
});

test("Prepare puts your own words in the handoff, and starts nothing", async ({
  page,
}) => {
  await open(page);
  const box = page.getByLabel("Your own words for The mill turns");
  await box.fill("Oil it first.");
  await page.getByRole("button", { name: "Prepare The mill turns" }).click();
  await expect(page.getByText("Prepared: The mill turns.")).toBeVisible();
  await expect(box).toHaveValue("");
  expect(await asked(page, "designs_queue_add")).toEqual([
    {
      repository: "first-mods",
      slice: "mill-s1",
      words: "Oil it first.",
    },
  ]);
  expect(await asked(page, "handoff_open")).toEqual([]);
  // One that lies in the queue already is not prepared twice.
  await expect(
    page.getByRole("button", { name: "Prepare A deeper well" }),
  ).toHaveCount(0);
});

test("a refusal keeps your words and says why", async ({ page }) => {
  await open(page, {
    designs_queue_add: {
      result: { ok: false, refusal: "Boat engines put it there already" },
    },
  });
  const box = page.getByLabel("Your own words for The mill turns");
  await box.fill("Oil it first.");
  await page.getByRole("button", { name: "Prepare The mill turns" }).click();
  await expect(
    page.getByText("Nothing was prepared: Boat engines put it there already"),
  ).toBeVisible();
  await expect(box).toHaveValue("Oil it first.");
});

test("It is not ready wants your reason, keeps it, and the keyboard is left somewhere", async ({
  page,
}) => {
  await open(page);
  const button = page.getByRole("button", {
    name: "The mill turns is not ready",
  });
  await button.click();
  await expect(
    page.getByText("Write in the box what it waits for"),
  ).toBeVisible();
  const box = page.getByLabel("Your own words for The mill turns");
  await expect(box).toBeFocused();
  expect(await asked(page, "next_work_mark")).toEqual([]);
  await box.fill("the new millstone");
  await button.click();
  await expect(page.getByText("Held back: The mill turns.")).toBeFocused();
  expect(await asked(page, "next_work_mark")).toEqual([
    {
      kind: "not-ready",
      repository: "first-mods",
      slice: "mill-s1",
      words: "the new millstone",
    },
  ]);
});

test("first, back in order, ready now, and what nobody can tell of", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Put The mill turns first" }).click();
  await expect(page.getByText("The mill turns comes first now.")).toBeVisible();
  await page.getByText("Only this one A coloured lamp").click();
  const lamp = page.getByRole("button", { name: "Put A coloured lamp first" });
  await expect(lamp).toHaveAttribute("aria-pressed", "true");
  await lamp.click();
  await expect(page.getByText("A coloured lamp is back in the")).toBeVisible();

  const held = region(page, "Held back");
  await held.getByText("Held back: 2").click();
  await expect(held).toContainText(
    "You said it waits for: Mazzy's drawing of it",
  );
  await expect(
    held.getByRole("button", { name: "A chimney is ready now" }),
  ).toHaveCount(0);
  await held.getByRole("button", { name: "A slate roof is ready now" }).click();
  await expect(
    page.getByText("A slate roof is no longer held back."),
  ).toBeVisible();

  const unknown = region(page, "Looks ready, but nobody can tell");
  const files = unknown.getByRole("button", {
    name: "A trial fence changes these files",
  });
  await files.click();
  await expect(unknown.getByText("Write it in the box first.")).toBeVisible();
  await unknown
    .getByLabel("What A trial fence waits for, or the files it changes")
    .fill("src/Fence.cs");
  await files.click();
  await expect(
    page.getByText("The files of A trial fence are noted"),
  ).toBeVisible();
  expect(
    (await asked(page, "next_work_mark")).map((one) => [one.kind, one.slice]),
  ).toEqual([
    ["first", "mill-s1"],
    ["in-order", "lamp-s2"],
    ["ready", "roof-s1"],
    ["files", "fence-s4"],
  ]);
});

test("the lists are read again behind what is shown where one changed, and a failure is said once", async ({
  page,
}) => {
  await open(page, {
    next_work: { result: { ...ANSWER, changed: true } },
  });
  await expect(page.locator(".lead")).toContainText("3 things need you.");
  await expect
    .poll(async () =>
      (await asked(page, "next_work")).filter((one) => one.kept === false),
    )
    .toHaveLength(1);
  // Changed still, and read a moment ago: it waits rather than read again and again.
  await page.getByRole("button", { name: "Put The mill turns first" }).click();
  await expect(page.getByText("The mill turns comes first now.")).toBeVisible();
  expect(
    (await asked(page, "next_work")).filter((one) => one.kept === false),
  ).toHaveLength(1);
});

test("the level that only shows offers nothing", async ({ page }) => {
  await open(page, { how_far: { result: 0 } });
  await expect(page.getByText("Level 0, Shows.")).toBeVisible();
  await expect(page.getByText("A deeper well")).toBeVisible();
  for (const name of [/^Prepare/, /is not ready$/, /^Put .* first$/])
    await expect(page.getByRole("button", { name })).toHaveCount(0);
  const levels = region(page, "How far it goes");
  await expect(
    levels.getByRole("button", { name: "Use Shows" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    levels.getByRole("button", { name: "Use Prepares" }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Sort these for me" }),
  ).toHaveCount(0);
});

test("how far it goes is chosen at the foot of the page, and in Settings", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("button", { name: "How far it goes", exact: true })
    .click();
  const levels = region(page, "How far it goes");
  await expect(levels).toBeInViewport();
  await levels.getByRole("button", { name: "Use Shows" }).click();
  await expect(levels.getByText("What next is now at Shows.")).toBeVisible();
  expect(await asked(page, "choose_how_far")).toEqual([{ level: 0 }]);

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("tab", { name: "Games" }).click();
  await expect(
    region(page, "How far it goes").getByRole("button", { name: "Use Shows" }),
  ).toBeVisible();
  await audit(page);
});

test("nothing planned, and a first reading that failed", async ({ page }) => {
  await open(page, {
    next_work: {
      result: {
        ...ANSWER,
        planAt: null,
        lists: 0,
        needs: { items: [], count: 0, unread: 0 },
        groups: [],
        own: [],
        heldBack: [],
        unknown: [],
        waitingForGo: 0,
      },
    },
  });
  await expect(page.locator(".lead")).toHaveText(
    "Nothing needs you. No repository on your games list keeps design lists, so there is no planned work to sort.",
  );
  await expect(region(page, "Needs you")).toContainText("Nothing needs you");
  await expect(region(page, "Waiting to start")).toBeVisible();
  await audit(page);
});

test("words half written stand in their box after a power cut", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await toPage(page, "Sessions");
  await page
    .getByLabel("Your own words for the 2 slices of The garden lamp")
    .fill("Paint it blue first.");
  await comeBack(page);
  await expect(
    page.getByLabel("Your own words for the 2 slices of The garden lamp"),
  ).toHaveValue("Paint it blue first.");
  await page
    .getByRole("button", {
      name: "Prepare the 2 slices of The garden lamp as one",
    })
    .click();
  await expect.poll(() => halfWritten(page)).toEqual({});
});

test("several slices become one handoff, with one box for your words, and one of them can stand apart", async ({
  page,
}) => {
  await open(page);
  const ready = region(page, "Ready to start");
  const box = page.getByLabel(
    "Your own words for the 2 slices of The garden lamp",
  );
  await box.fill("Paint it blue first.");
  await ready
    .getByRole("button", {
      name: "Prepare the 2 slices of The garden lamp as one",
    })
    .click();
  await expect(page.getByText("Prepared as one: 2 slices.")).toBeVisible();
  await expect(box).toHaveValue("");
  expect(await asked(page, "designs_queue_add")).toEqual([
    {
      repository: "first-mods",
      slice: "lamp-s2",
      with: ["lamp-s3"],
      name: "",
      words: "Paint it blue first.",
    },
  ]);
  await ready.getByText("Only this one The lamp at night").click();
  await audit(page);
  await picture(page, "joined");
  await ready
    .getByRole("button", { name: "Keep The lamp at night apart" })
    .click();
  await expect(
    page.getByText("The lamp at night is kept apart now."),
  ).toBeFocused();
  expect(await asked(page, "next_work_mark")).toMatchObject([
    { kind: "apart", slice: "lamp-s3" },
  ]);
});

test("what prepared itself says so, and only your own words make another", async ({
  page,
}) => {
  const queued = {
    id: "h7",
    by: "D'thorga Companion",
    at: ago(3),
    opened: null,
    prepared: true,
    slices: ["lamp-s2", "lamp-s3"],
  };
  await open(page, {
    how_far: { result: 2 },
    next_work: {
      result: {
        ...ANSWER,
        notPrepared: "the handoffs folder is full",
        groups: [
          group("lamp-s2", 1, [
            slice("lamp-s2", "A coloured lamp", { queued }),
            slice("lamp-s3", "The lamp at night", { queued }),
          ]),
          group("gate-s1", 1, [
            slice("gate-s1", "A gate that closes", { apart: true }),
          ]),
        ],
      },
    },
  });
  await expect(page.getByText("Level 2, Prepares.")).toBeVisible();
  const ready = region(page, "Ready to start");
  await expect(
    ready.getByText("Prepared by itself. It waits under Waiting to start."),
  ).toHaveCount(1);
  await expect(ready).toContainText(
    "Nothing was prepared by itself: the handoffs folder is full",
  );
  await expect(ready).toContainText("You keep it apart from the others.");
  await expect(
    ready.getByRole("button", { name: "Let A gate that closes join again" }),
  ).toBeVisible();
  const again = ready.getByRole("button", {
    name: "Prepare The garden lamp with my words",
  });
  await again.click();
  await expect(ready).toContainText("Write them in the box, then press again.");
  expect(await asked(page, "designs_queue_add")).toEqual([]);
  const box = page.getByLabel(
    "Your own words for the 2 slices of The garden lamp",
  );
  await expect(box).toBeFocused();
  await box.fill("Blue.");
  await again.click();
  await expect.poll(() => asked(page, "designs_queue_add")).toHaveLength(1);
  await audit(page);
});

const PREPARED = {
  id: 7,
  what: "sort-work",
  service: "Claude Code",
  model: "default",
  local: false,
  kind: "program",
  charged: false,
  tools: false,
  instruction: "You help a person plan an evening.",
  text: "slice: first-mods/mill-s1",
  characters: 25,
};
const says = (text: string) => ({
  result: {
    step: "answered",
    answer: {
      text,
      stop: "finished",
      problem: null,
      inputTokens: 10,
      outputTokens: 20,
    },
    calls: [],
    toolsUnavailable: false,
  },
});
const SORTED = {
  ok: true,
  problems: [],
  groups: [
    {
      name: "The mill and its gate",
      why: "Both are one walk from the road.",
      slices: [
        { repository: "first-mods", id: "mill-s1", name: "The mill turns" },
        { repository: "first-mods", id: "gate-s1", name: "A gate that closes" },
      ],
    },
  ],
};

test("Sort these for me shows what goes first, changes nothing until you use it, and can be taken back", async ({
  page,
}) => {
  await open(page, {
    ai_status: { result: sampleAiStatus },
    ai_prepare_sort: { result: PREPARED },
    ai_send: says('{"groups": []}'),
    next_work_sort_check: { result: SORTED },
    next_work_sort_use: { result: SORTED },
  });
  const ready = region(page, "Ready to start");
  await ready.getByRole("button", { name: "Sort these for me" }).click();
  await expect(ready).toContainText("slice: first-mods/mill-s1");
  expect(await asked(page, "ai_send")).toEqual([]);
  await ready.getByRole("button", { name: "Send", exact: true }).click();
  const found = region(page, "It holds against the lists.");
  await expect(found).toContainText("Both are one walk from the road.");
  await expect(ready.getByText('{"groups": []}')).toBeHidden();
  expect(await asked(page, "next_work_sort_use")).toEqual([]);
  await audit(page);
  await picture(page, "sorted");
  await found.getByRole("button", { name: "Use its sorting" }).click();
  await expect(
    page.getByText("Sorted as Claude Code suggested."),
  ).toBeFocused();
  expect(await asked(page, "next_work_sort_use")).toEqual([
    { answer: '{"groups": []}', by: "Claude Code" },
  ]);
  await expect(
    ready.getByRole("button", { name: "Sort these for me" }),
  ).toBeVisible();
});

test("an answer that does not hold is said line by line, and asking again sends those lines", async ({
  page,
}) => {
  await open(page, {
    ai_status: { result: sampleAiStatus },
    ai_prepare_sort: { result: PREPARED },
    ai_send: says("{}"),
    next_work_sort_check: {
      result: {
        ok: false,
        problems: ["mill-s1 is in no group: the answer lost it."],
        groups: [],
      },
    },
  });
  const ready = region(page, "Ready to start");
  await ready.getByRole("button", { name: "Sort these for me" }).click();
  await ready.getByRole("button", { name: "Send", exact: true }).click();
  await expect(ready).toContainText("mill-s1 is in no group");
  await expect(
    ready.getByRole("button", { name: "Use its sorting" }),
  ).toBeDisabled();
  await audit(page);
  await ready.getByRole("button", { name: "Ask again", exact: true }).click();
  await expect
    .poll(() => asked(page, "ai_prepare_sort"))
    .toEqual([{ again: false }, { again: true }]);
  await ready.getByRole("button", { name: "Leave it as it is" }).click();
  await expect(ready.getByText("mill-s1 is in no group")).toHaveCount(0);
});

test("a sorting in use says whose it is, and goes back to the plain one", async ({
  page,
}) => {
  await open(page, {
    ai_status: { result: { ...sampleAiStatus, ready: false } },
    next_work_sort_plain: { result: null },
    next_work: {
      result: {
        ...ANSWER,
        sorting: { by: "Claude Code", at: ago(9) },
        groups: [
          group(
            "mill-s1",
            1,
            [
              slice("mill-s1", "The mill turns", { projectTitle: "The mill" }),
              slice("gate-s1", "A gate that closes", { projectTitle: "Gates" }),
            ],
            {
              suggested: {
                name: "The mill and its gate",
                why: "Both are one walk from the road.",
                by: "Claude Code",
                at: ago(9),
              },
            },
          ),
        ],
      },
    },
  });
  const ready = region(page, "Ready to start");
  await expect(
    ready.getByRole("heading", { name: "The mill and its gate" }),
  ).toBeVisible();
  await expect(ready).toContainText("Claude Code says");
  await expect(ready).toContainText("gate-s1 · Gates");
  await expect(ready).toContainText("Choose one in Settings, under AI");
  await audit(page);
  await picture(page, "suggested");
  await ready
    .getByRole("button", { name: "Back to the plain sorting" })
    .click();
  await expect(page.getByText("Back to the plain sorting: only")).toBeFocused();
  expect(await asked(page, "next_work_sort_plain")).toHaveLength(1);
});

const idea = (id: string, words: string, more: object = {}) => ({
  id,
  idea: words,
  why: "It burns oil all night.",
  by: "Boat engines",
  how: "left",
  repository: "second-mods",
  at: ago(40),
  kept: false,
  ...more,
});
const IDEAS = {
  ideas_read: {
    result: {
      stand: 5,
      ideas: [
        idea("1", "Let the lamp dim at dawn"),
        idea("2", "A bell by the well", {
          how: "asked",
          by: "Claude Code",
          kept: true,
        }),
      ],
    },
  },
  ideas_settle: { result: { ok: true } },
};

test("an unlisted idea is kept, waved away, or put in your own handoff for you to change", async ({
  page,
}) => {
  await open(page, {
    ...IDEAS,
    handoffs_waiting: {
      result: {
        handoffs: [],
        projects: [
          { name: "first-mods", root: "D:/first-mods" },
          { name: "second-mods", root: "D:/second-mods" },
        ],
        opensIn: "project",
        unread: [],
        maxName: 120,
        maxWords: 60000,
        way: { state: "no-editor" },
      },
    },
  });
  const ideas = region(page, "Unlisted ideas");
  await expect(ideas).toContainText("Left by Boat engines");
  await expect(ideas).toContainText("You asked Claude Code for it");
  await expect(
    ideas.getByRole("button", { name: "Ask for an unlisted idea" }),
  ).toHaveCount(0);
  await audit(page);
  await picture(page, "ideas");
  await ideas
    .getByRole("button", { name: "Keep: Let the lamp dim at dawn" })
    .click();
  await expect(ideas.getByText("Kept. It stays here")).toBeFocused();
  await ideas
    .getByRole("button", { name: "Wave away: A bell by the well" })
    .click();
  await expect(ideas.getByText("It is not offered again.")).toBeFocused();
  expect(await asked(page, "ideas_settle")).toEqual([
    { id: "1", keep: true },
    { id: "2", keep: false },
  ]);

  const handoff = ideas.getByRole("button", {
    name: "Make a handoff of: Let the lamp dim at dawn",
  });
  await handoff.click();
  const waiting = region(page, "Waiting to start");
  const name = waiting.getByLabel("Name", { exact: true });
  await expect(name).toBeFocused();
  await expect(name).toHaveValue("Let the lamp dim at dawn");
  await expect(waiting.getByRole("combobox")).toHaveValue("D:/second-mods");
  await expect(waiting.getByRole("textbox").nth(1)).toHaveValue(
    "Let the lamp dim at dawn\n\nIt burns oil all night.",
  );
  // What the person has begun is never written over.
  await name.fill("My own");
  await handoff.click();
  await expect(ideas.getByText("A handoff is half written")).toBeFocused();
  await expect(name).toHaveValue("My own");
});

test("an idea is asked for on a press, after what goes was shown", async ({
  page,
}) => {
  await open(page, {
    ...IDEAS,
    ai_status: { result: sampleAiStatus },
    ai_prepare_idea: { result: { ...PREPARED, what: "unlisted-idea" } },
    ai_send: says('{"idea": "A door for the bees"}'),
    ideas_answered: {
      result: { ok: false, refusal: "one much like it was waved away" },
    },
  });
  const ideas = region(page, "Unlisted ideas");
  await ideas.getByRole("button", { name: "Ask for an unlisted idea" }).click();
  await ideas.getByRole("button", { name: "Send", exact: true }).click();
  await expect(
    ideas.getByText("Nothing was kept: one much like it was waved away"),
  ).toBeFocused();
  expect(await asked(page, "ideas_answered")).toEqual([
    { answer: '{"idea": "A door for the bees"}', by: "Claude Code" },
  ]);
  await audit(page);
});

/** What is worth saying once (0.251.0). */
const notice = (kind: string, name: string, more: object = {}) => ({
  kind,
  key: `${kind} ${name}`,
  session: `id-${name.replaceAll(" ", "-")}`,
  name,
  at: ago(90),
  facts: {},
  ...more,
});
const asks = (name: string, minutes: number, question: string) =>
  notice("question", name, { at: ago(minutes), facts: { question } });
const NOTICES = {
  at: ago(0),
  putAway: 2,
  off: [],
  notices: [
    asks("Old mail", 4000, "Shall the letters keep their seals?"),
    asks("Boat engines", 120, "Do you want the third engine too?"),
    notice("waits", "Beehives", { at: ago(31) }),
    notice("long", "Boat engines", { facts: { times: 7 } }),
    notice("stoppedTwice", "Stone walls", {
      facts: { why: "The gate failed: python-tests", repository: "first-mods" },
    }),
    notice("stoppedTwice", "Old mail", {
      facts: { why: "The gate failed: links", repository: "first-mods" },
    }),
    ...["A tin roof", "A stone path", "A wind vane"].map((name) =>
      notice("notStarted", name, { session: null }),
    ),
  ],
};
const EDITOR = {
  note_session_way: {
    result: { state: "ready", editor: "Visual Studio Code" },
  },
  notice_open: { result: { editor: "Visual Studio Code" } },
  notices_not_now: { result: null },
};

test("questions left in last words stand under Needs you, the newest first, and open or go away", async ({
  page,
}) => {
  await open(page, { notices_read: { result: NOTICES }, ...EDITOR });
  await expect(page.locator(".lead")).toContainText(
    "3 things need you. 2 questions were left in sessions' last words.",
  );
  const needs = region(page, "Needs you");
  await expect(needs.getByRole("heading", { level: 4 })).toHaveText([
    "Boat engines",
    "Old mail",
  ]);
  const sentence = needs.getByText("Do you want the third engine too?");
  await expect(sentence).toHaveAttribute("data-secret", "");
  await needs
    .getByRole("button", { name: "Open Boat engines in Visual Studio Code" })
    .click();
  await expect(needs).toContainText("Nothing was written there.");
  expect(await asked(page, "notice_open")).toEqual([
    { key: "question Boat engines" },
  ]);
  await audit(page);

  await needs.getByRole("button", { name: "Not now: Old mail" }).click();
  await expect(page.getByText("Put away for two weeks.")).toBeFocused();
  await needs.getByRole("button", { name: "Not now, for all 2" }).click();
  await expect(page.getByText("2 put away for two weeks.")).toBeFocused();
  expect(await asked(page, "notices_not_now")).toEqual([
    { keys: ["question Old mail"] },
    { keys: ["question Boat engines", "question Old mail"] },
  ]);
});

test("worth knowing says each once, three of a kind together, and asks for a handoff on a press", async ({
  page,
}) => {
  await open(page, { notices_read: { result: NOTICES }, ...EDITOR });
  const worth = region(page, "Worth knowing");
  await expect(worth).toContainText(
    "Boat engines has grown long: its memory was shortened 7 times",
  );
  await expect(worth).toContainText("3 handoffs were prepared and never");
  // Under Needs you already: the session that waits, and the finished work that stopped.
  await expect(worth).not.toContainText("Beehives");
  await expect(worth).not.toContainText("Stone walls");
  await expect(worth).toContainText("The gate failed: links");
  await worth
    .getByRole("button", { name: "Ask Boat engines for a handoff" })
    .click();
  await expect(worth).toContainText("Left for Boat engines.");
  const [left] = await asked(page, "message_leave");
  expect(left).toMatchObject({ session: "id-Boat-engines" });
  await worth.getByText("Show each").click();
  await expect(worth.getByText("A stone path")).toBeVisible();
  await audit(page);
  await picture(page, "notices-next");
});

test("notices that did not read are never told as none", async ({ page }) => {
  await open(page, {
    notices_read: {
      failure: { code: "refused", detail: "the record is damaged" },
    },
  });
  await expect(region(page, "Needs you")).toContainText(
    "were not read, so they are not counted",
  );
  await expect(region(page, "Worth knowing")).toHaveCount(0);
});

test("Home says them in a line each, without the sentence, and each kind has its switch", async ({
  page,
}) => {
  await open(page, {
    notices_read: { result: NOTICES },
    notices_choose: { result: ["long"] },
    notices_bring_back: { result: null },
    ...EDITOR,
  });
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await expect(
    page.getByText("3 handoffs were prepared and never started"),
  ).toBeVisible();
  await expect(
    page.getByText("Old mail left a question in its last words"),
  ).toBeVisible();
  await expect(page.getByText("Shall the letters keep")).toHaveCount(0);
  await audit(page);
  await picture(page, "notices-home");

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("tab", { name: "Games" }).click();
  const panel = region(page, "Notices about agent sessions");
  const long = panel.getByRole("button", { name: "A session has grown long" });
  await expect(long).toHaveAttribute("aria-pressed", "true");
  await long.click();
  await expect(long).toHaveAttribute("aria-pressed", "false");
  await expect(panel).toContainText("Off: A session has grown long.");
  expect(await asked(page, "notices_choose")).toEqual([
    { kind: "long", on: false },
  ]);
  await panel
    .getByRole("button", { name: "Bring back what I put away" })
    .click();
  await expect(panel).toContainText("is said again");
  await audit(page);
  await picture(page, "notices-settings");
});

/** A theme that ships, as the host gives it. */
const theme = (file: string) => {
  const active = JSON.parse(readFileSync(`themes/${file}.json`, "utf-8"));
  return {
    result: {
      chosen: active.id,
      active,
      themes: [{ theme: active, built_in: true }],
      unreadable: [],
      fell_back: null,
      turning: {
        when: "never",
        turns_at: 4,
        ticked: [active.id],
        enough: false,
      },
    },
  };
};
for (const look of ["open-sea", "high-contrast"] as const)
  for (const width of [1920, 1280, 360])
    test(`nothing falls off the side: ${look}, ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, { theme_status: theme(look) });
      await expect(page.locator(".lead")).toBeVisible();
      await expect(page.locator(".dragon").first()).toBeVisible({
        visible: look !== "high-contrast",
      });
      expect(await beyond(page)).toBeLessThanOrEqual(1);
      await picture(page, `next-${look}-${width}`);
      await audit(page);
    });
