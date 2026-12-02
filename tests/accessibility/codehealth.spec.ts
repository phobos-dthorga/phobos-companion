import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, openTab, sampleHome } from "./host";

const CONTROL_MIN_PX = 44;

/** An invented repository's guards, for the audit only. The program itself never shows sample data. */
const sampleGuards = {
  available: true,
  data: {
    repository: "first-mods",
    files: 40,
    guards: [
      {
        id: "one-cache",
        rule: "A cache emptied every tick goes through the shared cache.",
        use: "Sample.TickCache",
        pattern: "Dictionary",
        files: ["src/**/*.cs"],
        strings: false,
        except: [{ path: "src/Shared/TickCache.cs", why: "the shared place" }],
        new: 1,
        excused: 1,
      },
      {
        id: "refusal-shape",
        rule: "A refusal returns its key through Refusals.",
        use: "Sample.Refusals.Key",
        pattern: "return",
        files: ["src/**/*.cs"],
        strings: true,
        except: [{ path: "src/Old/Gone.cs", why: "an old file" }],
        new: 0,
        excused: 0,
      },
    ],
    new: [
      {
        guard: "one-cache",
        path: "src/Boats/Sails.cs",
        line: 42,
        text: "static Dictionary<int, int> sailCache = new();",
        rule: "A cache emptied every tick goes through the shared cache.",
        use: "Sample.TickCache",
      },
    ],
    excused: [
      {
        guard: "one-cache",
        path: "src/Shared/TickCache.cs",
        line: 9,
        text: "static Dictionary<int, object> cache = new();",
        why: "the shared place",
      },
    ],
    stale: [
      { guard: "refusal-shape", path: "src/Old/Gone.cs", why: "an old file" },
    ],
    unread: [],
    waiting: 1,
  },
};

function member(path: string, start: number, inside: string) {
  return { path, start, end: start + 7, in: inside };
}

/** An invented repository's repeats, for the audit only. */
const sampleRepeats = {
  repository: "first-mods",
  files: 40,
  lines: 5000,
  minLines: 6,
  readNow: 0,
  families: 2,
  saving: 60,
  drifted: 1,
  faint: 0,
  shown: [
    {
      shape: "aaaaaaaaaaaa",
      kind: "copy",
      lines: 10,
      places: 2,
      saving: 50,
      same: 1,
      members: [
        member("src/Boats/Hull.cs", 10, "Hull.Mend"),
        member("src/Sails/Mast.cs", 20, "Mast.Mend"),
      ],
      differences: [],
    },
    {
      shape: "bbbbbbbbbbbb",
      kind: "drift",
      lines: 6,
      places: 2,
      saving: 10,
      same: 0.83,
      members: [
        member("src/Boats/Dock.cs", 30, "Dock.CanMoor"),
        member("src/Sails/Pier.cs", 40, "Pier.CanMoor"),
      ],
      differences: [
        [
          [{ line: 33, text: "if (boat.Moving) return false;" }],
          [{ line: 43, text: "if (boat.Moving || boat.Flying) return false;" }],
        ],
      ],
    },
  ],
  accepted: 1,
  acceptedFamilies: [
    {
      shape: "cccccccccccc",
      kind: "shape",
      lines: 6,
      places: 3,
      saving: 12,
      same: 0.5,
      members: [member("src/Defs/BoatDefOf.cs", 1, "BoatDefOf")],
      differences: [],
      why: "every DefOf class has this shape",
    },
  ],
  stale: [],
  waiting: 1,
};

async function open(page: Page, guards: unknown = sampleGuards) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    code_guards: { result: guards },
    code_repeats: { result: sampleRepeats },
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Code health", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Code health in First Sample",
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
  test.describe(`Code health page, ${name}`, () => {
    test.use({ viewport });

    test("shows new copies first, then each guard, the excused matches and stale exceptions", async ({
      page,
    }) => {
      await open(page);
      const main = page.locator("main");
      await expect(
        page.getByRole("tab", { name: /^Code guards.*1 new copy/ }),
      ).toBeVisible();
      await expect(main).toContainText("src/Boats/Sails.cs:42");
      await expect(main).toContainText("Use instead: Sample.TickCache");
      await expect(main).toContainText(
        "Exceptions that excuse nothing now (1)",
      );
      await page
        .getByRole("button", { name: "Show the excused matches" })
        .click();
      await expect(main).toContainText("Why: the shared place");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await noSidewaysScroll(page);
      await asks(
        page,
        "the new copy of “A cache emptied every tick goes through the shared cache.”",
        "Is this a real copy, and should it be fixed?",
      );
    });

    test("lists drifted families first, opens one side by side, and narrows the list", async ({
      page,
    }) => {
      await open(page);
      await openTab(page, "Repeats");
      const families = page.getByRole("list", {
        name: "Families of repeated code",
      });
      await expect(families.locator("[data-family]").first()).toContainText(
        "Drifted",
      );
      await families.locator("[data-family]").first().click();
      const sideBySide = page.getByRole("region", {
        name: "Where Dock.CanMoor, Pier.CanMoor differ",
      });
      await expect(sideBySide).toContainText(
        "if (boat.Moving || boat.Flying) return false;",
      );
      await expect(page.locator("main")).toContainText(
        "src/Boats/Dock.cs:30–37",
      );
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await noSidewaysScroll(page);
      await asks(
        page,
        "the repeated code in Dock.CanMoor, Pier.CanMoor",
        "Should these become one?",
      );

      await page.locator("main h1").click();
      await page.keyboard.press("Shift+D");
      await expect(
        page.getByRole("button", { name: /^Drifted only/ }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(families.locator("[data-family]")).toHaveCount(1);
      await page.keyboard.press("Shift+D");
      await page.getByLabel("Folder").selectOption("src/Sails");
      await expect(families.locator("[data-family]")).toHaveCount(2);
      await page.getByRole("searchbox").fill("Hull");
      await expect(families.locator("[data-family]")).toHaveCount(1);
      await page
        .getByRole("button", { name: "Show the families left on purpose" })
        .click();
      await expect(page.locator("main")).toContainText(
        "Why: every DefOf class has this shape",
      );
    });
  });
}

test("a repository with no guards file is told guards are off and how to turn them on", async ({
  page,
}) => {
  await open(page, { available: false, data: null });
  await expect(page.locator("main")).toContainText(
    "Code guards are off for first-mods",
  );
  await expect(page.locator("main")).toContainText(
    "To turn them on, write config/code-guards.json",
  );
  await audit(page);
});

test("J and K step through the families", async ({ page }) => {
  await open(page);
  await openTab(page, "Repeats");
  await page.locator("main h1").click();
  await page.keyboard.press("j");
  await expect(page.locator("[data-family]").first()).toBeFocused();
  await page.keyboard.press("j");
  await expect(page.locator("[data-family]").nth(1)).toBeFocused();
  await page.keyboard.press("k");
  await expect(page.locator("[data-family]").first()).toBeFocused();
});
