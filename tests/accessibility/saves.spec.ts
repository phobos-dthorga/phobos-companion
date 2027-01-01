import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, sampleHome } from "./host";

const CONTROL_MIN_PX = 44;

/** An invented save, for the audit only. The program itself never shows sample data. */
const reading = (report: unknown, data: unknown = {}) => ({
  result: {
    available: true,
    report,
    data,
    command_line: "python -m phobos_modkit sample-save thing -- Human200",
  },
});

const parts = reading(
  { format: 1, title: "Element paths", lines: [], blocks: [], sections: [] },
  {
    under: "",
    paths: [
      { path: "savegame", count: 1 },
      { path: "savegame/game", count: 1 },
      { path: "savegame/meta", count: 1 },
    ],
  },
);

const found = reading({
  format: 1,
  title: "In this save: Annie",
  lines: ["Searched names, IDs and kinds."],
  blocks: [],
  sections: [
    {
      heading: "People and animals",
      level: 2,
      blocks: [
        {
          type: "table",
          headers: ["Name", "ID", "Race", "Faction", "Place"],
          rows: [["Annie", "Human200", "Human", "Sample Colony", "map"]],
          values: [[null, null, null, null, null]],
          total: 1,
          refs: [
            [
              { kind: "thing", id: "Human200", column: 0 },
              { kind: "thing", id: "Human200", column: 1 },
            ],
          ],
        },
      ],
    },
  ],
});

const thing = reading({
  format: 1,
  title: "Human200: what the save holds for it",
  facts: [
    { label: "Kind", value: "human" },
    { label: "Defined by", value: "Core" },
  ],
  lines: ["Human200: Human (Pawn), on map 0 at 10, 12."],
  blocks: [],
  sections: [
    {
      heading: "Values",
      level: 2,
      blocks: [
        {
          type: "table",
          headers: ["Path", "Value"],
          rows: [["health/hediffSet", "3 conditions"]],
          values: [[null, null]],
          total: 1,
        },
      ],
    },
  ],
});

const eachMod = reading({
  format: 1,
  title: "What each mod has in this save",
  facts: [{ label: "Mods with something here", value: "2" }],
  lines: ["Each mod with what it has in this save."],
  blocks: [],
  sections: [
    {
      heading: "Each mod in this save",
      level: 2,
      blocks: [
        {
          type: "table",
          headers: ["Mod", "Things", "What removing it would lose"],
          rows: [
            [
              "Sample Boats",
              "12",
              "Removing it loses 12 things; the game drops them with errors as the save loads.",
            ],
          ],
          values: [[null, 12, null]],
          total: 1,
          refs: [[{ kind: "mod", id: "Sample Boats", column: 0 }]],
        },
      ],
    },
  ],
});

const sizes = reading(
  {
    format: 1,
    title: "What fills this save",
    facts: [{ label: "Size of the save", value: "4.0 MB" }],
    lines: [],
    blocks: [],
    sections: [
      {
        heading: "What fills this save",
        level: 2,
        blocks: [
          {
            type: "table",
            headers: ["Part", "Size", "Share of the save"],
            rows: [["Storage filters", "1.8 MB", "45.0%"]],
            values: [[null, 1.8, 45]],
            total: 1,
            refs: [[{ kind: "place", id: "savegame/game/maps", column: 0 }]],
          },
        ],
      },
    ],
  },
  { total: 4000000, under: "" },
);

const changed = reading({
  format: 1,
  title: "Colony One against Autosave-1",
  facts: [
    { label: "Before", value: "Autosave-1" },
    { label: "After", value: "Colony One" },
  ],
  lines: [],
  blocks: [
    {
      type: "findings",
      items: [
        {
          text: "Of the player's pawns, 1 arrived and 0 left.",
          role: "observed",
          value: null,
          unit: "",
          refs: [],
        },
      ],
    },
  ],
  sections: [],
});

