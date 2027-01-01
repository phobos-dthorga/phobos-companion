import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, toPage } from "./host";

const CONTROL_MIN_PX = 44;

/** Invented indexes and matches, for the audit only. The program itself never shows sample data. */
const sources = [
  {
    id: "data",
    title: "Defs, as patched",
    available: true,
    built: true,
    builtAt: "2026-12-07T00:00:50+00:00",
    entries: 1200,
    state: "reused",
  },
  {
    id: "save",
    title: "The save",
    available: false,
    reason: "The tools cannot read First Sample's saves yet.",
  },
];

const overview = {
  words: "steel",
  mode: "words",
  terms: ["steel"],
  dropped: [],
  short: false,
  total: 3,
  ms: 30,
  sources: [
    {
      id: "data",
      title: "Defs, as patched",
      context: "play",
      asked: true,
      available: true,
      built: true,
      builtAt: "2026-12-07T00:00:50+00:00",
      entries: 1200,
      count: 3,
      groups: [
        { name: "First Mods", count: 2 },
        { name: "", count: 1 },
      ],
      moreGroups: 0,
    },
    {
      id: "save",
      title: "The save",
      context: "play",
      asked: true,
      available: false,
      reason: "The tools cannot read First Sample's saves yet.",
      count: 0,
      groups: [],
    },
  ],
};

const matches = {
  source: "data",
  title: "Defs, as patched",
  group: "First Mods",
  count: 2,
  page: 1,
  pages: 1,
  per: 25,
  ms: 20,
  items: [
    {
      source: "data",
      name: "SampleSteelBeam",
      label: "steel beam",
      text: "A <b>beam</b> of steel.",
      group: "First Mods",
      mods: ["First Mods"],
      package: "first.mods",
      kind: "ThingDef",
      defType: "ThingDef",
      target: { kind: "def", name: "SampleSteelBeam", patched: true },
      whole: true,
      marks: { name: [[6, 11]], label: [[0, 5]], text: [[17, 22]] },
    },
    {
      source: "data",
      name: "SampleSteelWall",
      label: "steel wall",
      text: "",
      group: "First Mods",
      mods: ["First Mods"],
      package: "first.mods",
      kind: "ThingDef",
      defType: "ThingDef",
      target: { kind: "def", name: "SampleSteelWall" },
      whole: true,
      marks: { name: [[6, 11]], label: [[0, 5]], text: [] },
    },
  ],
};

const reading = (data: unknown) => ({
  result: { available: true, data, command_line: "" },
});

