import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { asks, healthyKit, mockHost, sampleHome, toPage } from "./host";
import { comeBack, halfWritten, remembers } from "./remembering";

const CONTROL_MIN_PX = 44;

/** Invented texts, for the audit only. The program itself never shows sample data. */
function sampleText(id: string, text: string, more: object = {}) {
  return {
    id,
    group: "words of the code",
    text,
    file: "mods/Boats/Keyed/Boats.xml",
    line: 4,
    state: "new",
    why: "",
    score: 3,
    asks: 1,
    fromPieces: false,
    hash: "aa11",
    findings: [],
    proof: [
      {
        file: "src/Boats/Mooring.cs",
        line: 42,
        lines: ['        Show("Boats_MoorDesc".Translate(), MoorFor(45));'],
      },
    ],
    answers: {},
    ...more,
  };
}

const sampleTexts = {
  refusal: null,
  data: {
    total: 3,
    all: 5,
    states: { doubted: 1, wrong: 1, changed: 0, new: 2, read: 1, settled: 0 },
    findings: { figure: 1, "nobody-asks": 1 },
    folders: { "mods/Boats": 4, "mods/Sails": 1 },
    unread: [],
    texts: [
      sampleText("Boats_MoorDesc", "It moors the boat for 30 days.", {
        state: "doubted",
        why: "reader: true no. The code says 45",
        findings: [
          {
            kind: "figure",
            words: "It states 30, which nothing shown beside it has",
          },
        ],
        answers: {
          "agent:reader": {
            by: "agent:reader",
            true: "no",
            note: "The code says 45",
            against: "",
            text: "aa11",
            proof: "bb22",
            time: "2026-12-04T10:00:00+00:00",
          },
        },
      }),
      sampleText("Boats_Old", "Nothing needs this.", {
        asks: 0,
        proof: [],
        findings: [
          {
            kind: "nobody-asks",
            words: "Nothing in the repository asks for it",
          },
        ],
      }),
      sampleText("Boats_Sail", "Raise the sail."),
    ],
  },
};

async function open(page: Page, reading: unknown = sampleTexts) {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    texts_list: { result: reading },
    judge_text: { result: { ok: true, refusal: null } },
  });
  await page.addInitScript(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
      };
      sentJudged: unknown[];
      sentWanted: unknown[];
    };
    scope.sentJudged = [];
    scope.sentWanted = [];
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    scope.__TAURI_INTERNALS__.invoke = (command, args, options) => {
      if (command === "judge_text")
        scope.sentJudged.push((args as { judged: unknown }).judged);
      if (command === "texts_list")
        scope.sentWanted.push((args as { wanted: unknown }).wanted);
      return invoke(command, args, options);
    };
  });
  await page.goto("/");
  await toPage(page, "Texts");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "What players read in First Sample",
  );
}

function sent(page: Page, what: "sentJudged" | "sentWanted") {
  return page.evaluate(
    (name) => (window as unknown as Record<string, unknown[]>)[name],
    what,
  );
}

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
  test.describe(`Texts page, ${name}`, () => {
    test.use({ viewport });

    test("shows the doubted text first, with what decides it and what was said", async ({
      page,
    }) => {
      await open(page);
      const main = page.locator("main");
      await expect(main.locator("blockquote")).toHaveText(
        "It moors the boat for 30 days.",
      );
      await expect(main).toContainText("src/Boats/Mooring.cs:42");
      await expect(main).toContainText(
        "It states 30, which nothing shown beside it has",
      );
      await expect(main).toContainText("Is it true? No");
      await expect(
        page.getByRole("button", { name: "To look at (3)" }),
      ).toHaveAttribute("aria-pressed", "true");
      await audit(page);
      const small = await main.evaluate(
        (root, min) =>
          [...root.querySelectorAll("button, select, textarea, label.choice")]
            .map((e) => e.getBoundingClientRect())
            .filter((r) => r.width > 0 && r.height < min).length,
        CONTROL_MIN_PX,
      );
      expect(small).toBe(0);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await asks(
        page,
        "the text Boats_MoorDesc",
        "Is this text true, and what would you say instead?",
      );
    });

    test("keeps an answer for the words that were read, and opens the next", async ({
      page,
    }) => {
      await open(page);
      const main = page.locator("main");
      const keep = page.getByRole("button", { name: "Keep and open the next" });
      await expect(keep).toBeDisabled();
      await page
        .getByRole("group", { name: /^Is it true\?/ })
        .getByRole("radio", { name: "No", exact: true })
        .check();
      await page.getByLabel(/^What is wrong/).fill("It is 45 days.");
      await keep.click();
      await expect(main).toContainText("Kept as wrong: Boats_MoorDesc");
      await expect(main.locator("blockquote")).toHaveText(
        "Nothing needs this.",
      );
      await expect(
        page.getByRole("button", { name: "Wrong, to be put right (2)" }),
      ).toBeVisible();
      expect(await sent(page, "sentJudged")).toEqual([
        {
          id: "Boats_MoorDesc",
          hash: "aa11",
          true: "no",
          worth: "",
          plain: "",
          note: "It is 45 days.",
        },
      ]);
      await audit(page);
    });
  });
}

