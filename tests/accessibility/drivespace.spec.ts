import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";

/** Made-up drives and folders (0.247.0): nothing here is anybody's. */
const GB = 1024 ** 3;
const DAY = 24 * 60 * 60;
const LOOKED = Date.parse("2026-12-31T08:00:00Z") / 1000;

const drive = (
  id: string,
  name: string,
  label: string,
  free: number,
  state: string,
  lastLook: number | null,
) => ({
  id,
  root: `${name}\\`,
  name,
  label,
  total: 1000 * GB,
  free: free * GB,
  state,
  lastLook,
});
const full = drive("aa11", "D:", "Shelf", 7, "nearly", LOOKED);
const roomy = drive("bb22", "E:", "Attic", 600, "fine", null);

const thing = (path: string, bytes: number, more = {}) => ({
  name: path.split("\\").at(-1),
  path,
  folder: true,
  bytes,
  files: 40,
  kind: null,
  opens: true,
  cleanup: false,
  ...more,
});

const top = {
  drive: full,
  takenAt: LOOKED,
  seconds: 9.7,
  least: 10 * 1024 ** 2,
  gap: 40 * GB,
  gapMatters: true,
  onlineFiles: 3,
  level: {
    at: "",
    path: "D:\\",
    crumbs: [],
    bytes: 950 * GB,
    files: 1200,
    items: [
      thing("D:\\Shared", 900 * GB),
      thing("D:\\old-builds", 30 * GB, {
        one: "build output",
        cleanup: true,
      }),
      thing("D:\\holiday.mkv", 20 * GB, {
        folder: false,
        opens: false,
        files: 1,
        one: "a video",
      }),
    ],
    more: 2,
    moreBytes: GB,
    restBytes: 5 * 1024 ** 2,
    branchesAt: {
      name: "Films",
      at: "Shared\\Films",
      bytes: 850 * GB,
    },
  },
  kinds: [
    {
      kind: "videos",
      label: "Videos",
      says: "Your own recordings exist nowhere else.",
      bytes: 700 * GB,
    },
    { kind: "other", label: "Everything else", says: "", bytes: 2 * GB },
  ],
  largest: [
    thing("D:\\Shared\\Films\\first.mkv", 60 * GB, {
      folder: false,
      opens: false,
      one: "a video",
    }),
  ],
  unread: [{ path: "D:\\Closed", why: "this account may not open it" }],
  unreadCount: 1,
  changed: {
    since: LOOKED - DAY,
    free: -12 * GB,
    items: [
      {
        path: "D:\\Shared\\Films",
        folder: true,
        before: 838 * GB,
        after: 850 * GB,
        change: 12 * GB,
        kind: null,
      },
    ],
    more: 0,
  },
};

const films = {
  ...top,
  level: {
    ...top.level,
    at: "Shared\\Films",
    path: "D:\\Shared\\Films",
    crumbs: [
      { name: "Shared", at: "Shared" },
      { name: "Films", at: "Shared\\Films" },
    ],
    bytes: 850 * GB,
    items: [thing("D:\\Shared\\Films\\2025", 500 * GB)],
    more: 0,
    branchesAt: null,
  },
  kinds: undefined,
  largest: undefined,
  changed: undefined,
  unread: undefined,
  unreadCount: undefined,
};

async function start(page: Page, answers: Record<string, Answer> = {}) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    drive_space_drives: { result: { drives: [roomy, full] } },
    drive_space_open: { result: top },
    drive_space_look: { result: { ...top, drive: roomy } },
    drive_space_show: { result: null },
    ...answers,
  });
  // Another folder answers with its own level.
  await page.addInitScript((level) => {
    const host = (
      window as unknown as {
        __TAURI_INTERNALS__: {
          invoke: (c: string, a?: unknown, o?: unknown) => Promise<unknown>;
        };
      }
    ).__TAURI_INTERNALS__;
    const invoke = host.invoke;
    host.invoke = async (command, args, options) => {
      const answer = await invoke(command, args, options);
      const at = (args as { at?: string } | undefined)?.at;
      return command === "drive_space_open" && at ? level : answer;
    };
  }, films);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function open(page: Page, answers: Record<string, Answer> = {}) {
  await start(page, answers);
  await page.keyboard.press("\\");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What fills your drives",
  );
}

const asked = (page: Page, command: string) =>
  page.evaluate(
    (name) =>
      (window as unknown as { askedWith?: Record<string, unknown> })
        .askedWith?.[name] ?? null,
    command,
  );

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

