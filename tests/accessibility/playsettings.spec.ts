import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";
import { askedWith, live } from "./liveHost";

/** Settings in play, a tab of Mod list (0.220.0). Everything here is invented; no real settings file is read or written. */
const boats = {
  name: "Sample Boats",
  packageId: "sample.boats",
  folder: "3000000001",
  source: "Workshop",
  workshopId: "3000000001",
};
const apples = {
  name: "Sample Apples",
  packageId: "sample.apples",
  folder: "Apples",
  source: "Local",
  workshopId: null,
};
const file = (key: string, more: object) => ({
  key,
  file: key,
  folder: "x",
  label: key,
  state: "active",
  position: 1,
  saved: "2026-12-20",
  class: "",
  mod: null,
  likelyOwner: null,
  problem: null,
  count: 2,
  within: null,
  known: false,
  ...more,
});
const boatsFile = file("Mod_3000000001_Boats.xml", {
  label: boats.name,
  mod: boats,
});
const applesFile = file("Mod_Apples_Apples.xml", {
  label: apples.name,
  mod: apples,
  known: true,
});
const answer = (data: object) => ({
  result: { available: true, ok: true, refusal: null, report: {}, data },
});
const values = [
  {
    key: "sailSpeed",
    label: "How fast sails go",
    value: "12",
    hidden: false,
    default: "10",
  },
  {
    key: "apiKey",
    label: null,
    value: "(hidden)",
    hidden: true,
    default: null,
  },
];
const mods = [
  {
    key: "sailSpeed",
    label: boats.name,
    mod: boats,
    count: 2,
    values: [
      {
        key: "sailSpeed",
        label: "How fast sails go",
        before: "12",
        after: null,
        hidden: false,
      },
      { key: "apiKey", label: null, before: "x", after: "y", hidden: true },
    ],
  },
];
const preview = {
  file: boatsFile.file,
  from: "20261203-120000",
  current: "a".repeat(64),
  same: false,
  whyNot: null,
  applied: false,
  kept: null,
  mods,
};

async function open(page: Page, replies: Record<string, object> = {}) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    play_settings: answer({
      files: [
        boatsFile,
        applesFile,
        file("Mod_2999999999_Boats.xml", {
          label: "2999999999",
          state: "not installed",
          likelyOwner: boats,
        }),
      ],
      others: [
        { name: "KeyPrefs.xml", what: "the game's own" },
        { name: "Odd.xml", what: "a mod's own file, in a shape of its own" },
      ],
      notes: [],
    }),
    play_settings_one: answer({
      files: [{ ...boatsFile, values, atDefault: [] }],
    }),
    play_settings_show: { result: "hunter2" },
    play_settings_changes: answer({
      changes: [
        {
          at: "20261203-120000",
          file: boatsFile.file,
          gone: false,
          from: "20261203-120000",
          written: "2026-12-03T09:00:00",
          mods,
        },
      ],
      limits: "",
    }),
    play_settings_between: answer({ mods: [], unknown: [], limits: "" }),
    play_settings_put_back: answer(preview),
    ...replies,
  });
  await live(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Mod list", exact: true }).click();
  await page.getByRole("tab", { name: "Settings in play" }).click();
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
  test.describe(`Settings in play, ${name}`, () => {
    test.use({ viewport });

    test("a mod's values show with their labels, and one like a password only when asked for", async ({
      page,
    }) => {
      await open(page);
      const list = page.getByRole("list", { name: "Values" });
      await expect(list.getByRole("listitem")).toHaveCount(2);
      await page.getByRole("button", { name: "Yours", exact: true }).click();
      await expect(list).not.toContainText("Sample Boats");
      await page.getByRole("button", { name: "Every mod" }).click();
      await page.getByRole("button", { name: /^Sample Boats/ }).click();
      await expect(list).toContainText("How fast sails go");
      await expect(list).toContainText("starts at 10");
      await expect(list).toContainText("Hidden: it looks like a key");
      await expect(list).not.toContainText("hunter2");
      await page.getByRole("button", { name: "Show it: apiKey" }).click();
      await expect(list).toContainText("hunter2");
      await expect(list.locator("[data-secret]")).toHaveText("hunter2");
      // Nothing on the tab is ever part of what an AI is sent.
      await expect(page.locator("[data-ask]")).toHaveCount(0);
      await audit(page);
      await page.getByRole("button", { name: "Hide it: apiKey" }).click();
      await expect(list).not.toContainText("hunter2");
    });

    test("a file goes back only after its question, and only over the file the question was about", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("button", { name: "What changed" }).click();
      const changes = page.getByRole("list", { name: "What changed" });
      await expect(changes).toContainText("as it started");
      await changes
        .getByRole("button", { name: /^Put it back as it was before .*: Mod_/ })
        .click();
      const question = page.getByRole("group", {
        name: "Put a settings file back",
      });
      await expect(question).toContainText("Sample Boats");
      await expect(question).toContainText(boatsFile.file);
      await audit(page);
      expect(await askedWith(page, "play_settings_put_back")).toEqual([
        {
          game: "first",
          file: boatsFile.file,
          from: "20261203-120000",
          expect: null,
        },
      ]);
      await question.getByRole("button", { name: "Yes, put it back" }).click();
      await expect
        .poll(
          async () =>
            (await askedWith(page, "play_settings_put_back")).at(-1)?.expect,
        )
        .toBe(preview.current);
    });

    test("no way to say yes while the game runs", async ({ page }) => {
      await open(page, {
        play_settings_put_back: answer({
          ...preview,
          whyNot: "RimWorld is running",
        }),
      });
      await page.getByRole("button", { name: "What changed" }).click();
      await page
        .getByRole("button", { name: /^Put it back as it was before .*: Mod_/ })
        .click();
      await expect(
        page.getByText("Not now: RimWorld is running."),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Yes, put it back" }),
      ).toHaveCount(0);
    });

    test("a file left behind names its likely owner, whose settings open", async ({
      page,
    }) => {
      await open(page);
      await page.getByRole("button", { name: /^Left behind/ }).click();
      const list = page.getByRole("list", { name: "Left behind" });
      await expect(list).toContainText("Likely Sample Boats now.");
      await expect(
        page.getByText(/shape of their own.*Odd\.xml/),
      ).toBeVisible();
      await audit(page);
      await list.getByRole("button", { name: "Open its settings" }).click();
      await expect(
        page.getByRole("button", { name: /^Sample Boats/ }),
      ).toHaveAttribute("aria-expanded", "true");
    });
  });
}

test("a game whose tools read no settings says so", async ({ page }) => {
  await open(page, {
    play_settings: {
      result: {
        available: false,
        ok: false,
        refusal: null,
        report: null,
        data: null,
      },
    },
  });
  await expect(page.getByText(/its tools do not read/)).toBeVisible();
});
