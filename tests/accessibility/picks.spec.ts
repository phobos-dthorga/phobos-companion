import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  healthyKit,
  mockHost,
  SAMPLE_PNG,
  sampleHome,
  toneWav,
  useInstalledPolicy,
} from "./host";

import { sampleJob, sampleUnoffered } from "./pluginJobs";
import { comeBack, halfWritten, remembers } from "./remembering";

/** Made-up picks (0.55.0): two pictures with their tries, as an art tool would offer them. */
function pick(id: string, title: string, tries: string[]) {
  return {
    id,
    title,
    kind: "picture",
    inUse: `C:/repo/mods/Sample/Textures/${id}.png`,
    inUseThere: true,
    tries: tries.map((n) => ({
      id: n,
      label: `Try ${n}`,
      path: `K:/art/cards/${id}/export/${id}-${n}.png`,
      note: "0 loose specks",
      there: true,
    })),
    context: "A redraw: the old one's spout was hidden.",
    from: "assets/sample/requests/redraw.json",
    asked: "2026-11-23",
    answer: null,
  };
}

const list = {
  waiting: 2,
  repositories: [
    {
      repository: "first-mods",
      root: "C:/repo",
      grounds: [{ name: "Soil", colour: "#5C4C3A" }],
      picks: [
        pick("billy-kettle", "The billy kettle", ["3", "4"]),
        pick("tent-lamp", "The tent lamp", ["1", "2"]),
      ],
    },
  ],
};

async function open(page: Page) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    picks_list: { result: list },
    viewable_file: { result: SAMPLE_PNG },
    answer_pick: { result: { ok: true, refusal: null } },
  });
  await page.goto("/");
}

test("what stands beside a try is shown and played with it", async ({
  page,
}) => {
  const sound = pick("kettle-sings", "The kettle singing", ["1", "2"]);
  const beside = (n: string) => [
    {
      label: "Highs moved down",
      path: `K:/art/kettle-${n}.lowered.wav`,
      there: true,
    },
    { label: "Its picture", path: `K:/art/kettle-${n}.png`, there: true },
    {
      label: "Played twice",
      path: `K:/art/kettle-${n}.twice.png`,
      there: false,
    },
  ];
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    picks_list: {
      result: {
        waiting: 1,
        repositories: [
          {
            ...list.repositories[0],
            picks: [
              {
                ...sound,
                kind: "sound",
                inUse: null,
                inUseThere: false,
                tries: sound.tries.map((found) => ({
                  ...found,
                  path: `K:/art/kettle-${found.id}.wav`,
                  also: beside(found.id),
                })),
              },
            ],
          },
        ],
      },
    },
    viewable_file: { result: SAMPLE_PNG },
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Go to Picks" }).click();
  const first = page.getByRole("region", { name: "Beside Try 1" });
  await expect(first.getByLabel("Highs moved down of Try 1")).toBeVisible();
  await expect(
    first.getByRole("img", { name: "Its picture of Try 1" }),
  ).toBeVisible();
  await expect(first).toContainText("never go into the game");
  await page
    .getByRole("button", { name: /^Try 2/ })
    .first()
    .click();
  await expect(
    page
      .getByRole("region", { name: "Beside Try 2" })
      .getByRole("img", { name: "Its picture of Try 2" }),
  ).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("what a job made and could not offer is shown with why, until it is seen", async ({
  page,
}) => {
  const missed = sampleJob({ unoffered: [sampleUnoffered()], tell: true });
  const failed = sampleJob({
    id: "e".repeat(32),
    title: "Have it made",
    how: "failed",
    why: "the paint ran out",
    files: [],
    picks: [],
    said: [],
    undo: false,
    answers: "pictures",
    unoffered: [
      sampleUnoffered({
        id: "",
        title: "Have it made",
        why: "the paint ran out",
        tries: [{ label: "kettle-1.png", path: "C:/Sample/kettle-1.png" }],
      }),
    ],
    tell: true,
  });
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    picks_list: {
      result: { waiting: 0, repositories: [], settledByItself: [] },
    },
    plugin_jobs: { result: [missed, failed] },
    viewable_file: { result: SAMPLE_PNG },
    show_unoffered: {
      failure: { code: "plugin", detail: "that file is not there any more" },
    },
    seen_unoffered: { result: [{ ...missed, tell: false }, failed] },
  });
  await page.goto("/");
  // Told of on Home too, though no pick waits.
  await expect(page.locator("body")).toContainText(
    "2 things made for you to pick from could not be offered.",
  );
  await page.getByRole("button", { name: "Go to Picks" }).click();
  const told = page.getByRole("region", {
    name: "Not offered for you to pick",
  });
  for (const words of [
    "Which cloud?",
    "Why: the place it would go, Textures/Clouds: what is there is a folder",
    "It failed, and nothing was put in your repositories.",
    "Why: the paint ran out",
  ])
    await expect(told).toContainText(words);
  for (const name of ["Tall", "Flat", "kettle-1.png"])
    await expect(told.getByRole("img", { name })).toBeVisible();
  const audited = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(audited.violations).toEqual([]);
  await page.screenshot({ path: "artifacts/picks-unoffered.png" });

  await told
    .getByRole("button", { name: "Show \u201cTall\u201d in its" })
    .click();
  await expect(
    page.getByText(
      "The folder could not be opened: that file is not there any more",
    ),
  ).toBeFocused();
  await told
    .getByRole("button", { name: "Got it: \u201cDraw the rain\u201d" })
    .click();
  const said = page.getByText("You won\u2019t be told of");
  await expect(said).toBeFocused();
  await expect(told).not.toContainText("Which cloud?");
  await expect(told).toContainText("the paint ran out");
});