async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    search_build: reading({ game: "first", sources }),
    search_sources: reading({ game: "first", sources }),
    search_overview: reading(overview),
    search_group: reading(matches),
    search_all: reading(matches),
    search_snapshot: { result: { held: false, answer: null } },
  });
  await page.goto("/");
  await page.locator("main h1").click();
  await page.keyboard.press("Shift+S");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Everything about some words in First Sample",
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
        [...root.querySelectorAll("button, summary, input, select")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height < min).length,
      CONTROL_MIN_PX,
    );
}

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Search page, ${name}`, () => {
    test.use({ viewport });

    test("counts by source and by mod first, says what a game lacks, then opens a mod's matches with the words marked", async ({
      page,
    }) => {
      await open(page);
      const main = page.locator("main");
      await page
        .getByRole("searchbox", { name: "Words to look for" })
        .fill("steel");
      await expect(
        page.getByRole("heading", { name: "Defs, as patched: 3" }),
      ).toBeVisible();
      await expect(main).toContainText(
        "The save: The tools cannot read First Sample's saves yet.",
      );
      await expect(main).toContainText("Defs, as patched: 1,200 things, built");
      await expect(
        page.getByRole("button", { name: "Play", exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await noSidewaysScroll(page);

      await page
        .getByRole("button", { name: "First Mods", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: "Defs, as patched: First Mods" }),
      ).toBeVisible();
      await expect(main.locator("mark").first()).toHaveText("Steel");
      // Text from the tools is shown as words, never as markup.
      await expect(main).toContainText("A <b>beam</b> of steel.");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await noSidewaysScroll(page);

      await page.locator("main h1").click();
      await page.keyboard.press("l");
      await expect(
        page.getByRole("button", { name: "Any letters", exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
    });
  });
}

test("Go to anything's top row opens Search with the same words", async ({
  page,
}) => {
  await open(page);
  await page.locator("main h1").click();
  await page.keyboard.press("/");
  await page
    .getByLabel("Search for anything, or paste an address")
    .fill("steel");
  await page.getByRole("button", { name: /Everything about “steel”/ }).click();
  await expect(
    page.getByRole("searchbox", { name: "Words to look for" }),
  ).toHaveValue("steel");
});

/** Invented records, a card and a conversation, as phobos-modkit's record-search and private-search print them (1.394.0). */
const ownState = (off: string[]) =>
  ["records", "answers", "notes", "chats"].map((id) =>
    off.includes(id)
      ? {
          id,
          title: OWN_TITLES[id],
          available: false,
          off: true,
          reason: "switched off",
        }
      : {
          id,
          title: OWN_TITLES[id],
          available: true,
          built: true,
          builtAt: "2026-12-31T00:00:50+00:00",
          entries: 40,
          state: "reused",
        },
  );
const OWN_TITLES: Record<string, string> = {
  records: "Design records, docs, changelogs and handoffs",
  answers: "Decision cards and your answers",
  notes: "Agents' notes for later sessions",
  chats: "Your past conversations with agents",
};
const ownCounts: Record<string, { name: string; count: number }[]> = {
  records: [{ name: "iron-works", count: 2 }],
  answers: [{ name: "iron-works", count: 1 }],
  notes: [],
  chats: [{ name: "iron-works", count: 1 }],
};
const ownOverview = (off: string[]) => ({
  words: "steel",
  mode: "words",
  terms: ["steel"],
  dropped: [],
  short: false,
  total: 4,
  ms: 30,
  sources: ownState(off).map((each) => ({
    ...each,
    context: "records",
    asked: true,
    count: each.available
      ? ownCounts[each.id].reduce((n, g) => n + g.count, 0)
      : 0,
    groups: each.available ? ownCounts[each.id] : [],
    moreGroups: 0,
  })),
});
const SAID = "How thick is the steel slab?";
const chatTarget = {
  kind: "chat",
  program: "claude-code",
  session: "0".repeat(32),
  title: "Lifting a slab",
  began: "2026-12-31T10:00:00Z",
  at: "2026-12-31T10:00:00Z",
  who: "person",
};
const docTarget = {
  kind: "doc",
  repository: "iron-works",
  game: "first",
  path: "docs/works.md",
  line: 5,
  title: "Steel works",
  above: [],
};
const ownMatch = (source: string, more: object) => ({
  source,
  name: "",
  label: "",
  text: "",
  group: "iron-works",
  mods: ["iron-works"],
  package: "",
  defType: "",
  unit: "a".repeat(32),
  spot: 3,
  whole: true,
  marks: { name: [], label: [], text: [] },
  ...more,
});
const ownMatches = (source: string, items: object[]) => ({
  source,
  title: OWN_TITLES[source] ?? "",
  group: "iron-works",
  count: items.length,
  page: 1,
  pages: 1,
  per: 25,
  ms: 20,
  items,
});
const chatMatches = ownMatches("chats", [
  ownMatch("chats", {
    kind: "You",
    text: SAID,
    target: chatTarget,
    marks: { name: [], label: [], text: [[17, 22]] },
  }),
]);
const opened = (target: object, items: object[]) => ({
  found: true,
  source: "chats",
  title: "Lifting a slab",
  group: "iron-works",
  kind: "You",
  target,
  items,
  before: 2,
  after: 1,
});
const chatOpened = opened(chatTarget, [
  {
    spot: 3,
    name: "",
    text: SAID,
    label: "",
    kind: "You",
    here: true,
    cut: false,
    target: chatTarget,
  },
  {
    spot: 4,
    name: "",
    text: "Two fingers, as the record says.",
    label: "",
    kind: "The agent",
    here: false,
    cut: false,
    target: { ...chatTarget, who: "agent" },
  },
]);

async function openOwn(page: Page, off: string[], game = true) {
  await mockHost(page, {
    home_status: {
      result: game ? sampleHome() : { ...sampleHome(), games: [] },
    },
    kit_status: healthyKit,
    search_build: reading({ game: "first", sources }),
    search_sources: reading({ game: "first", sources }),
    search_overview: reading(overview),
    search_group: reading(matches),
    search_all: reading(matches),
    search_snapshot: { result: { held: false, answer: null } },
    search_own_build: reading({ sources: ownState(off) }),
    search_own_overview: reading(ownOverview(off)),
    search_own_group: reading(chatMatches),
    search_own_all: reading(
      ownMatches("", [
        ownMatch("records", {
          name: "Steel works",
          text: "The slab is two fingers of steel.",
          kind: "Design record or doc",
          target: docTarget,
          marks: { name: [[0, 5]], label: [], text: [[27, 32]] },
        }),
        ...chatMatches.items,
      ]),
    ),
    search_own_open: reading(chatOpened),
  });
  await page.goto("/");
  await page.locator("main h1").click();
  await page.keyboard.press("Shift+S");
}

/** Searches the person's own records alone. */
async function lookInRecords(page: Page) {
  await page
    .getByRole("group", { name: "Where to look" })
    .getByRole("button", { name: "Records", exact: true })
    .click();
  await page
    .getByRole("searchbox", { name: "Words to look for" })
    .fill("steel");
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`The person's own records on Search, ${name}`, () => {
    test.use({ viewport });

    test("are counted by source and repository, and a conversation opens beside what was said around it, covered for pictures", async ({
      page,
    }) => {
      await openOwn(page, ["notes"]);
      await lookInRecords(page);
      const main = page.locator("main");
      await expect(
        page.getByRole("heading", { name: "Your own records: 4" }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          name: "Design records, docs, changelogs and handoffs: 2",
        }),
      ).toBeVisible();
      // The game's own sources are not in this context.
      await expect(
        page.getByRole("heading", { name: "Defs, as patched: 3" }),
      ).toHaveCount(0);
      await expect(main).toContainText(
        "Switched off, so not searched: Agents' notes for later sessions.",
      );
      await page.screenshot({ path: `artifacts/search/own-${name}.png` });
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await noSidewaysScroll(page);

      await page
        .getByRole("region", { name: "Your past conversations with agents: 1" })
        .getByRole("button", { name: "iron-works", exact: true })
        .click();
      await expect(
        main.locator("[data-secret]", { hasText: SAID }),
      ).toBeVisible();
      await expect(main.locator("mark").first()).toHaveText("steel");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await noSidewaysScroll(page);

      await page.getByRole("button", { name: "You", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Lifting a slab" }),
      ).toBeFocused();
      await expect(main).toContainText("The match");
      await expect(main).toContainText("Two fingers, as the record says.");
      await expect(
        page.getByRole("button", {
          name: "Show more before it: 2 are left",
        }),
      ).toBeVisible();
      // Every word of it is covered: nothing said stands outside `data-secret`.
      const bare = await main.evaluate((root) => {
        const whole = root.cloneNode(true) as HTMLElement;
        for (const one of whole.querySelectorAll("[data-secret]")) one.remove();
        return whole.textContent ?? "";
      });
      expect(bare).not.toContain(SAID);
      expect(bare).not.toContain("Two fingers");
      expect(bare).not.toContain("Lifting a slab");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await noSidewaysScroll(page);

      await page.getByRole("button", { name: "Back to the matches" }).click();
      await expect(
        page.getByRole("heading", {
          name: "Your past conversations with agents: iron-works",
        }),
      ).toBeVisible();
    });
  });
}

