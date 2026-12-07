import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { FrameLocator, Page } from "@playwright/test";
import type { mockHost } from "./host";
import { samplePlan } from "./pluginJobs";
import { FRAMES, openWithPluginPage } from "./pluginPages";

/**
 * The page of D'thorga Mod Review (0.161.0; Defs and hints, 0.162.0): the plugin's real page, behind the Companion's real door, with what its own program would
 * answer. The program itself is tried in `own-plugins/tests`.
 */
const ID = "org.phobosdthorga.mod-review";

const change = (
  kind: string,
  id: string,
  name: string,
  health: unknown[] = [],
) => ({
  kind,
  key: id,
  id,
  name,
  workshop_id: "3850384375",
  on: kind.endsWith("on"),
  first_seen: "2026-12-07",
  updated: 1765065600,
  was_updated: 0,
  health,
  steam: {},
  harmony: {
    assemblies: 1,
    patches: 45,
    skipping: 3,
    error: "",
    shared: [
      {
        target: "Vehicles.CompVehicleLauncher.CanTarget",
        kind: "prefix",
        canSkip: true,
        patch: "VTOLSupplemental.FixedWing.Patch.Prefix",
        ours: ["D'thorga Patches"],
      },
    ],
  },
  defs: {
    defs: 60,
    patches: 4,
    replaces: 0,
    error: "",
    clashes: [],
    patchesOurs: [],
    oursPatch: [
      {
        operation: "PatchOperationAdd",
        xpath: "Defs/ThingDef",
        def: "C130_Hercules",
        ours: "D'thorga Vehicles",
      },
    ],
    patched: { defs: 60, seen: 0 },
    topics: [{ topic: "aircraft", why: "Defs naming Aircraft" }],
    usesOurs: [],
    readsByName: [],
    namesakes: [
      {
        type: "C130Hercules.CompFlareDispenser",
        ours: ["Mi24HindHelicopter.CompFlareDispenser"],
        handled: false,
        where: "src/AuthorFlares.cs:56",
        checked: "the framework swaps it for one we read",
      },
    ],
    tied: true,
  },
});

const look = {
  result: {
    report: null,
    data: {
      games: [
        {
          game: "rimworld",
          name: "RimWorld",
          list: "active",
          list_label: "Your active mods (ModsConfig.xml)",
          since: "2026-11-24",
          seeded: true,
          notes: ["No review has been accepted for RimWorld yet."],
          counts: { "new-on": 1, "new-off": 1 },
          ours: [
            {
              kind: "new-on",
              id: "phobosdthorga.weather",
              name: "D'thorga Weather",
            },
          ],
          changes: [
            change(
              "new-on",
              "potemkinvillager.c130hercules",
              "Transport Aircraft: C-130 Hercules",
            ),
            change("new-off", "rimexodus.deltav.alpha", "RimExodus: Delta-V", [
              {
                kind: "needs",
                severity: "problem",
                title:
                  "RimExodus: Delta-V needs Launch into empty space, which is switched off.",
                why: "",
              },
            ]),
          ],
        },
      ],
    },
  },
};

const answers: Parameters<typeof mockHost>[1] = {
  installed_plugins: {
    result: {
      keys: true,
      problem: null,
      plugins: [
        {
          id: ID,
          name: "D'thorga Mod Review",
          card: {
            id: ID,
            name: "D'thorga Mod Review",
            author: "House D'thorga",
            version: "1.0.0",
            summary: "Which mods are new, switched or updated.",
            signed_by: "House D'thorga",
            vouched_by: null,
            own_risk: false,
            themes: [],
            charts: [],
            languages: [],
            games: [],
            guide: 1,
            pages: ["Mod review"],
            jobs: ["Accept the review"],
            home: true,
            atlas: false,
            settings: 0,
            itself: true,
            questions: [],
            asks: [{ kind: "pages", name: null, why: null, allowed: true }],
          },
          version: "1.0.0",
          previous: null,
          on: true,
          waits: false,
          problem: null,
          kept: 0,
          guide: [],
          pages: [{ name: "review", title: "Mod review", game: null }],
          jobs: [],
          withdrawn: false,
          newer: null,
          updated: null,
          settings: [],
          itself: null,
          home: [],
        },
      ],
    },
  },
  open_plugin_page: {
    result: {
      name: "0123",
      address: `${FRAMES}/0123/index.html`,
      sandbox: "allow-scripts",
      plugin: ID,
      version: "1.0.0",
      title: "Mod review",
    },
  },
  close_plugin_page: { result: null },
  "ask_for_plugin_page:look": look,
  plan_for_plugin_page: {
    result: samplePlan({ plugin: ID, title: "Accept the review" }),
  },
  answer_plugin_plan: { result: [] },
};

type Planned = { job: string; input: Record<string, unknown> };

async function open(page: Page): Promise<FrameLocator> {
  await openWithPluginPage(page, "own-plugins/mod-review/pages", answers);
  await page.evaluate(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: { invoke: (c: string, a: unknown) => unknown };
      plans: unknown[];
    };
    scope.plans = [];
    const { invoke } = scope.__TAURI_INTERNALS__;
    scope.__TAURI_INTERNALS__.invoke = (command, args) => {
      if (command === "plan_for_plugin_page")
        scope.plans.push((args as { asked: unknown }).asked);
      return invoke(command, args);
    };
  });
  await page.getByRole("button", { name: "Mod review", exact: true }).click();
  return page.frameLocator("iframe");
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual(
    [],
  );
}

async function planned(page: Page, frame: FrameLocator): Promise<Planned> {
  await page.getByRole("button", { name: "No, do nothing" }).click();
  await expect(frame.getByRole("status")).toContainText("Nothing was changed");
  return page.evaluate(
    () => (window as unknown as { plans: Planned[] }).plans.at(-1) as Planned,
  );
}

test.describe("The mod review plugin's page", () => {
  test("shows each kind of change with its health, and has Accept planned", async ({
    page,
  }) => {
    const frame = await open(page);
    await expect(frame.getByRole("status")).toContainText(
      "2 mods to review in RimWorld",
    );
    await expect(frame.locator("#kinds")).toContainText(
      "Transport Aircraft: C-130 Hercules",
    );
    await expect(frame.locator("#kinds")).toContainText(
      "needs Launch into empty space",
    );
    await expect(frame.locator("#ours")).toContainText("D'thorga Weather");
    await expect(frame.locator("#kinds")).toContainText(
      "Already tied in by yours.",
    );
    await expect(frame.locator("#kinds")).toContainText(
      "Yours patch it: C130_Hercules (D'thorga Vehicles)",
    );
    await expect(frame.locator("#kinds")).toContainText(
      "The game has not written its Defs yet",
    );
    await expect(frame.locator("#kinds")).toContainText(
      "Hint, aircraft: Defs naming Aircraft.",
    );
    await expect(frame.locator("#kinds")).toContainText(
      "Namesake: C130Hercules.CompFlareDispenser, a copy of Mi24HindHelicopter.CompFlareDispenser (checked: the framework swaps it for one we read).",
    );
    await expect(frame.locator("#kinds")).toContainText(
      "Vehicles.CompVehicleLauncher.CanTarget: its prefix may skip the original (yours: D'thorga Patches)",
    );
    await audit(page);
    await frame.getByRole("button", { name: "Accept the review" }).click();
    expect(await planned(page, frame)).toMatchObject({
      job: "accept",
      input: { game: "rimworld" },
    });
  });
});
