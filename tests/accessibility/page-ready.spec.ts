import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, toPage } from "./host";

/**
 * How soon a page is ready when its answers come at once (0.253.0; phobos-rimworld's slice sp-s8): what is left is the window's own work.
 * It never fails for being slow, since that differs by machine: the gate's next step, "page ready times", reads the file written here
 * and notes a page over its number in `config/speed-budget.json`. The quickest of a few openings is taken, as other checks run beside it.
 */
const ROUNDS = 3;
/** About as many as the owner's longest list, all invented. */
const ROWS = 400;
const PAGES = { tests: "Tests", guide: "Guide" };

const rows = Array.from({ length: ROWS }, (_, at) => ({
  id: String(at + 1),
  section: `Boats ${Math.floor(at / 20) + 1}`,
  title: `Boat ${at + 1} floats`,
  status: "open",
  cells: { "#": String(at + 1), "What it proves": `Boat ${at + 1} floats` },
  seen: [],
  evidence_keys: [`boats.${at + 1}`],
  versions: {},
  verdict: null,
  pending: null,
}));

/** Keeps what each opening tells the host of itself, as About's page times have it. */
async function hearOpenings(page: Page) {
  await page.addInitScript(() => {
    type Invoke = (...all: unknown[]) => Promise<unknown>;
    const scope = window as unknown as {
      __TAURI_INTERNALS__: { invoke: Invoke };
      openings: { id: number; page?: string; readyMs?: number }[];
    };
    scope.openings = [];
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    scope.__TAURI_INTERNALS__.invoke = (command, args, ...rest) => {
      if (command === "page_opening" || command === "page_opened")
        scope.openings.push(args as (typeof scope.openings)[number]);
      return invoke(command, args, ...rest);
    };
  });
}

/** How long the named page took to be ready, once it has said so. */
async function readyMs(page: Page, name: string): Promise<number> {
  const told = () =>
    page.evaluate((name) => {
      const { openings } = window as unknown as {
        openings: { id: number; page?: string; readyMs?: number }[];
      };
      const id = openings.find((one) => one.page === name)?.id;
      return openings.find((one) => one.id === id && one.readyMs !== undefined)
        ?.readyMs;
    }, name);
  await expect.poll(told).toBeDefined();
  return (await told())!;
}

test("how soon pages are ready is written down for the gate to look at (0.253.0)", async ({
  page,
}) => {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    test_lists: {
      result: [
        {
          repository: "first-mods",
          title: "In-game test pass",
          rows,
          unrowed: [],
          order_problems: [],
          command_line: "python -m phobos_modkit test-pass report",
        },
      ],
    },
    test_code: { result: { doc: "docs/tests.md", places: [], unplaced: [] } },
  });
  await hearOpenings(page);
  const times: Record<string, number> = {};
  const heard = (name: string, ms: number) => {
    times[name] = Math.round(Math.min(times[name] ?? Infinity, ms));
  };
  for (let round = 0; round < ROUNDS; round += 1) {
    await page.goto("/");
    heard("home", await readyMs(page, "home"));
    for (const [id, name] of Object.entries(PAGES)) {
      await toPage(page, name);
      heard(id, await readyMs(page, id));
    }
  }
  expect(Object.keys(times)).toEqual(["home", "tests", "guide"]);
  mkdirSync("artifacts", { recursive: true });
  writeFileSync("artifacts/page-ready.json", `${JSON.stringify(times)}\n`);
});