test("J and K step, Y says nothing is wrong, and what is typed waits", async ({
  page,
}) => {
  await open(page);
  const read = page.locator("main blockquote");
  await page.getByLabel(/^What is wrong/).fill("half a thought");
  await page.locator("main h1").click();
  await page.keyboard.press("j");
  await expect(read).toHaveText("Nothing needs this.");
  await expect(page.getByLabel(/^What is wrong/)).toHaveValue("");
  await page.keyboard.press("k");
  await expect(page.getByLabel(/^What is wrong/)).toHaveValue("half a thought");
  await page.keyboard.press("j");
  await page.keyboard.press("y");
  await expect(read).toHaveText("Raise the sail.");
  expect(await sent(page, "sentJudged")).toEqual([
    {
      id: "Boats_Old",
      hash: "aa11",
      true: "yes",
      worth: "yes",
      plain: "yes",
      note: "",
    },
  ]);
});

test("the choices and the search ask the kit for those texts", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Folder").selectOption("mods/Sails");
  await page.getByLabel("What was seen in it").selectOption("figure");
  await page.getByRole("button", { name: "Every text (5)" }).click();
  await page.getByRole("searchbox").fill("moor");
  await expect
    .poll(async () => (await sent(page, "sentWanted")).at(-1))
    .toEqual({
      states: [],
      finding: "figure",
      folder: "mods/Sails",
      find: "moor",
      top: 50,
    });
});

test("a repository whose texts cannot be read is told why", async ({
  page,
}) => {
  await open(page, {
    refusal: "no table says where farm's texts are",
    data: null,
  });
  await expect(page.locator("main")).toContainText(
    "no table says where farm's texts are",
  );
  await audit(page);
});

test("what is typed for a text stands there after a power cut (0.248.0)", async ({
  page,
}) => {
  await open(page);
  await remembers(page);
  await toPage(page, "Texts");
  const box = page.getByLabel(/^What is wrong/);
  await box.fill("half a thought");
  await comeBack(page);
  await expect(box).toHaveValue("half a thought");
  await page.locator("main h1").click();
  await page.keyboard.press("y");
  await expect.poll(() => halfWritten(page)).toEqual({});
});

test("Home says how many texts want another look, and leads to those alone (0.253.0)", async ({
  page,
}) => {
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    texts_list: { result: sampleTexts },
  });
  await page.goto("/");
  const note = page
    .locator(".inbox > li")
    .filter({ hasText: "Texts to look at again" });
  // One in each of the sample's two repositories; the two nobody answered are not counted.
  await expect(note).toContainText("2 texts your players read are doubted.");
  await expect(note).not.toContainText("changed since");
  await audit(page);
  await note.getByRole("button", { name: "Look at them" }).click();
  await expect(
    page.getByRole("button", { name: "Doubted or changed since (1)" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "To look at (3)" }).click();
  await expect(
    page.getByRole("button", { name: "To look at (3)" }),
  ).toHaveAttribute("aria-pressed", "true");
});
