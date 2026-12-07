import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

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
