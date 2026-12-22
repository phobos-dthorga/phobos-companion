import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** A slow, invented reading of the Make-up page, for the audit only: three stages, a moment apart. */
const steps = [
  { label: "Listing the committed files" },
  { label: "Counting lines in 12 file versions", step: 1, of: 2 },
  { label: "Placing each file in its mod", step: 1, of: 3 },
  { label: "Placing each file in its mod", step: 2, of: 3 },
];

const now = {
  repository: "first-mods",
  commit: "4d332ddf0123",
  kinds: ["code"],
  products: ["Sample Boats"],
  files: [
    {
      path: "src/Boat.cs",
      product: "Sample Boats",
      group: null,
      kind: "code",
      language: "C#",
      bytes: 900,
      lines: 40,
    },
  ],
};

async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    "makeup:now": { result: now, progress: steps, pauseMs: 450 },
    "makeup:growth": {
      result: { repository: "first-mods", kinds: ["code"], points: [] },
    },
    "makeup:churn": {
      result: { repository: "first-mods", days: 30, files: [] },
    },
    "makeup:census": { result: { repository: "first-mods", products: {} } },
    test_lists: { result: [] },
  });
  await page.goto("/");
}

test.describe("Progress you can follow", () => {
  test("a bar keeps a trail of finished steps, and the strip under the page bar follows slow work to its end", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("button", { name: "Make-up", exact: true }).click();
    const trail = page.getByRole("list", { name: "Steps so far" });
    await expect(trail).toContainText("Listing the committed files");
    await expect(trail).toContainText("Counting lines in 12 file versions");
    await expect(trail.locator('[aria-current="step"]')).toContainText(
      "Placing each file in its mod",
    );
    const strip = page.locator(".strip [role=status]");
    await expect(strip).toContainText("Placing each file in its mod");
    await expect(strip).toContainText(/Done: .*, in \d+\.\d s/);
    await expect(page.locator("main")).toContainText("1 committed files");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

test("a bar that waits names what is in the way, and stops only the Companion's own readings", async ({
  page,
}) => {
  const waiting = [
    {
      id: 7,
      what: "connections around",
      doing: "Reading 40 projects",
      seconds: 84,
    },
    { id: null, what: "", doing: "", seconds: 200 },
  ];
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    "makeup:now": {
      failure: { code: "took_too_long", detail: "makeup now was ended" },
      progress: [{ waiting }, { label: "Listing the committed files" }],
      pauseMs: 6000,
    },
    stop_reading: { result: true },
    test_lists: { result: [] },
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Make-up", exact: true }).click();
  const main = page.locator("main");
  await expect(
    main.getByRole("progressbar", {
      name: "Waiting for other readings to finish",
    }),
  ).toBeVisible();
  const list = page.getByRole("list", { name: "In the way" });
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(list).toContainText("Reading 40 projects (connections around)");
  await expect(list).toContainText(/(8[4-9]|9\d) s/);
  await expect(list).toContainText("3 min");
  const stop = list.getByRole("button");
  await expect(stop).toHaveCount(1);
  expect((await stop.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  await stop.click();
  await expect(stop).toBeDisabled();
  await expect(stop).toHaveText("Stopping");
  await expect(list).toHaveCount(0, { timeout: 10_000 });
  await expect(main).toContainText("This reading went on far too long", {
    timeout: 10_000,
  });
});
