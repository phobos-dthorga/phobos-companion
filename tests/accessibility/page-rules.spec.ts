import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";

/**
 * The page rules (AGENTS.md; phobos-rimworld's slice sp-s2.1), on the real pages kept alive side by side by tests/kept, more
 * of them than the program itself keeps: while a page is hidden its place holds still, it runs nothing, nobody finds it, and it says when
 * it holds something that would be lost.
 */
const KEPT = "http://127.0.0.1:4174/tests/kept/";

type Kept = {
  open: (page: string, focus?: Record<string, string>) => Promise<void>;
  back: () => void;
  setFocus: (focus: Record<string, string>) => void;
  here: () => { page: string; focus: Record<string, string> };
  offered: () => string[];
  holding: (page: string) => boolean;
  pages: () => string[];
};
type Watched = {
  clocks: Map<unknown, string>;
  listeners: { on: string; type: string; run: unknown }[];
  asked: string[];
};
declare global {
  interface Window {
    kept: Kept;
    watched: Watched;
    left: Element | null;
  }
}

// Software WebGL, so the globe draws in a headless browser.
test.use({
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});

/** Counts every clock, every listener on the window or the document, and every request to the host. */
async function start(page: Page, answers: Record<string, Answer> = {}) {
  await page.addInitScript(() => {
    const watched: Watched = { clocks: new Map(), listeners: [], asked: [] };
    window.watched = watched;
    const set = window.setInterval.bind(window);
    const clear = window.clearInterval.bind(window);
    window.setInterval = ((run: TimerHandler, ms?: number) => {
      const timer = set(run, ms);
      watched.clocks.set(timer, `${ms}`);
      return timer;
    }) as typeof window.setInterval;
    window.clearInterval = (timer) => {
      watched.clocks.delete(timer);
      clear(timer);
    };
    for (const [on, target] of [
      ["window", window],
      ["document", document],
    ] as const) {
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      target.addEventListener = (
        type: string,
        run: EventListener,
        how?: AddEventListenerOptions,
      ) => {
        watched.listeners.push({ on, type, run });
        add(type, run, how);
      };
      target.removeEventListener = (
        type: string,
        run: EventListener,
        how?: EventListenerOptions,
      ) => {
        const at = watched.listeners.findIndex(
          (one) => one.on === on && one.type === type && one.run === run,
        );
        if (at >= 0) watched.listeners.splice(at, 1);
        remove(type, run, how);
      };
    }
  });
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    ...answers,
  });
  await page.addInitScript(() => {
    const host = (
      window as unknown as {
        __TAURI_INTERNALS__: {
          invoke: (command: string, args?: unknown) => unknown;
        };
      }
    ).__TAURI_INTERNALS__;
    const invoke = host.invoke;
    host.invoke = (command, args) => {
      window.watched.asked.push(command);
      return invoke(command, args);
    };
  });
  await page.goto(KEPT);
  await page.locator("body[data-ready]").waitFor({ state: "attached" });
}

const open = (page: Page, name: string, focus: Record<string, string> = {}) =>
  page.evaluate(([to, at]) => window.kept.open(to, at), [name, focus] as const);

const running = (page: Page) =>
  page.evaluate(() => ({
    clocks: [...window.watched.clocks.values()].sort(),
    // The browser's own events for the page's parts are Svelte's, one each for the whole window.
    listeners: window.watched.listeners
      .filter((one) =>
        [
          "focus",
          "blur",
          "keydown",
          "keyup",
          "mouseup",
          "resize",
          "message",
        ].includes(one.type),
      )
      .map((one) => `${one.on} ${one.type}`)
      .filter((one) => !one.startsWith("document"))
      .sort(),
    keys: window.kept.offered(),
  }));

const memory = (state: "running" | "ended"): Answer => ({
  result: {
    available: true,
    report: null,
    data: {
      state,
      watch: "20261203-101500",
      most_mark: 200,
      kept: [],
      label: "row 12",
      started: 1764720900,
      minutes: 10,
      every: 5,
      seconds: 600,
      elapsed: 60,
      counters: true,
      reason: null,
      samples: 12,
      marks: [],
      saves: [],
      latest: null,
    },
    command_line: "python -m phobos_modkit sample-perf watch-status",
  },
});

test("a hidden page runs nothing and is not in the document, whichever page it is", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const wrong: string[] = [];
  page.on("pageerror", (error) => wrong.push(error.message));
  await start(page);
  const before = await running(page);
  const names = await page.evaluate(() => window.kept.pages());
  expect(names.length).toBeGreaterThan(25);
  for (const name of names) {
    // Plugins' pages are not kept at first (the owner's card sp-kept-plugin-pages); Home's stands empty here.
    if (name === "plugin" || name === "where") continue;
    await open(page, name);
    const own = page.locator(`[data-page="${name}"]`);
    await expect(own.locator("h1").first(), name).toBeVisible();
    const heading = await own.locator("h1").first().textContent();
    await open(page, "home");
    await expect(own, name).toHaveCount(0);
    await expect.poll(() => running(page), name).toEqual(before);
    await open(page, name);
    await expect(own.locator("h1").first(), name).toHaveText(heading ?? "");
    await open(page, "home");
  }
  expect(wrong).toEqual([]);
});

