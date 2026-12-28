import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { FrameLocator, Page } from "@playwright/test";
import type { mockHost } from "./host";
import { samplePlan } from "./pluginJobs";
import { FRAMES, openWithPluginPage } from "./pluginPages";

/**
 * The page of D'thorga Art and Sound (0.143.0): the plugin's real page, behind the Companion's real door, with what its own program
 * would answer. The program itself is tried in `own-plugins/tests`.
 */
const ID = "org.phobosdthorga.art-and-sound";
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";
const SUNBURST = "openai/gpt-image-2.6-sunburst";
const pot = {
  kind: "picture",
  id: "mods/Kettles/Pot.png",
  path: "mods/Kettles/Pot.png",
  title: "Kettles: Pot",
  width: 128,
  height: 128,
};
const repository = {
  name: "first-mods",
  wrong: "",
  allowed: true,
  program: "tools/art.py",
  makers: [
    { id: SUNBURST, title: "OpenAI, Sunburst" },
    { id: "fal/nano-banana-pro", title: "fal, Nano Banana Pro" },
  ],
  sets: [
    { id: "kettles", title: "Kettles" },
    { id: "stoves", title: "Stoves" },
  ],
  styles: [
    {
      id: "thing",
      title: "A thing in the game",
      help: "Seen from above.",
      kind: "picture",
      with: SUNBURST,
      quality: "medium",
      width: 1024,
      height: 1024,
      tries: 2,
      pixels: 128,
      before: "Seen from above: ",
      after: " No text.",
      go_by: [{ path: "mods/Kettles/Pot.png", role: "our own pot" }],
    },
    {
      id: "icon",
      title: "A button",
      kind: "picture",
      waits: "Buttons are drawn on your graphics card, which comes later.",
    },
    {
      id: "once",
      title: "A sound heard once",
      kind: "sound",
      seconds: 3,
      tries: 4,
      before: "",
      after: ", {seconds} seconds",
    },
  ],
  places: [
    pot,
    {
      kind: "sound",
      id: "Whistle",
      path: "mods/Kettles/Whistle.ogg",
      title: "Whistle: the kettle whistling",
    },
  ],
  ready: [
    {
      id: "lid",
      kind: "picture",
      title: "The copper lid",
      label: "Try 2",
      words: "The rounder one",
      can: true,
      why_not: "",
      goes: "mods/Kettles/Lid.png",
      files: ["mods/Kettles/Lid.png"],
      shown: PIXEL,
    },
    {
      id: "van",
      kind: "picture",
      title: "The van",
      label: "Try 1",
      words: "",
      can: false,
      why_not:
        "Its sides are made together, so a session must put this one in.",
      goes: "",
      files: [],
      shown: PIXEL,
    },
  ],
  waiting: [
    {
      key: "requests/kettle.json#kettle",
      name: "kettle",
      title: "The kettle",
      why: "The stove has nothing to boil water in.",
      why_not: "",
      kind: "picture",
      with: SUNBURST,
      quality: "medium",
      prompt: "A copper kettle.",
      tries: 2,
      seconds: null,
      go_by: [],
      goes: "mods/Kettles/Kettle.png",
      replaces: false,
    },
  ],
};
const made = [
  {
    repository: "first-mods",
    pick: "lid",
    name: "lid",
    title: "The copper lid",
    kind: "picture",
    round: 2,
    when: "2026-12-04T20:15",
    tries: 2,
    ask: {
      title: "The copper lid",
      kind: "picture",
      with: SUNBURST,
      quality: "high",
      prompt: "A copper lid.",
      tries: 2,
      seconds: 3,
      go_by: [],
    },
  },
];
const bench = (one: object) => ({
  result: {
    report: null,
    data: { repositories: [one], made, drafts: [] },
  },
});

