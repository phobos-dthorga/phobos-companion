import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  type Answer,
  agentsHidden,
  healthyKit,
  keepSentNotes,
  mockHost,
  sampleAiStatus,
  sampleHome,
  savedNote,
  sentNote,
} from "./host";

const CONTROL_MIN_PX = 44;

/** An invented log, for the audit only. The program itself never shows sample data. */
const sampleLog = {
  available: true,
  command_line: "python -m phobos_modkit game-log --top 60",
  data: {
    log: {
      name: "Player.log",
      layout: "sample",
      lines: 2400,
      messages: 310,
      header: { version: "1.0.5000", started: "2026-11-19 08:38:58" },
    },
    notices: [
      {
        kind: "save-loaded",
        text: 'Save "Harbour" loaded at 2026-11-19 08:41:38 with 12 mods.',
      },
    ],
    limits: [],
    levels: {
      ERROR: { messages: 40, signatures: 2 },
      WARN: { messages: 200, signatures: 1 },
      INFO: { messages: 70, signatures: 60 },
    },
    groups: [
      {
        id: "bdd7badf",
        level: "ERROR",
        category: "Verse",
        signature: "Exception ticking Boat: System.NullReferenceException",
        fingerprint: "System.NullReferenceException at Boats.Hull.Tick",
        count: 37,
        first: { line: 300, time: "2026-11-19 08:45:18" },
        last: { line: 2100, time: "2026-11-19 08:46:33" },
        example: {
          headline: "Exception ticking Boat: System.NullReferenceException",
          body: [
            "   at Boats.Hull.Tick(Int32 ticks) in Hull.cs:line 307",
            "   at Sails.Rig.Pull() in Sails.dll:token 0x6000318+0x12",
          ],
          bodyLines: 2,
        },
        evidence: [
          {
            kind: "namespace",
            value: "Boats",
            mod: "Sample Boats",
            messages: 37,
          },
          {
            kind: "assembly",
            value: "Sails.dll",
            mod: "Sample Sails",
            messages: 37,
          },
        ],
        frames: [
          {
            method: "Boats.Hull.Tick",
            file: "C:\\src\\Hull.cs",
            line: 307,
            assembly: "",
          },
          {
            method: "Sails.Rig.Pull",
            file: "",
            line: 0,
            assembly: "Sails.dll",
          },
        ],
      },
      {
        id: "7ff8285e",
        level: "ERROR",
        category: "Verse",
        signature: "Could not find a Def named SampleLamp",
        fingerprint: "",
        count: 3,
        first: { line: 120, time: "2026-11-19 08:40:00" },
        last: { line: 125, time: "2026-11-19 08:40:01" },
        example: {
          headline: "Could not find a Def named SampleLamp",
          body: [],
          bodyLines: 0,
        },
        evidence: [],
        frames: [],
      },
      {
        id: "a1b2c3d4",
        level: "WARN",
        category: "Verse",
        signature: "Sample texture is not a power of two",
        fingerprint: "",
        count: 200,
        first: { line: 50, time: "2026-11-19 08:39:00" },
        last: { line: 60, time: "2026-11-19 08:39:01" },
        example: {
          headline: "Sample texture is not a power of two",
          body: [],
          bodyLines: 0,
        },
        evidence: [],
        frames: [],
      },
    ],
    comparison: {
      previous: "Player-prev.log",
      new: [
        {
          id: "bdd7badf",
          level: "ERROR",
          previous: 0,
          current: 37,
          headline: "Exception ticking Boat: System.NullReferenceException",
        },
      ],
      gone: [],
      changed: [],
      counts: { new: 1, gone: 0, changed: 0 },
    },
    brief: { shown: 3, of: 3 },
  },
};

const hull = {
  id: "cs:Boats.Hull.Tick",
  name: "Hull.Tick",
  kind: "method",
  language: "csharp",
  file: "src/Boats/Hull.cs",
  line: 300,
  end: 320,
  owner: null,
  external: false,
  assembly: null,
  exact: true,
  connections: 1,
};

async function open(
  page: Page,
  log: object = sampleLog,
  found: object[] = [hull],
  more: Record<string, Answer> = {},
) {
  await mockHost(page, {
    ...more,
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    save_screen_note: savedNote,
    read_log: { result: log },
    "connections:find": {
      result: { ok: true, refusal: null, data: { things: found } },
    },
    "connections:summary": {
      result: { ok: true, refusal: null, data: { readers: [], seconds: 0.1 } },
    },
    "connections:around": {
      result: { ok: true, refusal: null, data: { centre: hull, groups: [] } },
    },
  });
  await keepSentNotes(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Logs", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "What First Sample's log says",
  );
}