test("a hidden page's place holds still while the page in front moves", async ({
  page,
}) => {
  await start(page);
  await open(page, "guide", { entry: "page-mods" });
  const title = page.locator("#guide-entry-title");
  await expect(title).toBeVisible();
  const mods = await title.textContent();
  await page.evaluate(() => {
    window.left = document.querySelector('[data-page="guide"]');
  });
  await open(page, "home");
  await page.evaluate(() => window.kept.setFocus({ entry: "page-logs" }));
  await page.waitForTimeout(200);
  expect(
    await page.evaluate(
      () => window.left?.querySelector("#guide-entry-title")?.textContent,
    ),
  ).toBe(mods);
  await page.evaluate(() => window.kept.back());
  await expect(title).toHaveText(mods ?? "");
});

test("a watched game is asked about only while its page is shown, and at once on return", async ({
  page,
}) => {
  await start(page, {
    memory_status: memory("running"),
    memory_report: {
      result: { available: true, report: null, data: null, command_line: "" },
    },
  });
  const asked = (command: string) =>
    page.evaluate(
      (wanted) => window.watched.asked.filter((one) => one === wanted).length,
      command,
    );
  const before = (await running(page)).clocks;
  await open(page, "memory");
  await expect
    .poll(() => running(page).then((now) => now.clocks.length))
    .toBeGreaterThan(before.length);
  expect((await running(page)).keys).toContain("memory.stop");
  await open(page, "home");
  await expect.poll(async () => (await running(page)).clocks).toEqual(before);
  expect((await running(page)).keys).not.toContain("memory.stop");
  const then = await asked("memory_status");
  await page.waitForTimeout(6000);
  expect(await asked("memory_status")).toBe(then);
  await open(page, "memory");
  await expect
    .poll(() => asked("memory_status"), { timeout: 1500 })
    .toBe(then + 1);
});

test("a page says when it holds words not kept yet", async ({ page }) => {
  await start(page, { memory_status: memory("running") });
  const holds = () => page.evaluate(() => window.kept.holding("memory"));
  await open(page, "memory");
  const mark = page.locator('[data-page="memory"] input[type="text"]').first();
  await expect(mark).toBeVisible();
  expect(await holds()).toBe(false);
  await mark.fill("the raid begins");
  await expect.poll(holds).toBe(true);
  await open(page, "home");
  expect(await holds()).toBe(true);
  await open(page, "memory");
  await expect(mark).toHaveValue("the raid begins");
  await mark.fill("");
  await expect.poll(holds).toBe(false);
});

test("a dialog open on a page goes with it, and opens again over it", async ({
  page,
}) => {
  await start(page, { settings_list: { result: { settings: [] } } });
  await open(page, "settings", { tab: "look" });
  await page.getByRole("button", { name: "Keyboard shortcuts" }).click();
  await expect(page.locator("dialog:modal")).toHaveCount(1);
  await open(page, "home");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.evaluate(() => window.kept.back());
  await expect(page.locator("dialog:modal")).toHaveCount(1);
});

test("a box scrolled on a page is where it was when the page returns", async ({
  page,
}) => {
  await start(page);
  await open(page, "about");
  await page.locator('[data-page="about"]').evaluate((own) => {
    const box = document.createElement("div");
    box.id = "long";
    box.style.cssText = "height:100px;overflow:auto";
    box.innerHTML = '<div style="height:2000px"></div>';
    own.append(box);
    box.scrollTop = 700;
  });
  await open(page, "home");
  await expect(page.locator("#long")).toHaveCount(0);
  await open(page, "about");
  expect(await page.locator("#long").evaluate((box) => box.scrollTop)).toBe(
    700,
  );
});

test("the globe is given up with its page, and drawn again as it was left", async ({
  page,
}) => {
  const report = JSON.parse(
    readFileSync(
      new URL("./example-atlas-report.json", import.meta.url),
      "utf-8",
    ),
  );
  const wrong: string[] = [];
  page.on("pageerror", (error) => wrong.push(error.message));
  await start(page, {
    report_catalogue: {
      result: [
        {
          command: "sample-save",
          report: "atlas",
          question: "What does my world look like?",
          surface: "globe",
        },
      ],
    },
    run_report: { result: { report, command_line: "" } },
  });
  await open(page, "atlas");
  const labels = page.locator(".globe .labels");
  const drawn = async () => {
    await expect(page.locator(".globe .surface canvas")).toBeVisible();
    await expect(page.getByText("Drawing the planet…")).toHaveCount(0);
  };
  await drawn();
  await page.getByRole("application").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("+");
  await page.waitForTimeout(500);
  const seen = await labels.innerHTML();
  await page.evaluate(() => {
    window.left = document.querySelector('[data-page="atlas"]');
  });
  await open(page, "home");
  await expect
    .poll(() =>
      page.evaluate(
        () => window.left?.querySelectorAll(".surface canvas").length,
      ),
    )
    .toBe(0);
  await open(page, "atlas");
  await drawn();
  await expect.poll(() => labels.innerHTML()).toBe(seen);
  expect(wrong).toEqual([]);
});
