import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";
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
  go: { date: "2027-01-01", words: "Go" },
  waitingPieces: [],
  files: ["src/Lamp.cs"],
  filesYours: false,
  first: false,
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
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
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
  const box = page.getByLabel("Your own words for A coloured lamp");
  await box.fill("Paint it blue first.");
  await page.getByRole("button", { name: "Prepare A coloured lamp" }).click();
  await expect(page.getByText("Prepared: A coloured lamp.")).toBeVisible();
  await expect(box).toHaveValue("");
  expect(await asked(page, "designs_queue_add")).toEqual([
    {
      repository: "first-mods",
      slice: "lamp-s2",
      words: "Paint it blue first.",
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
  const box = page.getByLabel("Your own words for A coloured lamp");
  await box.fill("Paint it blue first.");
  await page.getByRole("button", { name: "Prepare A coloured lamp" }).click();
  await expect(
    page.getByText("Nothing was prepared: Boat engines put it there already"),
  ).toBeVisible();
  await expect(box).toHaveValue("Paint it blue first.");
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

test("the level that only shows offers nothing, and the one not built says why", async ({
  page,
}) => {
  await open(page, { how_far: { result: 0 } });
  await expect(page.getByText("Level 0, Shows.")).toBeVisible();
  await expect(page.getByText("A deeper well")).toBeVisible();
  for (const name of [/^Prepare/, /is not ready$/, /^Put .* first$/])
    await expect(page.getByRole("button", { name })).toHaveCount(0);
  const levels = region(page, "How far it goes");
  await expect(
    levels.getByRole("button", { name: "Use Shows" }),
  ).toHaveAttribute("aria-pressed", "true");
  const third = levels.getByRole("button", { name: "Use Prepares" });
  await expect(third).toBeDisabled();
  await expect(third).toHaveAccessibleDescription(/Not built yet/);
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
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
  await page
    .getByLabel("Your own words for A coloured lamp")
    .fill("Paint it blue first.");
  await comeBack(page);
  await expect(
    page.getByLabel("Your own words for A coloured lamp"),
  ).toHaveValue("Paint it blue first.");
  await page.getByRole("button", { name: "Prepare A coloured lamp" }).click();
  await expect.poll(() => halfWritten(page)).toEqual({});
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
