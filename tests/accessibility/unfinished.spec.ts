import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";
import { live } from "./liveHost";
import {
  comeBack,
  diskOf,
  halfWritten,
  lineOnTop,
  remembers,
} from "./remembering";
import type { Disk } from "./remembering";

/**
 * Opening where the person left off (0.248.0; phobos-rimworld's slice sp-s9; the owner's cards of 31 Dec 2026): the page, the line that
 * says so until Got it, and the list in Settings. That each part keeps its own words is in that page's own checks.
 */
async function open(page: Page, disk: Partial<Disk> = {}) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    logs_status: { result: null },
    decisions_list: { result: { waiting: 0, repositories: [] } },
  });
  await live(page);
  await page.goto("/");
  await remembers(page, disk);
}
async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
}
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const nav = (page: Page, name: string) =>
  page
    .getByRole("navigation")
    .getByRole("button", { name, exact: true })
    .first();
const half = (key: string, address: string, words: string) => ({
  [key]: {
    key,
    at: 1_798_700_000,
    address,
    about: `About ${key}`,
    begins: words,
    content: { words, part: { text: words } },
  },
});
const TWO = {
  ...half("chat/first", "dthorga://chat/first", "Why does the crane"),
  ...half("test/first/a/1", "dthorga://tests/first?row=1", "It sank"),
  ...half("test/first/a/2", "dthorga://tests/first?row=2", "It burnt"),
};

test("closed well, the window is back on its page and tab, and says nothing", async ({
  page,
}) => {
  await open(page);
  await expect(lineOnTop(page)).toHaveCount(0);
  await nav(page, "Settings").click();
  await page.getByRole("tab", { name: "Games", exact: true }).click();
  await comeBack(page, "closed");
  await expect(
    page.getByRole("tab", { name: "Games", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(lineOnTop(page)).toHaveCount(0);
  // Home is behind it.
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "Games", exact: true }),
  ).toHaveCount(0);
});

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const)
  test.describe(name, () => {
    test.use({ viewport });

    test("after a power cut one line says so and names each page with something unfinished, until Got it", async ({
      page,
    }) => {
      await open(page, { items: TWO });
      await nav(page, "Settings").click();
      await comeBack(page);
      const line = lineOnTop(page);
      await expect(line).toContainText("ended suddenly last time");
      await expect(line.getByRole("button")).toHaveText([
        /^Chat, First Sample$/,
        /^Tests, First Sample \(2\)$/,
        "See everything kept",
        "Go to Home",
        "Got it",
      ]);
      for (const box of await line.getByRole("button").all())
        expect((await box.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      await audit(page);
      await page.screenshot({
        path: `artifacts/unfinished/line-${name}.png`,
      });
      await line.getByRole("button", { name: "Go to Home" }).click();
      await expect(
        line.getByRole("button", { name: "Go to Home" }),
      ).toHaveCount(0);
      await line.getByRole("button", { name: "Got it" }).click();
      await expect(line).toHaveCount(0);
      await comeBack(page, "closed");
      await expect(line).not.toContainText("suddenly");
    });

    test("Settings lists what is kept, and Let go asks first", async ({
      page,
    }) => {
      await open(page, { items: TWO });
      await lineOnTop(page)
        .getByRole("button", { name: "See everything kept" })
        .click();
      const panel = page.getByRole("region", {
        name: "Open where you left off",
      });
      await expect(panel.getByRole("listitem")).toHaveCount(3);
      await audit(page);
      await page.screenshot({
        path: `artifacts/unfinished/settings-${name}.png`,
        fullPage: true,
      });
      await panel
        .getByRole("button", { name: "Let go: About chat/first" })
        .click();
      expect(Object.keys(await halfWritten(page))).toHaveLength(3);
      await panel.getByRole("button", { name: "Keep it" }).click();
      await panel
        .getByRole("button", { name: "Let go: About chat/first" })
        .click();
      await panel.getByRole("button", { name: "Yes, let it go" }).click();
      await expect(panel.getByRole("listitem")).toHaveCount(2);
      expect(Object.keys(await halfWritten(page))).toHaveLength(2);
      await expect(
        lineOnTop(page).getByRole("button", { name: /^Chat/ }),
      ).toHaveCount(0);
    });
  });

test("a page the window was still opening is offered, not opened", async ({
  page,
}) => {
  await open(page, { held: "dthorga://settings/first", open: true });
  const line = lineOnTop(page);
  await expect(line).toContainText("while it was still opening Settings");
  await expect(
    page.getByRole("tab", { name: "Games", exact: true }),
  ).toHaveCount(0);
  await audit(page);
  await line.getByRole("button", { name: /^Open Settings.* anyway$/ }).click();
  await expect(
    page.getByRole("tab", { name: "Games", exact: true }),
  ).toBeVisible();
});

test("switched off, the page is not gone back to and nothing typed is told", async ({
  page,
}) => {
  await open(page);
  await nav(page, "Settings").click();
  await page.getByRole("tab", { name: "Games", exact: true }).click();
  const panel = page.getByRole("region", { name: "Open where you left off" });
  for (const group of [
    "Open on the page you left",
    "Keep half-written words",
  ]) {
    const choice = panel.getByRole("group", { name: group });
    await expect(choice.getByRole("button", { name: "On" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await choice.getByRole("button", { name: "Off" }).click();
    await expect(choice.getByRole("button", { name: "Off" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  expect((await diskOf(page)).choice).toEqual({ place: false, words: false });
});

test("what cannot be written is said at once, whatever page is open", async ({
  page,
}) => {
  await open(page, { problem: "the disk is full" });
  await expect(page.getByRole("alert")).toContainText(
    "not being kept for next time: the disk is full",
  );
  await nav(page, "Settings").click();
  await expect(h1(page)).toBeVisible();
  await expect(page.getByRole("alert")).toBeVisible();
  await audit(page);
});