test("what the person chose on a card says so, in the list and opened, and is covered for pictures", async ({
  page,
}) => {
  const CHOSE = "Shall the slab be steel? \u2192 Yes";
  const target = { ...chatTarget, picked: true };
  const kind = "Your pick on a card";
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    search_build: reading({ game: "first", sources }),
    search_sources: reading({ game: "first", sources }),
    search_overview: reading(overview),
    search_snapshot: { result: { held: false, answer: null } },
    search_own_build: reading({ sources: ownState(["notes"]) }),
    search_own_overview: reading(ownOverview(["notes"])),
    search_own_all: reading(
      ownMatches("", [ownMatch("chats", { kind, text: CHOSE, target })]),
    ),
    search_own_open: reading(
      opened(target, [
        {
          spot: 3,
          name: "",
          text: CHOSE,
          label: "",
          kind,
          here: true,
          cut: false,
          target,
        },
      ]),
    ),
  });
  await page.goto("/");
  await page.locator("main h1").click();
  await page.keyboard.press("Shift+S");
  await lookInRecords(page);
  const main = page.locator("main");
  await page
    .getByRole("button", { name: "Every match in your own records" })
    .click();
  await expect(main.locator("[data-secret]", { hasText: CHOSE })).toBeVisible();
  await main.getByRole("button", { name: /^You, on a card/ }).click();
  await expect(
    main.getByRole("heading", { name: /^You, on a card, / }),
  ).toBeVisible();
  await expect(main.locator("article[data-secret]")).toContainText(CHOSE);
  await audit(page);
});