/** A question of the person's own, put together and answered by a stand-in service. */
const askedAi = {
  ai_prepare_question: {
    result: {
      id: 9,
      what: "answer-question",
      service: "Ollama",
      model: "sample-model:8b",
      local: true,
      kind: "local",
      charged: false,
      tools: true,
      instruction: "You help a person with a question about a page.",
      text: "Page: Logs\nThe question: anything to do?",
      characters: 40,
    },
  },
  ai_send: {
    result: {
      step: "answered",
      answer: {
        text: "Nothing to do. <b>Play on.</b>",
        stop: "finished",
        problem: null,
        inputTokens: 300,
        outputTokens: 60,
      },
      calls: [],
      toolsUnavailable: false,
    },
  },
};

/** Keeps the newest question the window has put together, for `sentQuestion`. Called once the page is open. */
async function keepQuestion(page: Page) {
  await page.evaluate(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
      };
      sentQuestion: unknown;
    };
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    scope.__TAURI_INTERNALS__.invoke = (command, args, options) => {
      if (command === "ai_prepare_question")
        scope.sentQuestion = (args as { question: unknown }).question;
      return invoke(command, args, options);
    };
  });
}

async function sentQuestion(page: Page): Promise<Record<string, string>> {
  const sent = await page.waitForFunction(
    () => (window as unknown as { sentQuestion: unknown }).sentQuestion,
  );
  return (await sent.jsonValue()) as Record<string, string>;
}

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
}

async function smallControls(page: Page) {
  return page
    .locator("main")
    .evaluate(
      (root, min) =>
        [...root.querySelectorAll("button, summary, input")]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height < min).length,
      CONTROL_MIN_PX,
    );
}