test.describe("Drive space (0.247.0)", () => {
  test("opens at the drive that needs room, with what fills it", async ({
    page,
  }) => {
    await open(page);
    const chosen = page.getByRole("button", { name: /D: Shelf/ });
    await expect(chosen).toHaveAttribute("aria-pressed", "true");
    await expect(chosen).toContainText("Nearly full");
    await expect(chosen).toContainText("7 GB free of 1,000 GB");
    const level = page.getByRole("region", { name: "Folders and files" });
    await expect(level).toContainText("950 GB in 1,200 files");
    await expect(level).toContainText("95%");
    await expect(level).toContainText("2 more, smaller than these, hold 1 GB");
    await expect(
      page.getByRole("region", { name: "What changed" }),
    ).toContainText("12 GB less is free");
    await expect(
      page.getByRole("region", { name: "What kinds of things" }),
    ).toContainText("Your own recordings exist nowhere else.");
    await expect(
      page.getByRole("region", { name: "What could not be read" }),
    ).toContainText("40 GB could not be told apart.");
    await audit(page);
  });

  test("goes down to where the room divides, and back up", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Go to Films" }).click();
    expect(await asked(page, "drive_space_open")).toEqual({
      drive: "aa11",
      at: "Shared\\Films",
    });
    const crumbs = page.getByRole("navigation", {
      name: "Where you are on the drive",
    });
    await expect(crumbs.getByRole("button", { name: "Films" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(
      page.getByRole("button", { name: "2025" }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "What changed" }),
    ).toHaveCount(0);
    await audit(page);
    await page.keyboard.press(",");
    await expect(
      page.getByRole("region", { name: "What changed" }),
    ).toBeVisible();
  });

  test("shows a thing in its folder, copies its path and leads to Clean up", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    await page
      .getByRole("button", { name: "Show in folder: holiday.mkv" })
      .click();
    expect(await asked(page, "drive_space_show")).toEqual({
      path: "D:\\holiday.mkv",
    });
    await page.getByRole("button", { name: "Copy path: Shared" }).click();
    await expect(page.getByText("Copied.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "D:\\Shared",
    );
    await page
      .getByRole("button", { name: "Clean up lists this: old-builds" })
      .click();
    await expect(
      page.getByRole("region", { name: "Clean up", exact: true }),
    ).toBeVisible();
  });

  test("reads a drive nobody looked at only on a press", async ({ page }) => {
    await open(page, {
      drive_space_look: {
        result: { ...top, drive: roomy },
        progress: [{ label: "Reading E:", step: 1, of: 2 }],
        pauseMs: 400,
      },
    });
    await page.getByRole("button", { name: /E: Attic/ }).click();
    await expect(
      page.getByText("Nobody has looked at this drive yet."),
    ).toBeVisible();
    expect(await asked(page, "drive_space_look")).toBeNull();
    await audit(page);
    await page.getByRole("button", { name: "Look now" }).click();
    await expect(page.getByText("Reading E:").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Look now" })).toBeVisible();
  });

  test("steps through the things with J and K", async ({ page }) => {
    await open(page);
    await expect(page.getByText("holiday.mkv").first()).toBeVisible();
    await page.keyboard.press("j");
    await expect(
      page.getByRole("button", { name: "Shared" }).first(),
    ).toBeFocused();
    await page.keyboard.press("j");
    await page.keyboard.press("k");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("button", { name: "2025" }).first(),
    ).toBeVisible();
  });

  test("keeps every name out of a picture and out of the address", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("button", { name: "Go to Films" }).click();
    await expect(
      page.getByRole("button", { name: "2025" }).first(),
    ).toBeVisible();
    // Whatever is on the page outside what a picture covers.
    const bare = await page.evaluate(() => {
      const whole = document.querySelector("main")!.cloneNode(true) as Element;
      for (const one of whole.querySelectorAll("[data-secret]")) one.remove();
      return whole.textContent ?? "";
    });
    for (const name of ["Films", "Shared", "2025"])
      expect(bare).not.toContain(name);
  });
});

test.describe("a drive that needs room, on Home (0.247.0)", () => {
  test("is said, leads to the page, and can wait a week", async ({ page }) => {
    await start(page);
    const note = page.getByRole("listitem", { name: "A drive needs room" });
    await expect(note).toContainText("D: Shelf: Nearly full, 7 GB free");
    await audit(page);
    await note.getByRole("button", { name: "See what fills it" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "What fills your drives",
    );
    await page.keyboard.press("1");
    await note.getByRole("button", { name: "Remind me in a week" }).click();
    await expect(note).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(note).toHaveCount(0);
  });

  test("says nothing while every drive has room", async ({ page }) => {
    await start(page, {
      drive_space_drives: { result: { drives: [roomy] } },
    });
    await expect(
      page.getByRole("listitem", { name: "A drive needs room" }),
    ).toHaveCount(0);
  });
});
