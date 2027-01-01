import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";

/** The page list, one side at a time (0.253.0): what is always there, what a side holds, and what a game's tools leave out. */
async function start(page: Page, answers: Record<string, Answer> = {}) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    ...answers,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "First Sample",
  );
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

const list = (page: Page) => page.getByRole("navigation", { name: "Pages" });
const row = (page: Page, name: string) =>
  list(page).getByRole("button", { name, exact: true });
const side = (page: Page, name: string) =>
  list(page)
    .getByRole("group", { name: "Which pages to list" })
    .getByRole("button", { name });

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const)
  test.describe(`the page list, ${name}`, () => {
    test.use({ viewport });

    test("one side at a time, with Home, Search and the program's own pages always there", async ({
      page,
    }) => {
      await start(page);
      for (const one of ["Games", "Code"]) {
        await side(page, one).click();
        await expect(side(page, one)).toHaveAttribute("aria-pressed", "true");
        for (const always of ["Home", "Search", "Settings", "Guide", "About"])
          await expect(row(page, always)).toHaveCount(1);
        await expect(row(page, "Mods")).toHaveCount(one === "Games" ? 1 : 0);
        await expect(row(page, "Changes")).toHaveCount(one === "Code" ? 1 : 0);
        for (const box of await list(page).locator(".side").all())
          expect((await box.boundingBox())?.height).toBeGreaterThanOrEqual(44);
        await page.screenshot({
          path: `artifacts/page-list/${name}-${one}.png`,
        });
        await audit(page);
      }
      // Turning the list leaves the page where it was.
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "First Sample",
      );
    });
  });

test("a page's key turns the list to its side, and a key goes round the sides", async ({
  page,
}) => {
  await start(page);
  await page.keyboard.press("2");
  await expect(row(page, "Mods")).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Alt+t");
  await expect(side(page, "Code")).toHaveAttribute("aria-pressed", "true");
  const sides = await list(page).locator(".side").count();
  for (let turn = 1; turn < sides; turn += 1)
    await page.keyboard.press("Alt+t");
  await expect(side(page, "Games")).toHaveAttribute("aria-pressed", "true");
});

test("a page this game's tools have nothing for is left out, but opens by its key and is then listed", async ({
  page,
}) => {
  await start(page, { game_surfaces: { result: ["save", "log"] } });
  await side(page, "Games").click();
  await expect(row(page, "Save explorer")).toHaveCount(1);
  await expect(row(page, "Plans")).toHaveCount(0);
  await expect(row(page, "Explorer")).toHaveCount(0);
  await page.keyboard.press("Shift+I");
  await expect(row(page, "Plans")).toHaveAttribute("aria-current", "page");
});

test("the list stays in view far down a page, with the program's own pages at its foot", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await start(page);
  await side(page, "Games").click();
  // Before any scrolling the list starts under the top bar, and its foot is whole all the same.
  await expect(row(page, "Settings")).toBeInViewport({ ratio: 1 });
  await expect(
    list(page).getByRole("button", { name: "Tools" }),
  ).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => {
    document.querySelector("main")!.style.minHeight = "4000px";
    window.scrollTo(0, 2000);
  });
  await expect(side(page, "Code")).toBeInViewport();
  await expect(row(page, "Settings")).toBeInViewport();
  await side(page, "Code").click();
  expect(await page.evaluate(() => window.scrollY)).toBe(2000);
  // A page opened by its key is brought into the list's own view, low on its side as it is.
  await page.keyboard.press("v");
  await expect(row(page, "Explorer")).toBeInViewport({ ratio: 1 });
});

test("Settings shows every page at once, each side under its name", async ({
  page,
}) => {
  await start(page);
  await row(page, "Settings").click();
  await page.getByRole("tab", { name: "Look and keys" }).click();
  await page.getByRole("button", { name: "Every page at once" }).click();
  await expect(row(page, "Mods")).toHaveCount(1);
  await expect(row(page, "Changes")).toHaveCount(1);
  await expect(list(page).locator(".side")).toHaveCount(0);
  await audit(page);
});