for (const [name, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["narrow", { width: 480, height: 800 }],
] as const) {
  test.describe(`Logs page, ${name}`, () => {
    test.use({ viewport });

    test("shows the log grouped, what is new, and passes the audit", async ({
      page,
    }) => {
      await open(page);
      const main = page.locator("main");
      await expect(main).toContainText("2,400 lines, 310 messages");
      await expect(main).toContainText('Save "Harbour" loaded');
      await expect(
        page.getByRole("region", { name: "New since the run before" }),
      ).toContainText("one kind of message not in Player-prev.log");
      await page.getByRole("button", { name: /^WARN: 200 messages/ }).click();
      await expect(main).not.toContainText("not a power of two");
      await page
        .getByRole("button", {
          name: "Exception ticking Boat: System.NullReferenceException",
        })
        .click();
      await expect(main).toContainText(
        "Points at: Sample Boats · Sample Sails",
      );
      await expect(main).toContainText("Hull.cs:307");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("Ask a session asks about one message, or about the whole log without its folded messages (0.131.0)", async ({
      page,
    }) => {
      await open(page);
      await page
        .getByRole("button", {
          name: "Ask an agent session about First Sample's log",
        })
        .click();
      const whole = page.getByRole("dialog", {
        name: "A question about First Sample's log",
      });
      await expect(whole.getByLabel("What do you want to ask?")).toHaveValue(
        "Is there anything in this log I should worry about?",
      );
      await audit(page);
      await whole.getByRole("button", { name: "Save the note" }).click();
      const first = await sentNote(page);
      expect(first.kind).toBe("question");
      expect(first.shown).toContain("Could not find a Def named SampleLamp");
      expect(first.shown).not.toContain("Hull.cs:307");

      await page.locator("#log-bdd7badf > summary").click();
      await page
        .getByRole("button", {
          name: "Ask an agent session about the message “Exception ticking Boat",
        })
        .click();
      const one = page.getByRole("dialog", {
        name: "A question about the message “Exception ticking Boat",
      });
      await expect(one.getByLabel("What do you want to ask?")).toHaveValue(
        "What is causing this, and does it need fixing?",
      );
      // Something's off takes the starting question away, and A question brings the same one back.
      await one.getByRole("button", { name: "Something's off" }).click();
      const off = page.getByRole("dialog", {
        name: "A note about the message",
      });
      await expect(off.getByLabel("What looks wrong? (optional)")).toHaveValue(
        "",
      );
      await off.getByRole("button", { name: "A question" }).click();
      await expect(one.getByLabel("What do you want to ask?")).toHaveValue(
        "What is causing this, and does it need fixing?",
      );
      await audit(page);
      await one.getByRole("button", { name: "Save the note" }).click();
      await expect
        .poll(async () => (await sentNote(page)).shown)
        .toContain("Hull.cs:307");
      const second = await sentNote(page);
      // The message as written is folded away on the page, and still goes.
      expect(second.shown).toContain("token 0x6000318+0x12");
      expect(second.shown).not.toContain("SampleLamp");
      expect(await smallControls(page)).toBe(0);
    });

    test("a question is answered by the AI in the same dialog, and the note can still be saved (0.144.0)", async ({
      page,
    }) => {
      await page
        .context()
        .grantPermissions(["clipboard-read", "clipboard-write"]);
      await open(page, sampleLog, [hull], {
        ai_status: { result: sampleAiStatus },
        ...askedAi,
      });
      await keepQuestion(page);
      await page
        .getByRole("button", {
          name: "Ask an agent session about First Sample's log",
        })
        .click();
      const dialog = page.getByRole("dialog", {
        name: "A question about First Sample's log",
      });
      await dialog
        .getByLabel("What do you want to ask?")
        .fill("Is there anything to do?");
      await dialog.getByRole("button", { name: "Ask the AI" }).click();
      await expect(dialog).toContainText("This is what would be sent");
      await expect(dialog).toContainText("The question: anything to do?");
      const asked = await sentQuestion(page);
      expect(asked.words).toBe("Is there anything to do?");
      expect(asked.about).toBe("First Sample's log");
      expect(asked.page).toBe("Logs");
      expect(asked.address).toContain("dthorga://logs");
      expect(asked.shown).toContain("Could not find a Def named SampleLamp");
      await audit(page);

      // Other words are another question: what was put together for the first is no longer offered to send.
      await dialog
        .getByLabel("What do you want to ask?")
        .fill("What should I do first?");
      await expect(dialog.getByRole("button", { name: "Send" })).toHaveCount(0);
      await dialog.getByRole("button", { name: "Ask the AI" }).click();
      await dialog.getByRole("button", { name: "Send" }).click();
      await expect(dialog).toContainText("Nothing to do. <b>Play on.</b>");
      await audit(page);
      await dialog.getByRole("button", { name: "Copy the answer" }).click();
      await expect(dialog).toContainText("The answer is on your clipboard.");
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        "Nothing to do. <b>Play on.</b>",
      );

      await dialog.getByRole("button", { name: "Save the note" }).click();
      expect((await sentNote(page)).words).toBe("What should I do first?");
    });

    test("without agent sessions, the same buttons ask the AI alone: no picture and no note (0.144.0)", async ({
      page,
    }) => {
      await open(page, sampleLog, [hull], {
        plugins_status: agentsHidden,
        ai_status: { result: sampleAiStatus },
        ...askedAi,
      });
      await expect(
        page.getByRole("button", { name: /^Ask an agent session/ }),
      ).toHaveCount(0);
      await page
        .getByRole("button", { name: "Ask the AI about First Sample's log" })
        .click();
      const dialog = page.getByRole("dialog", {
        name: "A question about First Sample's log",
      });
      await expect(dialog.getByRole("img")).toHaveCount(0);
      await expect(
        dialog.getByRole("button", { name: "Save the note" }),
      ).toHaveCount(0);
      await dialog.getByRole("button", { name: "Ask the AI" }).click();
      await dialog.getByRole("button", { name: "Send" }).click();
      await expect(dialog).toContainText("Nothing to do.");
      await audit(page);
    });

    test("with no AI chosen, the question's dialog says where to choose one (0.144.0)", async ({
      page,
    }) => {
      await open(page, sampleLog, [hull], {
        ai_status: { result: { ...sampleAiStatus, ready: false } },
      });
      await page
        .getByRole("button", {
          name: "Ask an agent session about First Sample's log",
        })
        .click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toContainText(
        "An AI can answer here too, once you choose one in Settings → AI.",
      );
      await expect(
        dialog.getByRole("button", { name: "Ask the AI" }),
      ).toHaveCount(0);
    });

    test("Explain this fault shows what goes first, sends on a press, and shows the answer as text", async ({
      page,
    }) => {
      await open(page, sampleLog, [hull], {
        ai_status: { result: sampleAiStatus },
        ai_prepare_fault: {
          result: {
            id: 7,
            what: "explain-fault",
            service: "Ollama",
            model: "sample-model:8b",
            local: true,
            kind: "local",
            charged: false,
            instruction: "You help a person who plays and mods PC games.",
            text: "Game: First Sample\nMessage:\nException ticking Boat",
            characters: 49,
          },
        },
        ai_send: {
          result: {
            step: "answered",
            answer: {
              text: "A boat's hull was missing. <b>Check Sample Boats.</b>",
              stop: "finished",
              problem: null,
              inputTokens: 300,
              outputTokens: 60,
            },
            calls: [
              {
                tool: "find_reports",
                summary: 'Find reports about "boat"',
                text: "2 reports found.",
                characters: 16,
                failed: false,
                sent: true,
              },
            ],
            toolsUnavailable: false,
          },
        },
      });
      await page.locator("#log-bdd7badf > summary").click();
      await page.getByRole("button", { name: "Explain this fault" }).click();
      const main = page.locator("main");
      await expect(main).toContainText("This is what would be sent");
      await expect(main).toContainText(
        "To Ollama on this computer, model sample-model:8b. Nothing leaves the computer.",
      );
      await expect(main).toContainText("Exception ticking Boat");
      await audit(page);
      await page.getByRole("button", { name: "Send", exact: true }).click();
      await expect(main).toContainText("Ollama (sample-model:8b) says");
      // The answer is text: markup in it is shown, never drawn.
      await expect(main).toContainText("<b>Check Sample Boats.</b>");
      await expect(main.locator("b")).toHaveCount(0);
      await expect(main).toContainText("300 tokens sent, 60 received.");
      await expect(main).toContainText("It asked the tool kit once");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
    });

    test("an online model's report waits, shown whole, until Send this report (0.73.0)", async ({
      page,
    }) => {
      const report = {
        tool: "ask_report",
        summary: "Ask decisions list about first-mods",
        text: "Decisions: 2 waiting",
        characters: 20,
        failed: false,
        sent: false,
      };
      await open(page, sampleLog, [hull], {
        ai_status: { result: sampleAiStatus },
        ai_prepare_fault: {
          result: {
            id: 8,
            what: "explain-fault",
            service: "Claude (Anthropic)",
            model: "sample-model",
            local: false,
            kind: "key",
            charged: true,
            tools: true,
            instruction: "You help a person who plays and mods PC games.",
            text: "Game: First Sample",
            characters: 18,
          },
        },
        ai_send: { result: { step: "waiting", call: report, calls: [] } },
        ai_answer_call: {
          result: {
            step: "answered",
            answer: {
              text: "Two decisions wait.",
              stop: "finished",
              problem: null,
              inputTokens: 500,
              outputTokens: 40,
            },
            calls: [{ ...report, sent: true }],
            toolsUnavailable: false,
          },
        },
      });
      await page.locator("#log-bdd7badf > summary").click();
      await page.getByRole("button", { name: "Explain this fault" }).click();
      const main = page.locator("main");
      await expect(main).toContainText(
        "you see its answer and choose whether it is sent",
      );
      await page.getByRole("button", { name: "Send", exact: true }).click();
      await expect(main).toContainText(
        "Claude (Anthropic) asks the tool kit for a report",
      );
      await expect(main).toContainText("Ask decisions list about first-mods");
      await expect(main).toContainText("Decisions: 2 waiting");
      await audit(page);
      expect(await smallControls(page)).toBe(0);
      await page.getByRole("button", { name: "Send this report" }).click();
      await expect(main).toContainText("Two decisions wait.");
      await expect(main).toContainText("It asked the tool kit once");
    });

    test("no AI service ready means no Explain this fault", async ({
      page,
    }) => {
      await open(page, sampleLog, [hull], {
        ai_status: { result: { ...sampleAiStatus, ready: false } },
      });
      await page.locator("#log-bdd7badf > summary").click();
      await expect(page.locator("main")).toContainText("Hull.cs:307");
      await expect(
        page.getByRole("button", { name: "Explain this fault" }),
      ).toHaveCount(0);
    });

    test("a stack frame found in the code opens on the Code map, and Back returns", async ({
      page,
    }) => {
      await page
        .context()
        .grantPermissions(["clipboard-read", "clipboard-write"]);
      await open(page);
      await page.locator("#log-bdd7badf > summary").click();
      await page
        .getByRole("button", { name: "Find in the code" })
        .first()
        .click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "How First Sample's code fits together",
      );
      await page.getByRole("button", { name: "Copy address" }).click();
      expect(
        await page.evaluate(() => navigator.clipboard.readText()),
      ).toContain("node=cs%3ABoats.Hull.Tick");
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "What First Sample's log says",
      );
      await expect(page.locator("#log-bdd7badf")).toHaveAttribute("open", "");
    });

    test("a frame outside the game's repositories says so", async ({
      page,
    }) => {
      await open(page, sampleLog, []);
      await page.locator("#log-bdd7badf > summary").click();
      await page
        .getByRole("button", { name: "Find in the code" })
        .nth(1)
        .click();
      await expect(
        page.locator("main").getByRole("status").first(),
      ).toContainText("Not in this game's repositories");
      await audit(page);
    });

    test("a game whose log was not found is told so", async ({ page }) => {
      await open(page, { available: false, data: null, command_line: "" });
      await expect(page.locator("main")).toContainText(
        "No log of First Sample's was found.",
      );
      await audit(page);
    });
  });
}