const answers: Parameters<typeof mockHost>[1] = {
  installed_plugins: {
    result: {
      keys: true,
      problem: null,
      plugins: [
        {
          id: ID,
          name: "D'thorga Art and Sound",
          card: {
            id: ID,
            name: "D'thorga Art and Sound",
            author: "House D'thorga",
            version: "1.0.0",
            summary: "Pictures and sounds for your mods.",
            signed_by: "House D'thorga",
            vouched_by: null,
            own_risk: false,
            themes: [],
            charts: [],
            languages: [],
            games: [],
            guide: 1,
            pages: ["Art and sound"],
            jobs: ["Have it made"],
            home: true,
            atlas: false,
            settings: 0,
            itself: true,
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
          pages: [{ name: "bench", title: "Art and sound", game: null }],
          jobs: [],
          withdrawn: false,
          newer: null,
          updated: null,
          settings: [],
          itself: null,
          home: [
            {
              title: "Your pick can go in the mod",
              text: "first-mods: The copper lid",
              attention: false,
              time: 1_796_000_000,
              game: null,
              command: `${ID}/art`,
              report: "ready",
              listed: true,
              page: "bench",
            },
          ],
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
      title: "Art and sound",
    },
  },
  close_plugin_page: { result: null },
  "ask_for_plugin_page:bench": bench(repository),
  "ask_for_plugin_page:picture": {
    result: { report: null, data: { shown: PIXEL } },
  },
  "ask_for_plugin_page:keep": {
    result: {
      report: null,
      data: {
        drafts: [
          {
            repository: "first-mods",
            ask: {
              title: "A tin mug",
              kind: "picture",
              style: "thing",
              words: "a dented mug",
              with: SUNBURST,
              quality: "low",
              seconds: 3,
              tries: 1,
              set: "stoves",
              go_by: [],
              prompt: "Seen from above: a dented mug",
            },
          },
        ],
      },
    },
  },
  plan_for_plugin_page: {
    result: samplePlan({ plugin: ID, title: "Have it made" }),
  },
  answer_plugin_plan: { result: [] },
};

type Planned = { job: string; input: Record<string, unknown> };

async function open(
  page: Page,
  more: Parameters<typeof mockHost>[1] = {},
): Promise<FrameLocator> {
  await openWithPluginPage(page, "own-plugins/art-and-sound/pages", {
    ...answers,
    ...more,
  });
  // Keeps what the page has planned, so a test reads exactly what would be asked.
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
    .getByRole("button", { name: "Art and sound", exact: true })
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

/** Says no to the plan that is shown, so the page is free again, and gives what was planned. */
async function planned(page: Page, frame: FrameLocator): Promise<Planned> {
  await page.getByRole("button", { name: "No, do nothing" }).click();
  await expect(frame.getByRole("status")).toContainText("You said no");
  return page.evaluate(
    () => (window as unknown as { plans: Planned[] }).plans.at(-1) as Planned,
  );
}

test.describe("The art and sound plugin's page", () => {
  test("shows what is ready, what waits and what was made, and has each planned", async ({
    page,
  }) => {
    const frame = await open(page);
    const plan = frame.getByRole("button", { name: "Plan it…", exact: true });
    await expect(frame.getByRole("status")).toContainText(
      "1 pick is ready to go in, and 1 request waits to be made.",
    );
    await expect(frame.locator("#ready")).toContainText(
      "You picked Try 2: “The rounder one”.",
    );
    await expect(frame.locator("#ready")).toContainText(
      "Its sides are made together",
    );
    await audit(page);
    await page.screenshot({
      path: "artifacts/art-and-sound.png",
      fullPage: true,
    });

    await frame
      .getByRole("button", { name: "Put it in: The copper lid…" })
      .click();
    expect(await planned(page, frame)).toMatchObject({
      job: "put-in",
      input: { repository: "first-mods", ids: ["lid"] },
    });

    await frame.getByRole("button", { name: "Plan it: The kettle…" }).click();
    expect(await planned(page, frame)).toMatchObject({
      job: "make",
      input: {
        ask: {
          key: "requests/kettle.json#kettle",
          prompt: "A copper kettle.",
          tries: 2,
        },
      },
    });

    await frame
      .getByRole("button", { name: "Change it first: The kettle" })
      .click();
    await expect(
      frame.getByRole("heading", { name: "Change it first" }),
    ).toBeFocused();
    await frame.getByLabel("Change any of it here").fill("A taller kettle.");
    await audit(page);
    await plan.click();
    expect((await planned(page, frame)).input.ask).toMatchObject({
      key: "requests/kettle.json#kettle",
      prompt: "A taller kettle.",
    });

    await frame
      .getByRole("button", { name: "Ask again for The copper lid" })
      .click();
    await expect(frame.locator("#own")).toContainText(
      "It was asked again once already",
    );
    await frame
      .getByLabel("What was wrong with the last ones")
      .fill("The knob is missing.");
    await audit(page);
    await plan.click();
    const again = (await planned(page, frame)).input.ask as { prompt: string };
    expect(again).toMatchObject({ again: "lid", quality: "high" });
    expect(again.prompt).toMatch(
      /^A copper lid\.\n\nThis is another try\. .* The knob is missing\.$/s,
    );
  });

  test("puts your own words into the style's, says what is missing, and sends what it shows", async ({
    page,
  }) => {
    const frame = await open(page);
    const plan = frame.getByRole("button", { name: "Plan it…", exact: true });
    const said = frame.getByRole("status");
    await plan.click();
    await expect(said).toContainText("Say what it is called.");
    await expect(frame.getByLabel("What it is called")).toBeFocused();
    await frame.getByLabel("What it is called").fill("A tin mug");
    await plan.click();
    await expect(said).toContainText("Say what it is, in your words.");
    await frame
      .getByLabel("What it looks like, in your words")
      .fill("a dented mug");
    await frame.getByText("The whole request, as it would be sent").click();
    await expect(frame.getByLabel("Change any of it here")).toHaveValue(
      "Seen from above: a dented mug\n\nImage 1 is our own pot. No text.",
    );
    await frame.getByLabel("Which mod it is for").selectOption("Stoves");
    await audit(page);
    await page.screenshot({
      path: "artifacts/art-and-sound-own.png",
      fullPage: true,
    });
    await plan.click();
    expect((await planned(page, frame)).input.ask).toMatchObject({
      title: "A tin mug",
      kind: "picture",
      with: SUNBURST,
      tries: 2,
      pixels: 128,
      set: "stoves",
      go_by: [{ path: "mods/Kettles/Pot.png", role: "our own pot" }],
    });

    // In place of one that is there: it is shown, and may be sent to go by.
    await frame.getByLabel("In place of one that is there").check();
    await plan.click();
    await expect(said).toContainText("Choose the one it goes in place of");
    await frame
      .getByLabel("Type part of its name, then choose it")
      .fill("Kettles: Pot");
    await expect(frame.locator("#place-picture")).toBeVisible();
    await frame.getByLabel("Send the one that is there too").check();
    await audit(page);
    await plan.click();
    const { ask } = (await planned(page, frame)).input as {
      ask: { place: string; go_by: unknown[]; set?: string };
    };
    expect([ask.place, ask.go_by.length, ask.set]).toEqual([
      pot.id,
      2,
      undefined,
    ]);
  });

  test("sets how many to make when it is planned, and queues several to be made one after the other", async ({
    page,
  }) => {
    const kettle = repository.waiting[0];
    const queued = [
      {
        id: "q1",
        repository: "first-mods",
        ask: { ...kettle, tries: 3 },
        added: "2026-12-17T10:00",
      },
      {
        id: "q2",
        repository: "first-mods",
        ask: {
          title: "Steam",
          kind: "sound",
          seconds: 2,
          tries: 4,
          prompt: "a soft hiss",
          go_by: [],
        },
        added: "2026-12-17T10:01",
      },
    ];
    const frame = await open(page, {
      "ask_for_plugin_page:queue": {
        result: { report: null, data: { queue: queued } },
      },
    });
    const tries = frame.getByLabel("How many of The kettle to choose from");
    await tries.first().fill("5");
    await frame.getByRole("button", { name: "Plan it: The kettle…" }).click();
    expect((await planned(page, frame)).input.ask).toMatchObject({
      key: kettle.key,
      tries: 5,
    });

    await frame
      .getByRole("button", { name: "Add to the queue: The kettle" })
      .click();
    await expect(frame.getByRole("status")).toContainText(
      "Added. 1 waits in the queue.",
    );
    const queue = frame.locator("#queue");
    await expect(queue).toContainText("1. The kettle: pictures, by OpenAI");
    await expect(queue).toContainText("2. Steam: sounds of 2 seconds");
    await expect(
      frame.getByRole("button", { name: "Make Steam sooner" }),
    ).toBeVisible();
    await audit(page);
    await page.screenshot({
      path: "artifacts/art-and-sound-queue.png",
      fullPage: true,
    });
    await frame
      .getByRole("button", { name: "Add to the queue: The kettle" })
      .click();
    await expect(frame.getByRole("status")).toContainText(
      "The kettle is in the queue already.",
    );

    await frame.getByRole("button", { name: "Plan all 2…" }).click();
    const { input } = await planned(page, frame);
    expect(input).toMatchObject({
      repository: "first-mods",
      asks: [
        { key: kettle.key, tries: 3, queued: "q1" },
        { title: "Steam", tries: 4, queued: "q2" },
      ],
    });
  });

  test("makes a sound on this computer, and says what must wait", async ({
    page,
  }) => {
    const frame = await open(page);
    await frame.getByLabel("A button").check();
    await expect(frame.locator("#style-waits")).toContainText("comes later");
    await expect(frame.locator("#asking")).toBeHidden();
    await frame.getByLabel("A sound heard once").check();
    await expect(frame.getByLabel("Who draws it")).toBeHidden();
    await frame.getByLabel("What it is called").fill("Steam");
    await frame
      .getByLabel("What it sounds like, in your words")
      .fill("a soft hiss");
    await frame.getByLabel("Seconds").fill("2.5");
    await audit(page);
    await frame.getByRole("button", { name: "Plan it…", exact: true }).click();
    expect((await planned(page, frame)).input.ask).toMatchObject({
      kind: "sound",
      seconds: 2.5,
      tries: 4,
      prompt: "a soft hiss, 2.5 seconds",
      go_by: [],
    });
  });

  test("keeps words for later and goes on with them", async ({ page }) => {
    const frame = await open(page);
    await frame.getByLabel("What it is called").fill("A tin mug");
    await frame.getByRole("button", { name: "Keep it for later" }).click();
    await expect(frame.getByRole("status")).toContainText("Kept.");
    await frame
      .getByRole("button", { name: "Go on with it: A tin mug" })
      .click();
    await expect(frame.getByLabel("What it is called")).toHaveValue(
      "A tin mug",
    );
    await expect(
      frame.getByLabel("What it looks like, in your words"),
    ).toHaveValue("a dented mug");
    await expect(frame.getByLabel("Which mod it is for")).toHaveValue("stoves");
    await audit(page);
  });

  test("asks before a repository's own program runs", async ({ page }) => {
    const frame = await open(page, {
      "ask_for_plugin_page:bench": bench({ ...repository, allowed: false }),
      "ask_for_plugin_page:allow": {
        failure: { code: "plugin", detail: "Its program is another one now." },
      },
    });
    await expect(frame.locator("#allow")).toContainText(
      "first-mods has an art program of its own: tools/art.py",
    );
    await expect(frame.locator("#bench")).toBeHidden();
    await audit(page);
    await frame.getByRole("button", { name: "Let it run" }).click();
    await expect(frame.getByRole("status")).toContainText(
      "Its program is another one now.",
    );
  });

  test("is opened from its note on Home", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Home", exact: true }).click();
    await expect(page.locator("main")).toContainText(
      "first-mods: The copper lid",
    );
    await audit(page);
    await page
      .getByRole("button", { name: "Open its page: Art and sound" })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Art and sound" }),
    ).toBeVisible();
    await expect(
      page.frameLocator("iframe").getByRole("heading", {
        name: "Ready to go in",
      }),
    ).toBeVisible();
  });

  test("says when no repository says how its art is made", async ({ page }) => {
    const frame = await open(page, {
      "ask_for_plugin_page:bench": {
        result: {
          report: null,
          data: { repositories: [], made: [], drafts: [] },
        },
      },
    });
    await expect(frame.getByRole("status")).toContainText("config/art.json");
    await audit(page);
  });
});
