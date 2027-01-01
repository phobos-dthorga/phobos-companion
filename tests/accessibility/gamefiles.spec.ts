import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

const FILES = {
  name: "First Sample",
  game: {
    appId: 4242,
    name: "First Sample",
    buildId: "77",
    lastUpdatedAt: "2026-11-18T12:00:00+00:00",
    lastPlayedAt: "2026-11-18T10:00:00+00:00",
    sizeOnDisk: 1200000000,
  },
  places: {
    data: "C:\\Sample\\Data",
    saves: "C:\\Sample\\Data\\Saves",
    screenshots: ["C:\\Sample\\Data\\Screenshots"],
  },
  changed: {
    since: "2026-11-18T10:00:00+00:00",
    sinceLastPlayed: true,
    gameUpdated: true,
    workshop: [
      {
        id: "111",
        title: "Better Lamps",
        bytes: 10,
        updated: 1795000000,
        updatedAt: "2026-11-18T15:00:00+00:00",
      },
    ],
    workshopCount: 1,
    workshopInstalled: 40,
  },
  saves: {
    list: [
      {
        name: "Colony One",
        file: "Colony One.rws",
        bytes: 400000000,
        modified: 1795070000,
        auto: false,
        folder: false,
      },
      {
        name: "Autosave-1",
        file: "Autosave-1.rws",
        bytes: 390000000,
        modified: 1795060000,
        auto: true,
        folder: false,
      },
    ],
    count: 2,
    bytes: 790000000,
    autosaves: 1,
  },
  screenshots: {
    list: [
      {
        path: "C:\\Sample\\Data\\Screenshots\\shot.png",
        name: "shot.png",
        bytes: 4000000,
        taken: 1795050000,
        source: "C:\\Sample\\Data\\Screenshots",
      },
    ],
    count: 1,
    bytes: 4000000,
  },
  space: {
    data: [
      { name: "Saves", files: 2, bytes: 790000000, folder: true },
      { name: "TextureCache", files: 500, bytes: 3500000000, folder: true },
    ],
    dataBytes: 4290000000,
    install: 1200000000,
    workshop: 3500000000,
  },
};

/** What only some games have, as the host passes on phobos-modkit 1.394.0's `game-files extras` for a made-up game. */
const EXTRAS = {
  starts: {
    measures: "From the log's first line to the menu.",
    source: "The game's own log.",
    since: "2026-12-28T22:02:54+00:00",
    count: 4,
    timed: 3,
    median: 190,
    list: [
      {
        id: "20261231-220000",
        ready: "2026-12-31T22:03:25+00:00",
        seconds: 205,
        why: "",
        mods: null,
      },
      {
        id: "20261230-220000",
        ready: "2026-12-30T22:03:10+00:00",
        seconds: 190,
        why: "",
        mods: null,
      },
      {
        id: "20261229-220000",
        ready: "2026-12-29T22:00:00+00:00",
        seconds: null,
        why: "the log ends before it was ready",
        mods: null,
      },
      {
        id: "20261228-220000",
        ready: "2026-12-28T22:02:54+00:00",
        seconds: 174,
        why: "",
        mods: null,
      },
    ],
  },
  made: {
    list: [
      {
        id: "own",
        kind: "Own item",
        name: "Long Bridge",
        file: "one",
        path: "C:\\Sample\\wip\\one",
        folder: true,
        saved: "2026-12-31T06:53:20+00:00",
        bytes: 19,
        picture: "C:\\Sample\\wip\\one\\preview.png",
      },
      {
        id: "ship",
        kind: "Ship",
        name: "Blue Heron",
        file: "a1.xml",
        path: "C:\\Sample\\Data\\Ships\\a1.xml",
        folder: false,
        saved: "2026-12-31T06:53:20+00:00",
        bytes: 36,
        picture: null,
      },
    ],
    count: 2,
    bytes: 55,
    folders: ["C:\\Sample\\Data\\Ships", "C:\\Sample\\wip"],
  },
  chart: {
    type: "chart",
    kind: "line",
    title: "How long Sample Colony took to start",
    description:
      "The last 3 timed starts took from 2 min 54 s to 3 min 25 s; the newest took 3 min 25 s. A gap is a start that could not be timed (1).",
    unit: "s",
    value_label: "",
    stacked: false,
    categories: ["29 Dec 09:02", "30 Dec 09:00", "31 Dec 09:03", "1 Jan 09:03"],
    series: [
      {
        label: "Time to start",
        role: "observed",
        values: [174, null, 190, 205],
      },
    ],
    lines: [
      { label: "Half were quicker than this", value: 190, role: "comparison" },
    ],
  },
};
const NONE = { starts: null, made: null, chart: null };

async function open(
  page: Page,
  files: unknown = FILES,
  extras: unknown = NONE,
) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    game_files: { result: files },
    game_extras: { result: extras },
    show_game_file: { result: null },
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("w");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Game files, ${name}`, () => {
    test.use({ viewport });

    test("shows what changed, the saves, the screenshots and the space, and passes the audit", async ({
      page,
    }) => {
      await open(page);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "What First Sample writes, and what Steam records",
      );
      const changed = page.getByRole("region", { name: "What changed" });
      await expect(changed).toContainText("Steam updated the game after that");
      await expect(changed).toContainText(
        "One of your 40 Workshop items was updated since then",
      );
      await expect(changed).toContainText("Better Lamps");
      const saves = page.getByRole("region", { name: "Saves", exact: true });
      await expect(saves).toContainText("2 saves");
      await expect(saves).toContainText("one is an autosave.");
      await expect(
        saves.getByRole("button", { name: "Show in folder: Colony One" }),
      ).toBeVisible();
      await expect(
        page.getByRole("region", { name: "Where the space goes" }),
      ).toContainText("TextureCache");
      await audit(page);
    });

    test("shows how long a start takes and what was made, for a game that has them", async ({
      page,
    }) => {
      await open(page, FILES, EXTRAS);
      await page.getByRole("tab", { name: "Starting up" }).click();
      const starts = page.getByRole("region", {
        name: "How long it takes to start",
      });
      await expect(starts).toContainText("took 3 min 25 s.");
      await expect(starts).toContainText("The record here begins on");
      await expect(starts).toContainText("the log ends before it was ready");
      await expect(starts.locator("figure")).toBeVisible();
      await page.screenshot({ path: "artifacts/gamefiles/starts.png" });
      await audit(page);
      await page.getByRole("tab", { name: "What you made" }).click();
      const made = page.getByRole("region", {
        name: "What you made in the game",
      });
      await expect(made).toContainText("Blue Heron");
      await expect(
        made.getByRole("button", {
          name: "Show in folder: Long Bridge, Own item",
        }),
      ).toBeVisible();
      await audit(page);
    });
  });
}

test("a game with neither has no tab and no word of them", async ({ page }) => {
  await open(page);
  await expect(
    page.getByRole("region", { name: "Where the space goes" }),
  ).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByText("Starting up")).toHaveCount(0);
});

test("a game Steam does not have says how to name it", async ({ page }) => {
  await open(page, {
    ...FILES,
    game: null,
    places: { data: null, saves: null, screenshots: [] },
    saves: { list: [], count: 0, bytes: 0, autosaves: 0 },
    screenshots: { list: [], count: 0, bytes: 0 },
    space: { data: [], dataBytes: 0, install: null, workshop: 0 },
  });
  await expect(
    page.getByRole("region", { name: "What changed" }),
  ).toContainText("steam_app_id");
  await expect(
    page.getByRole("region", { name: "Saves", exact: true }),
  ).toContainText("No saves folder was found");
  await audit(page);
});