test.describe("a picture of the Picks page", () => {
  async function saveUnder(page: Page, change?: (csp: string) => string) {
    await useInstalledPolicy(page, change);
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      picks_list: { result: list },
      viewable_file: { result: SAMPLE_PNG },
      save_picture: { result: "C:/Pictures/Picks.png" },
      show_picture: { result: null },
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Go to Picks" }).click();
    await expect(
      page.getByRole("img", { name: "The picture, Try 3" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save a picture" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Saved to" }),
    ).toBeVisible({ timeout: 20_000 });
  }

  test("is made under the installed program's security policy, its tries' pictures in it", async ({
    page,
  }) => {
    // The owner's report of 23 Nov 2026: "The picture could not be made: [object Event]". The tries are shown from blob:
    // addresses, which the policy let the page show but not read back, so the picture had nothing to copy.
    await saveUnder(page);
  });

  test("is still made when a picture on the page cannot be read, a crossed box in its place", async ({
    page,
  }) => {
    await saveUnder(page, (csp) =>
      csp.replace("connect-src 'self' blob:", "connect-src 'self'"),
    );
  });
});

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Picks page, ${name}`, () => {
    test.use({ viewport });

    test("Home says how many wait, and the page shows a pick's tries against the one in use", async ({
      page,
    }) => {
      await open(page);
      await expect(
        page.getByText("2 pictures and sounds wait for your pick."),
      ).toBeVisible();
      await page.getByRole("button", { name: "Go to Picks" }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Pictures and sounds to pick from",
      );
      await expect(
        page.getByRole("heading", { level: 2, name: "The billy kettle" }),
      ).toBeVisible();
      await expect(
        page.getByRole("img", { name: "The picture, In use now" }),
      ).toBeVisible();
      await expect(
        page.getByRole("img", { name: "The picture, Try 3" }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Soil" })).toBeVisible();
      await audit(page);
    });

    test("J steps through the tries, a press keeps the pick, and the next waiting pick opens", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+P");
      await expect(
        page.getByRole("heading", { level: 2, name: "The billy kettle" }),
      ).toBeVisible();
      await page.keyboard.press("j");
      await expect(
        page.getByRole("button", { name: /^Try 4/ }),
      ).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "Pick Try 4" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: "Kept: Try 4" }),
      ).toContainText("Kept: Try 4 for The billy kettle.");
      await expect(
        page.getByRole("heading", { level: 2, name: "The tent lamp" }),
      ).toBeVisible();
      await page.keyboard.press("Shift+K");
      await expect(
        page.getByRole("heading", { level: 2, name: "The billy kettle" }),
      ).toBeVisible();
      // 0.69.2: opened by hand, another pick no longer shows the last "Kept" line (the owner's screen note of 23 Nov 2026).
      await expect(
        page.getByRole("status").filter({ hasText: "Kept:" }),
      ).toHaveCount(0);
    });
    test("your words stay with a pick when you look at another, and go with it from the keyboard (0.76.1)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+P");
      await expect(
        page.getByRole("heading", { level: 2, name: "The billy kettle" }),
      ).toBeVisible();
      await page
        .getByRole("textbox", { name: /Anything to add/ })
        .fill("Both, with different specs");
      // Out of the box, so the page's keys work again; to the other pick and back.
      await page
        .getByRole("heading", { level: 2, name: "The billy kettle" })
        .click();
      await page.keyboard.press("Shift+J");
      await expect(
        page.getByRole("heading", { level: 2, name: "The tent lamp" }),
      ).toBeVisible();
      await expect(
        page.getByRole("textbox", { name: /Anything to add/ }),
      ).toHaveValue("");
      await page.keyboard.press("Shift+K");
      await expect(
        page.getByRole("textbox", { name: /Anything to add/ }),
      ).toHaveValue("Both, with different specs");
      // The keyboard's pick sends the words, as the button does; they used to be dropped.
      await page.keyboard.press("Control+Enter");
      await expect(
        page.getByRole("status").filter({ hasText: "Kept: Try 3" }),
      ).toContainText(
        "Your words were kept with it: “Both, with different specs”",
      );
    });
    test("several tries are chosen with A, put in order, given a meaning and kept together (0.203.0)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+P");
      await expect(
        page.getByRole("heading", { level: 2, name: "The billy kettle" }),
      ).toBeVisible();
      await page.keyboard.press("a");
      await page.keyboard.press("j");
      await page
        .getByRole("button", { name: "Add Try 4 to your choices" })
        .click();
      const choices = page.getByRole("region", {
        name: "Your choices, best first",
      });
      await expect(choices.getByRole("listitem")).toHaveText([
        /Choice 1\s*Try 3/,
        /Choice 2\s*Try 4/,
      ]);
      await choices.getByRole("button", { name: "Move Try 4 up" }).click();
      await expect(choices.getByRole("listitem").first()).toContainText(
        "Try 4",
      );
      await expect(
        page.getByRole("button", {
          name: "Only the first ships; the rest guide the next tries",
        }),
      ).toHaveAttribute("aria-pressed", "true");
      await page
        .getByRole("button", {
          name: "Every one ships, as variants, in this order",
        })
        .click();
      await audit(page);
      await page
        .getByRole("button", { name: "Pick these 2, in this order" })
        .click();
      await expect(
        page.getByRole("status").filter({ hasText: "Kept:" }),
      ).toContainText(
        "Kept: Try 4, Try 3 for The billy kettle, every one to ship, in that order.",
      );
    });
    test("which sound Y plays starts again on each sound, never carried from the last (0.68.1)", async ({
      page,
    }) => {
      const sound = (id: string, title: string) => ({
        ...pick(id, title, ["81", "82"]),
        kind: "sound",
        inUse: null,
        inUseThere: false,
        tries: ["81", "82"].map((n) => ({
          id: n,
          label: `Try ${n}`,
          path: `K:/sounds/${id}/${id}-${n}.wav`,
          note: "no flags",
          there: true,
        })),
      });
      await mockHost(page, {
        home_status: { result: sampleHome() },
        kit_status: healthyKit,
        picks_list: {
          result: {
            waiting: 2,
            repositories: [
              {
                repository: "first-mods",
                root: "C:/repo",
                grounds: [],
                picks: [
                  sound("window", "The window"),
                  sound("purge", "The purge"),
                ],
              },
            ],
          },
        },
        viewable_file: { result: toneWav(440, 0.5) },
      });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.keyboard.press("Shift+P");
      await expect(
        page.getByRole("heading", { level: 2, name: "The window" }),
      ).toBeVisible();
      // Try 81 is in focus, set against Try 82: Y starts on the try in focus.
      const focusSide = page.getByRole("region", { name: "Try 81" });
      const otherSide = page.getByRole("region", { name: "Try 82" });
      await expect(
        focusSide.getByRole("button", { name: "Y plays this one" }),
      ).toBeVisible();
      await otherSide
        .getByRole("button", { name: "Have Y play this one" })
        .click();
      await expect(
        otherSide.getByRole("button", { name: "Y plays this one" }),
      ).toBeVisible();
      await page.keyboard.press("Shift+J");
      await expect(
        page.getByRole("heading", { level: 2, name: "The purge" }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("region", { name: "Try 81" })
          .getByRole("button", { name: "Y plays this one" }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("region", { name: "Try 82" })
          .getByRole("button", { name: "Have Y play this one" }),
      ).toBeVisible();
      await audit(page);
    });
    test("keeps the zoom, the ground and the marks from pick to pick, and compares one try with another (0.57.0)", async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.press("Shift+P");
      const against = page.getByRole("group", {
        name: "What the try in focus is compared with",
      });
      await against.getByRole("button", { name: "Try 4" }).click();
      await expect(
        page.getByRole("img", { name: "The picture, Try 4" }),
      ).toBeVisible();
      await expect(
        page.getByRole("img", { name: "The picture, Try 3" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "2×" }).click();
      await page.getByRole("button", { name: "Soil" }).click();
      await page
        .getByRole("button", { name: "Mark loose specks and fringes" })
        .click();
      await expect(page.getByText(/^Marked: /).first()).toBeVisible();
      await audit(page);
      await page.keyboard.press("Shift+J");
      await expect(
        page.getByRole("heading", { level: 2, name: "The tent lamp" }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "2×" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(page.getByRole("button", { name: "Soil" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(
        page.getByRole("button", { name: "Mark loose specks and fringes" }),
      ).toHaveAttribute("aria-pressed", "true");
      // 0.58.0: kept between runs too.
      await page.reload();
      // The window must be up before a key reaches it (0.199.1): a key pressed while it loads is lost on a slow machine.
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.keyboard.press("Shift+P");
      await expect(page.getByRole("button", { name: "2×" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(page.getByRole("button", { name: "Soil" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
  });
}

test.describe("Picks round two (0.96.0)", () => {
  const slotted = (id: string, title: string, tries: string[]) => ({
    ...pick(id, title, tries),
    slot: "mods/Sample/Textures/purge.png",
  });
  const roundTwo = {
    waiting: 2,
    settledByItself: ["tent-lamp"],
    repositories: [
      {
        repository: "first-mods",
        root: "C:/repo",
        grounds: [],
        picks: [
          slotted("purge-a", "The purge button, wording A", ["1", "2"]),
          slotted("purge-b", "The purge button, wording B", ["1"]),
        ],
      },
    ],
  };

  async function openRoundTwo(page: Page) {
    await mockHost(page, {
      home_status: { result: sampleHome() },
      kit_status: healthyKit,
      picks_list: { result: roundTwo },
      viewable_file: { result: SAMPLE_PNG },
      answer_pick: { result: { ok: true, refusal: null } },
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Go to Picks" }).click();
  }

  test("cards that ship as one file are one pick, and picks in the game were settled by themselves", async ({
    page,
  }) => {
    await openRoundTwo(page);
    await expect(page.getByText("2 cards, one file")).toBeVisible();
    await expect(
      page.getByText(
        "One pick was already in the game, so it was settled by itself: tent-lamp.",
      ),
    ).toBeVisible();
    // Every try of both cards, each named with its card.
    await expect(
      page
        .getByRole("button", { name: /Try 1 \(The purge button, wording B\)/ })
        .first(),
    ).toBeVisible();
    await audit(page);
  });

  test("none of these with no words asks what was wrong, and can be skipped", async ({
    page,
  }) => {
    await openRoundTwo(page);
    await page.getByRole("button", { name: "None of these" }).click();
    const why = page.getByRole("region", { name: "What was wrong with them?" });
    await expect(why).toBeVisible();
    await expect(
      why.getByRole("button", { name: "Wrong style" }),
    ).toBeVisible();
    await audit(page);
    await why
      .getByRole("button", { name: "Skip: none, with no words" })
      .click();
    await expect(
      page.getByRole("status").filter({ hasText: "Kept: none of these" }),
    ).toBeVisible();
  });
});

test("words typed for a pick stand there after a power cut, until they are kept (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await page.keyboard.press("Shift+P");
  const box = page.getByRole("textbox", { name: /Anything to add/ });
  await box.fill("Both, with different specs");
  await page.getByRole("heading", { level: 2 }).first().click();
  await page.keyboard.press("a");
  await comeBack(page);
  await expect(box).toHaveValue("Both, with different specs");
  expect(Object.values(await halfWritten(page))).toEqual([
    "Both, with different specs",
  ]);
  await page.getByRole("heading", { level: 2 }).first().click();
  await page.keyboard.press("Control+Enter");
  await expect(
    page.getByRole("status").filter({ hasText: "Kept:" }),
  ).toBeVisible();
  expect(await halfWritten(page)).toEqual({});
});
