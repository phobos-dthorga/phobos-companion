import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

/** The copies made before each install (0.249.0), on Settings, Backups and space. */
const copy = (name: string, kept: string | null, form = "folder") => ({
  name,
  form,
  files: 700,
  bytes: 80_000_000,
  whole: null,
  kept,
});

const COPIES = [
  copy("20270101-110000", "newest", "store"),
  copy("20261231-224909", "day"),
  copy("20261112-090000", null),
  copy("20261111-090000", null),
];

const listOf = (copies: typeof COPIES) => {
  const going = copies.filter((c) => !c.kept).map((c) => c.name);
  return {
    folds: false,
    list: {
      folder: "N:\\Sample\\Before installs",
      copies,
      going,
      plan: going.length ? "0123456789abcdef" : null,
      bytes: 320_000_000,
      frees: 160_000_000,
      plain: copies.filter((c) => c.form === "folder").length,
      newest: 5,
      days: 14,
    },
  };
};

async function open(page: Page, more: Record<string, { result?: unknown }>) {
  await mockHost(page, {
    records_automatic: { result: null },
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    settings_list: {
      result: {
        central_file: "C:\\Sample\\settings.json",
        central_exists: true,
        settings: [],
      },
    },
    records_status: {
      result: {
        folder: "N:\\Backups",
        folderExists: true,
        records: [],
        copies: [],
        newest: null,
        ageDays: null,
        staleDays: 7,
        stale: true,
      },
    },
    install_copies: { result: listOf(COPIES) },
    choose_folding: { result: true },
    paid_originals: {
      result: { originals: 75, cut: 45, onGitHub: 75, missing: [] },
    },
    thin_install_copies: {
      result: {
        ok: true,
        refusal: null,
        done: {
          deleted: ["20261112-090000", "20261111-090000"],
          left: [],
          freed: 160_000_000,
        },
      },
    },
    ...more,
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Back them up" }).click();
  const panel = page.getByRole("region", {
    name: "Copies made before each install",
  });
  await expect(panel).toBeVisible();
  return panel;
}

const asked = (page: Page, command: string) =>
  page.evaluate(
    (name) =>
      (window as unknown as { askedWith: Record<string, unknown> }).askedWith[
        name
      ],
    command,
  );

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("Copies made before each install", () => {
  test("Thinning shows what would go, and waits for its number to be typed", async ({
    page,
  }) => {
    const panel = await open(page, {});
    await expect(panel).toContainText("4 copies");
    await expect(panel).toContainText("All 75 originals are on GitHub.");
    await panel.getByRole("button", { name: "Choose to thin them…" }).click();
    await expect(panel).toContainText("This deletes 2 copies for good");
    await expect(panel).toContainText("The other 2 stay.");
    await audit(page);
    const go = panel.getByRole("button", { name: "Delete these 2 copies" });
    const box = panel.getByRole("textbox");
    await expect(go).toBeDisabled();
    for (const wrong of ["1", "22", "yes"]) {
      await box.fill(wrong);
      await expect(go).toBeDisabled();
    }
    await box.press("Enter");
    expect(await asked(page, "thin_install_copies")).toBeUndefined();
    await box.fill("2");
    await go.click();
    await expect(panel).toContainText("Deleted 2 copies and gave back");
    expect(await asked(page, "thin_install_copies")).toEqual({
      plan: "0123456789abcdef",
      typed: 2,
    });
  });

  test("Keep them all puts the question away with what was typed", async ({
    page,
  }) => {
    const panel = await open(page, {});
    await panel.getByRole("button", { name: "Choose to thin them…" }).click();
    await panel.getByRole("textbox").fill("2");
    await panel.getByRole("button", { name: "Keep them all" }).click();
    await panel.getByRole("button", { name: "Choose to thin them…" }).click();
    await expect(panel.getByRole("textbox")).toHaveValue("");
  });

  test("Keeping repeated files once is off until it is switched on", async ({
    page,
  }) => {
    const panel = await open(page, {});
    const on = panel.getByRole("button", { name: "On: keep them once" });
    await expect(on).toHaveAttribute("aria-pressed", "false");
    await on.click();
    await expect(on).toHaveAttribute("aria-pressed", "true");
    await expect(panel).toContainText("3 plain folders are still to be done");
    await audit(page);
  });

  test("With no copies and nothing thinned it says what comes next, and names a picture not on GitHub", async ({
    page,
  }) => {
    const panel = await open(page, {
      install_copies: { result: listOf([]) },
      paid_originals: {
        result: {
          originals: 3,
          cut: 0,
          onGitHub: 2,
          missing: [
            { path: "plugins/kept/sample/1-original.png", bytes: 2048 },
          ],
        },
      },
    });
    await expect(panel).toContainText("No copies yet.");
    await expect(panel).toContainText("1 of 3 are not on GitHub yet");
    await expect(panel).toContainText("1-original.png (2 KB)");
    await expect(panel.getByRole("textbox")).toHaveCount(0);
    await audit(page);
  });
});
