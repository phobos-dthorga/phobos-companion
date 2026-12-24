import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome } from "./host";

const SAVED =
  "C:\\Users\\Sample\\Pictures\\D'thorga Companion\\First Sample Home.png";

async function open(page: Page, more: Parameters<typeof mockHost>[1] = {}) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    save_picture: { result: SAVED },
    show_picture: { result: null },
    ...more,
  });
  // Keeps what the window sends with a picture, to check it is a PNG of the page and named for it.
  await page.addInitScript(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
      };
      sentPictures: {
        bytes: number;
        signature: number[];
        name: string;
        width: number;
        height: number;
      }[];
    };
    scope.sentPictures = [];
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    scope.__TAURI_INTERNALS__.invoke = (command, args, options) => {
      if (command === "save_picture" && args instanceof Uint8Array) {
        const headers =
          (options as { headers?: Record<string, string> } | undefined)
            ?.headers ?? {};
        scope.sentPictures.push({
          bytes: args.length,
          signature: Array.from(args.slice(0, 4)),
          // A PNG's width is the four bytes after its header's name, high byte first.
          width: new DataView(args.buffer, args.byteOffset + 16, 4).getUint32(
            0,
          ),
          // The next four are its height; a long page comes as several PNGs, one after another, with their sizes beside them.
          height: (headers["x-picture-parts"] || String(args.length))
            .split(",")
            .map(Number)
            .reduce(
              ({ at, tall }, size) => ({
                at: at + size,
                tall:
                  tall +
                  new DataView(
                    args.buffer,
                    args.byteOffset + at + 20,
                  ).getUint32(0),
              }),
              { at: 0, tall: 0 },
            ).tall,
          name: decodeURIComponent(headers["x-picture-name"] ?? ""),
        });
      }
      return invoke(command, args, options);
    };
  });
  await page.goto("/");
}

test.describe("Pictures of a page", () => {
  test("Save a picture draws the whole window as a PNG, saves it, and says where", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("button", { name: "Save a picture" }).click();
    const notice = page.getByRole("status").filter({ hasText: "Saved to" });
    await expect(notice).toContainText(SAVED);
    const sent = await page.evaluate(
      () =>
        (
          window as unknown as {
            sentPictures: {
              bytes: number;
              signature: number[];
              name: string;
              width: number;
            }[];
          }
        ).sentPictures,
    );
    expect(sent).toHaveLength(1);
    expect(sent[0].signature).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(sent[0].bytes).toBeGreaterThan(1000);
    // The whole window since 0.68.0: as wide as the window, wider than the page alone.
    const widths = await page.evaluate(() => ({
      window: document.querySelector(".shell")?.scrollWidth ?? 0,
      main: document.querySelector("main")?.scrollWidth ?? 0,
      scale: Math.min(2, Math.max(1, window.devicePixelRatio || 1)),
    }));
    expect(sent[0].width).toBe(widths.window * widths.scale);
    expect(widths.window).toBeGreaterThan(widths.main);
    expect(sent[0].name).toMatch(
      /^First Sample Home \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.\d{2}$/,
    );
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await page.getByRole("button", { name: "Close this note" }).click();
    await expect(notice).toHaveCount(0);
    await page.keyboard.press("p");
    await expect(
      page.getByRole("status").filter({ hasText: "Saved to" }),
    ).toBeVisible();
  });
});

/** Invented: a thing with a long changelog entry in its history, where the editor is. */
const boatTick = {
  id: "cs:Sample.Boat.Tick",
  name: "Boat.Tick",
  kind: "method",
  language: "csharp",
  file: "src/Sample/Boat.cs",
  line: 12,
  end: 20,
  owner: null,
  external: false,
  assembly: null,
  exact: true,
  connections: 0,
};
const answered = (data: unknown) => ({
  result: { ok: true, refusal: null, data },
});
const longHistory = {
  "connections:summary": answered({
    readers: [
      {
        language: "C#",
        how: "exact, from 1 built assembly",
        nodes: 120,
        edges: 400,
      },
    ],
    seconds: 1.2,
  }),
  "connections:find": answered({ things: [boatTick] }),
  "connections:around": answered({ centre: boatTick, groups: [] }),
  "connections:flow": answered({
    centre: boatTick.id,
    columns: [{ step: 0, nodes: [boatTick] }],
    edges: [],
  }),
  "connections:history": answered({
    node: boatTick.id,
    file: boatTick.file,
    lines: [12, 20],
    more: false,
    commits: [
      {
        hash: "401c6a93aa11bb22cc33dd44ee55ff6677889900",
        time: "2026-11-18T09:07:00+00:00",
        subject: "Boats 0.2.0: boats tick faster",
        entries: [
          {
            changelog: "CHANGELOG.md",
            product: "A Sample Mod With Rather a Long Name",
            text: "**Faster ticks.** Boats tick twice as often, and each harbour counts them once a day rather than at every tick, so a long list of boats costs no more than a short one did before.",
          },
        ],
      },
    ],
  }),
  patch_targets: {
    result: {
      available: true,
      data: { updates: true, updatesNote: null, targets: [] },
    },
  },
  updates: {
    result: {
      available: true,
      ok: true,
      refusal: null,
      report: null,
      data: { files: [] },
    },
  },
  watch_editors: {
    result: {
      editor: "vscode",
      at: "",
      seq: 1,
      repository: "first-mods",
      game: "first",
      file: boatTick.file,
      line: 14,
      column: 1,
      thing: { id: boatTick.id, name: boatTick.name, kind: boatTick.kind },
    },
  },
};

