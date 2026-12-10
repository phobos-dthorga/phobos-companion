import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { mockHost } from "./host";
import { FRAMES, openWithPluginPage } from "./pluginPages";

/**
 * The page of D'thorga What If (0.170.0): the plugin's real page, behind the Companion's real door, with what its own program would
 * answer. The program itself is tried in `own-plugins/tests`.
 */
const ID = "org.phobosdthorga.what-if";

const counts = (normal: number, dim: number) => [normal, 0, dim];
const period = (name: string, dimKept: number, dimChanged: number) => ({
  period: name,
  kept: counts(2 - dimKept, dimKept),
  changed: counts(2 - dimChanged, dimChanged),
  wholeKept: 0,
  wholeChanged: 0,
  gapKept: 0,
  gapChanged: -0.05,
  turned:
    dimKept === dimChanged
      ? []
      : [{ key: "b", name: "Hall lamp", group: "Hall", from: 0, to: 2 }],
});
const summary = (dimShare: number, still: number) => ({
  shares: [1 - dimShare, 0, dimShare],
  still,
  places: 2,
  flips: dimShare ? 1 : 0,
  whole: [3, 0, 0],
  wholeFlips: 0,
  stays: [],
  wholeStays: [],
});

const answers: Parameters<typeof mockHost>[1] = {
  installed_plugins: {
    result: {
      keys: true,
      problem: null,
      plugins: [
        {
          id: ID,
          name: "D'thorga What If",
          card: {
            id: ID,
            name: "D'thorga What If",
            author: "House D'thorga",
            version: "1.0.0",
            summary: "Change a rule's figures over your save's whole past.",
            signed_by: "House D'thorga",
            vouched_by: null,
            own_risk: false,
            themes: [],
            charts: [],
            languages: [],
            games: [],
            guide: 1,
            pages: ["What if"],
            jobs: ["Keep these figures as mine"],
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
          pages: [{ name: "what-if", title: "What if", game: null }],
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
      title: "What if",
    },
  },
  close_plugin_page: { result: null },
  "ask_for_plugin_page:look": {
    result: {
      report: null,
      data: {
        repositories: [
          {
            name: "lamps-repo",
            wrong: null,
            replays: [
              {
                name: "lamps",
                title: "lamps over a year",
                place: "lamp",
                period: "month",
                group: "room",
                whole: "house",
                offered: 1,
                keeps: true,
                history: {
                  read: "2026-12-10T04:00:00+00:00",
                  facts: [["Save", "Made up"]],
                  notes: [],
                  periods: 3,
                  places: 2,
                  first: "Jan",
                  last: "Mar",
                },
              },
            ],
          },
        ],
      },
    },
  },
  "ask_for_plugin_page:figures": {
    result: {
      report: null,
      data: {
        keeps: true,
        own: null,
        figures: [
          {
            name: "dim",
            label: "Dimness",
            about: "How dim a lamp may be.",
            default: 1,
            own: null,
            now: 1,
            steps: [1, 2, 3],
            offered: true,
          },
        ],
      },
    },
  },
  "ask_for_plugin_page:compare": {
    result: {
      report: null,
      data: {
        replay: "lamps",
        states: ["Lit", "Bright", "Dim"],
        base: {},
        figures: { dim: 2 },
        defaults: { dim: 1 },
        outside: [],
        kept: summary(0, 2),
        changed: summary(1 / 6, 1),
        turnedPlaces: 1,
        periods: [
          period("Jan", 0, 0),
          period("Feb", 0, 1),
          period("Mar", 0, 0),
        ],
        words: {
          place: "lamp",
          period: "month",
          group: "room",
          whole: "house",
        },
      },
    },
  },
};

async function open(page: Page) {
  await openWithPluginPage(page, "own-plugins/what-if/pages", answers);
  await page.getByRole("button", { name: "What if", exact: true }).click();
  return page.frameLocator("iframe");
}

test.describe("The what-if plugin's page", () => {
  test("offers the figures as sliders and shows both runs", async ({
    page,
  }) => {
    const frame = await open(page);
    await expect(frame.getByRole("status")).toContainText("Move a slider");
    await expect(frame.locator("#past")).toContainText(
      "2 lamps over 3 months, Jan to Mar",
    );
    const slider = frame.getByRole("slider", { name: "Dimness" });
    await slider.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "2");
    await frame.getByRole("button", { name: "Run with these figures" }).click();
    await expect(frame.getByRole("status")).toContainText(
      "Done: 1 lamps turned",
    );
    await expect(frame.locator("#charts")).toContainText("Lamps in Dim");
    await expect(frame.locator("#periods")).toContainText("0 / 1");
    await expect(
      frame.getByRole("button", { name: "Keep these figures as mine" }),
    ).toBeEnabled();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`),
    ).toEqual([]);
  });
});