/** Two invented saves a day apart, for the Timeline and the comparison. */
const twoSaves = {
  result: {
    saves: {
      list: [
        {
          name: "Colony One",
          file: "Colony One.rws",
          bytes: 4,
          modified: 1795070000,
          auto: false,
          folder: false,
        },
        {
          name: "Autosave-1",
          file: "Autosave-1.rws",
          bytes: 4,
          modified: 1794980000,
          auto: true,
          folder: false,
        },
      ],
      count: 2,
      bytes: 8,
      autosaves: 1,
    },
  },
};

async function open(page: Page, available = true) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    "save_explorer_read:parts": available
      ? parts
      : {
          result: {
            available: false,
            report: null,
            data: null,
            command_line: "",
          },
        },
    "save_explorer_read:search": found,
    "save_explorer_read:thing": thing,
    "save_explorer_read:mods": eachMod,
    "save_explorer_read:sizes": sizes,
    "save_explorer_read:diff": changed,
    game_files: twoSaves,
    timeline: {
      result: {
        repositories: ["first-mods"],
        facts: [
          {
            kind: "built",
            time: "2026-11-18T09:00:00+00:00",
            source: "log",
            repository: "first-mods",
            ok: true,
          },
        ],
        log_exists: true,
      },
    },
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Shift+V");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "What First Sample's saves hold",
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

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Save explorer, ${name}`, () => {
    test.use({ viewport });

    test("opens a part at a time, finds a person, and opens them in full", async ({
      page,
    }) => {
      await open(page);
      const parts = page.getByRole("region", { name: "What it holds" });
      await expect(parts).toContainText("savegame");
      await audit(page);
      await page.getByLabel(/Find anything/).fill("Annie");
      await page.getByRole("button", { name: "Find", exact: true }).click();
      const results = page.getByRole("region", { name: /What matches/ });
      await expect(results).toContainText("Human200");
      await asks(
        page,
        "the search for “Annie” in the newest save",
        "Which of these is the one I'm after?",
      );
      await results.getByRole("button", { name: "Annie", exact: true }).click();
      const one = page.getByRole("region", { name: "Human200, in full" });
      await expect(one).toContainText("Defined by");
      await expect(one).toContainText("health/hediffSet");
      await asks(
        page,
        "Human200 in the newest save",
        "Does anything about this look wrong?",
      );
      await audit(page);
      expect(await smallControls(page)).toBe(0);
    });

    test("each mod in the save, with what removing it would lose (0.124.0)", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("button", { name: "Each mod in this save" }).click();
      const section = page.getByRole("region", {
        name: "Each mod in this save",
      });
      await expect(section).toContainText("Removing it loses 12 things");
      await asks(
        page,
        "what each mod keeps in the newest save",
        "Is anything here keeping more than it should?",
      );
      await audit(page);
      await section
        .getByRole("button", { name: "Sample Boats", exact: true })
        .click();
      await expect(
        page.getByRole("heading", {
          name: "What Sample Boats has in this save",
        }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Back to every mod" }).click();
      await expect(section).toBeVisible();
    });

    test("what fills the save, biggest parts first (0.167.0)", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("button", { name: "What fills this save" }).click();
      const section = page.getByRole("region", {
        name: "What fills this save",
      });
      await expect(section).toContainText("Storage filters");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
    });

    test("save against save, from the Timeline's saves (0.125.0)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("8");
      const button = page.getByRole("button", {
        name: "What changed since Autosave-1",
      });
      await expect(button).toBeVisible();
      await audit(page);
      await button.click();
      const section = page.getByRole("region", { name: /^What changed:/ });
      await expect(section).toContainText("1 arrived and 0 left");
      await expect(
        section.getByRole("button", {
          name: /^Ask a session about what changed between/,
        }),
      ).toBeVisible();
      await audit(page);
      expect(await smallControls(page)).toBe(0);
    });

    test("says so when the game's tools cannot read its saves", async ({
      page,
    }) => {
      await open(page, false);
      await expect(page.locator("main")).toContainText(
        "The tools cannot read First Sample's saves yet",
      );
      await audit(page);
    });
  });
}