/** How many of the history's buttons reach past their panel, or hold words that do. */
async function pastThePanel(page: Page) {
  return page.locator(".history button").evaluateAll(
    (buttons) =>
      buttons.filter((button) => {
        const panel = button.closest(".history")!.getBoundingClientRect();
        return (
          button.getBoundingClientRect().right > panel.right ||
          button.scrollWidth > button.clientWidth
        );
      }).length,
  );
}

// 0.215.1: held to one line for the picture, a long changelog entry made it half as wide again as the window.
for (const size of [100, 200]) {
  test(`Long changelog entries wrap in the panel, on the Code map and in the picture, at ${size} % text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1000 });
    await page.addInitScript(
      (kept) => localStorage.setItem("companion.theme.text-size", kept),
      String(size),
    );
    await open(page, longHistory);
    await page.getByRole("button", { name: "Code map", exact: true }).click();
    await page
      .getByLabel("Search for a name (use * for any letters)")
      .fill("*Tick*");
    const main = page.locator("main");
    await main.getByRole("button", { name: "Search", exact: true }).click();
    await main
      .getByRole("button", { name: /Boat\.Tick/ })
      .first()
      .click();
    await main.getByRole("button", { name: "Show its history" }).click();
    await expect(main.locator(".entry")).toHaveCount(1);
    await expect(page.locator(".inspector .entry")).toHaveCount(1);
    expect(await pastThePanel(page)).toBe(0);

    await page.getByRole("button", { name: "Save a picture" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Saved to" }),
    ).toBeVisible();
    const width = await page.evaluate(
      () =>
        (window as unknown as { sentPictures: { width: number }[] })
          .sentPictures[0].width,
    );
    expect(width).toBe(1920);
    // The window is as it was once the picture is taken.
    expect(await pastThePanel(page)).toBe(0);
  });
}

// 0.218.0 (phobos-rimworld's slice cg-s3): the panel on the right stays in view, scrolls by itself and makes no page longer.
for (const { size, width } of [
  { size: 100, width: 1440 },
  { size: 200, width: 2200 },
]) {
  test(`The panel on the right stays in view, scrolls with the keys, and a picture holds all of it, at ${size} % text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(
      (kept) => localStorage.setItem("companion.theme.text-size", kept),
      String(size),
    );
    await open(page);
    const box = page.locator(".inspector .details");
    const measure = () =>
      page.evaluate(() => {
        const details = document.querySelector(".inspector .details")!;
        const shell = document.querySelector(".shell")!;
        const at = details.getBoundingClientRect();
        return {
          top: at.top,
          height: at.height,
          inside: details.scrollHeight,
          shell: shell.scrollHeight,
          window: window.innerHeight,
        };
      });
    const before = await measure();
    // Far more than the window holds, as a long history is.
    await page.evaluate(() => {
      const long = document.createElement("p");
      long.id = "long";
      long.style.height = "4000px";
      long.textContent = "The end of the panel";
      document.querySelector(".inspector .details > div")!.append(long);
    });
    const now = await measure();
    expect(now.inside).toBeGreaterThan(4000);
    expect(now.shell).toBe(before.shell);
    expect(now.height).toBeLessThanOrEqual(now.window);

    // It takes the keyboard, says so, and scrolls by itself.
    const named = page.getByRole("group", { name: /^Details of this page/ });
    await expect(named).toBeVisible();
    await named.focus();
    // Reaching it may bring all of it into the window, past the page's top bar; the keys then move the panel, not the page.
    const reached = await page.evaluate(() => window.scrollY);
    expect((await measure()).top).toBeGreaterThanOrEqual(0);
    await page.keyboard.press("End");
    await expect
      .poll(() => box.evaluate((one) => one.scrollTop))
      .toBeGreaterThan(3000);
    expect(await page.evaluate(() => window.scrollY)).toBe(reached);
    const axe = await new AxeBuilder({ page }).include(".inspector").analyze();
    expect(axe.violations).toEqual([]);

    // On a long page it stays in view.
    await page.evaluate(() => {
      const tall = document.createElement("div");
      tall.id = "tall";
      tall.style.height = "3000px";
      document.querySelector("main")!.append(tall);
      window.scrollTo(0, 1500);
    });
    await expect.poll(async () => (await measure()).top).toBe(0);
    expect((await measure()).height).toBe(700);
    await page.evaluate(() => document.querySelector("#tall")!.remove());

    await page.getByRole("button", { name: "Save a picture" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Saved to" }),
    ).toBeVisible();
    const heights = await page.evaluate(() =>
      (
        window as unknown as { sentPictures: { height: number }[] }
      ).sentPictures.map((one) => one.height),
    );
    expect(heights.reduce((sum, one) => sum + one, 0)).toBeGreaterThan(4000);
    // The window is as it was once the picture is taken.
    expect((await measure()).height).toBeLessThanOrEqual(700);
  });
}
