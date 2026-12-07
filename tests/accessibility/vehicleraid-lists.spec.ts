import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { FrameLocator, Page } from "@playwright/test";
import type { mockHost } from "./host";
import { samplePlan } from "./pluginJobs";
import { FRAMES, openWithPluginPage } from "./pluginPages";

/**
 * The page of D'thorga VehicleRaid Lists (0.163.0): the plugin's real page, behind the Companion's real door, with what its own
 * program would answer. The program itself is tried in `own-plugins/tests`.
 */
const ID = "org.phobosdthorga.vehicleraid-lists";

const entry = (loadouts: string[][]) => ({
  vehicleKindDefName: "Phobos_Tipper_PawnKind",
  enabled: true,
  combatPowerOverride: 250,
  minRaidPoints: 800,
  maxRaidPoints: 0,
  fuelPercent: 60,
  helicopterMode: false,
  airVehicleType: "Helicopter",
  loadouts,
  extra: [],
});

const preset = (loadouts: string[][]) => ({
  factions: [
    {
      faction: "Pirate",
      lists: { raids: [entry(loadouts)] },
      budgets: {},
      extra: [],
    },
  ],
  extra: [],
});

const look = {
  result: {
    report: null,
    data: {
      factions: [{ def: "Pirate", label: "pirate gang", mod: "Core" }],
      vehicles: [
        {
          def: "Phobos_Tipper",
          label: "Talus tipper truck",
          kind: "Phobos_Tipper_PawnKind",
          mod: "D'thorga Vehicles",
          tree: "Phobos_Tipper_UpgradeTree",
          nodes: [
            { key: "GunRing", label: "Gun ring", needs: [], excludes: [] },
            {
              key: "RingGun",
              label: "Ring gun",
              needs: ["GunRing"],
              excludes: [],
            },
          ],
        },
      ],
      notes: [],
      presets: [
        {
          repository: "phobos-rimworld",
          path: "mods/PhobosVehicles/NaturalRaidPresets/DthorgaVehicles.xml",
          preset: preset([]),
          wrong: null,
        },
      ],
      repositories: ["phobos-rimworld"],
      lists: [
        { name: "raids", title: "Raids", budget: false },
        { name: "settlements", title: "Settlements", budget: true },
        { name: "outposts", title: "Outposts", budget: true },
        { name: "ambush", title: "Ambush", budget: true },
      ],
    },
  },
};

const preview = {
  result: {
    report: null,
    data: {
      preset: preset([["GunRing", "RingGun"]]),
      xml: '<VRF_NaturalRaidPreset formatVersion="2">…</VRF_NaturalRaidPreset>',
      added: [
        "Pirate, Raids, Phobos_Tipper_PawnKind, loadout 1: GunRing added, as a prerequisite.",
      ],
      problems: [],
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
          name: "D'thorga VehicleRaid Lists",
          card: {
            id: ID,
            name: "D'thorga VehicleRaid Lists",
            author: "House D'thorga",
            version: "1.0.0",
            summary:
              "Build VehicleRaid Framework's lists for your own vehicles.",
            signed_by: "House D'thorga",
            vouched_by: null,
            own_risk: false,
            themes: [],
            charts: [],
            languages: [],
            games: [],
            guide: 1,
            pages: ["VehicleRaid lists"],
            jobs: ["Export the VehicleRaid preset"],
            home: false,
            atlas: false,
            settings: 0,
            itself: false,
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
          pages: [{ name: "lists", title: "VehicleRaid lists", game: null }],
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
      title: "VehicleRaid lists",
    },
  },
  close_plugin_page: { result: null },
  "ask_for_plugin_page:look": look,
  "ask_for_plugin_page:preview": preview,
  plan_for_plugin_page: {
    result: samplePlan({ plugin: ID, title: "Export the VehicleRaid preset" }),
  },
  answer_plugin_plan: { result: [] },
};

type Planned = { job: string; input: Record<string, unknown> };

async function open(page: Page): Promise<FrameLocator> {
  await openWithPluginPage(
    page,
    "own-plugins/vehicleraid-lists/pages",
    answers,
  );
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
  await page
    .getByRole("button", { name: "VehicleRaid lists", exact: true })
    .click();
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

test.describe("The VehicleRaid lists plugin's page", () => {
  test("opens a preset, checks it with prerequisites added, and has Export planned", async ({
    page,
  }) => {
    const frame = await open(page);
    await expect(frame.getByRole("status")).toContainText(
      "1 factions and 1 vehicles",
    );
    await frame.getByLabel("Start from").selectOption({ index: 1 });
    await frame.getByRole("button", { name: "Open" }).click();
    await expect(frame.locator("#factions")).toContainText("Faction: Pirate");
    await frame.getByRole("button", { name: "Add a loadout" }).click();
    await frame.getByLabel("Ring gun (RingGun)").check();
    await audit(page);
    await frame
      .getByRole("button", { name: "Check and show the file" })
      .click();
    await expect(frame.getByRole("status")).toContainText(
      "Nothing looks wrong",
    );
    await expect(frame.locator("#problems")).toContainText("GunRing added");
    await expect(frame.getByLabel("Gun ring (GunRing)")).toBeChecked();
    await expect(frame.locator("#xml")).toContainText("VRF_NaturalRaidPreset");
    await frame.getByRole("button", { name: "Export" }).click();
    await page.getByRole("button", { name: "No, do nothing" }).click();
    await expect(frame.getByRole("status")).toContainText(
      "Nothing was written",
    );
    const asked = await page.evaluate(
      () => (window as unknown as { plans: Planned[] }).plans.at(-1) as Planned,
    );
    expect(asked).toMatchObject({
      job: "export",
      input: {
        repository: "phobos-rimworld",
        path: "mods/PhobosVehicles/NaturalRaidPresets/DthorgaVehicles.xml",
      },
    });
  });
});