test("every match in the person's own records is one list, and its key brings it", async ({
  page,
}) => {
  await openOwn(page, []);
  await lookInRecords(page);
  const main = page.locator("main");
  await expect(
    page.getByRole("button", { name: "Every match in your own records" }),
  ).toBeVisible();
  await page.locator("main h1").click();
  await page.keyboard.press("a");
  await expect(
    main.getByRole("button", { name: "Steel works", exact: true }),
  ).toBeVisible();
  await expect(main).toContainText("docs/works.md, line 5");
  // A record is no secret; a conversation beside it is.
  await expect(
    main.locator("[data-secret]", { hasText: "two fingers of steel" }),
  ).toHaveCount(0);
  await expect(main.locator("[data-secret]", { hasText: SAID })).toBeVisible();
  // The key goes back to the counts.
  await page.locator("main h1").click();
  await page.keyboard.press("a");
  await expect(
    page.getByRole("heading", {
      name: "Design records, docs, changelogs and handoffs: 2",
    }),
  ).toBeVisible();
});

test("the person's own records can be searched with no game on the list", async ({
  page,
}) => {
  await openOwn(page, ["notes", "chats"], false);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Everything about some words in your own records",
  );
  await page
    .getByRole("searchbox", { name: "Words to look for" })
    .fill("steel");
  await lookInRecords(page);
  await expect(
    page.getByRole("heading", {
      name: "Design records, docs, changelogs and handoffs: 2",
    }),
  ).toBeVisible();
  await audit(page);
});

test("Settings switches each private source, and sessions apart from both", async ({
  page,
}) => {
  const switches = { notes: false, chats: false, sessions: false };
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    search_own_sources: reading({
      sources: ownState(["notes", "chats"]),
      switches,
    }),
    search_own_switch: reading({
      switches: { ...switches, notes: true },
      deleted: false,
    }),
  });
  await page.goto("/");
  await page.locator("main h1").click();
  await toPage(page, "Settings");
  await page.getByRole("tab", { name: "Games" }).click();
  const panel = page.getByRole("region", {
    name: "What Search may read of yours",
  });
  for (const name of [
    "Agents' notes",
    "Your past conversations",
    "Let agent sessions search them too",
  ])
    await expect(
      panel
        .getByRole("group", { name })
        .getByRole("button", { name: "Off", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  await expect(panel).toContainText(
    "What a session finds goes to that session's AI service",
  );
  await expect(panel).toContainText(
    "Both are off, so there is nothing for a session to search.",
  );
  const notes = panel.getByRole("group", { name: "Agents' notes" });
  await notes.getByRole("button", { name: "On", exact: true }).click();
  await expect(panel).toContainText(
    "On. Search reads agents' notes the next time it opens.",
  );
  await expect(
    notes.getByRole("button", { name: "On", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  // Turning a source on never turns it on for sessions.
  await expect(
    panel
      .getByRole("group", { name: "Let agent sessions search them too" })
      .getByRole("button", { name: "Off", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await audit(page);
  expect(await smallControls(page)).toBe(0);
});
