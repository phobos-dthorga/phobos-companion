import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { healthyKit, mockHost, sampleHome, type Answer } from "./host";
import { comeBack, halfWritten, remembers } from "./remembering";

/**
 * Handoffs that wait to be started, and messages left for sessions (0.244.0; `docs/starting-and-speaking.md`). Every name is invented and
 * the host is a stand-in: no test here opens an editor or reaches a session.
 */
const NOW = new Date("2026-12-31T15:20:00");
const ago = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString();
const READY = {
  state: "ready",
  panel: "Claude Code",
  editor: "Visual Studio Code",
};

const handoff = (id: string, name: string, more: object = {}) => ({
  id,
  repository: "first-mods",
  name,
  called: name,
  mode: "build",
  own: false,
  queued: ago(50),
  queuedBy: "D'thorga Companion",
  folder: "C:/Sample/first-mods",
  opened: null,
  give: `Before anything else, take this handoff.\n\n${name}`,
  ...more,
});
const QUEUE = {
  handoffs: [
    handoff("20261231-101500-lamp-s2", "A coloured lamp"),
    handoff("20261231-101600-lamp-s3", "The lamp at night", {
      opened: { time: ago(4) },
      queuedBy: "Boat engines",
    }),
    handoff("20261231-101700-own", "Shorter first words", {
      own: true,
      repository: "my-website",
      folder: null,
    }),
  ],
  projects: [
    { name: "first-mods", root: "C:/Sample/first-mods" },
    { name: "my-website", root: "D:/Sample/my-website" },
  ],
  opensIn: "project",
  unread: [],
  maxName: 120,
  maxWords: 60000,
  way: READY,
};
const BESIDE = {
  handoffs: [
    {
      id: "20261231-101500-lamp-s2",
      unknown: null,
      clashes: [
        {
          kind: "files",
          with: "lamp-s3",
          handoff: "20261231-101600-lamp-s3",
          taken: null,
          words: "both change src/Lamp.cs",
        },
      ],
      held: [],
    },
    { id: "20261231-101600-lamp-s3", unknown: null, clashes: [], held: [] },
    { id: "20261231-101700-own", unknown: "own", clashes: [], held: [] },
  ],
};

const session = (name: string, doing: string, more: object = {}) => ({
  id: name.toLowerCase().replaceAll(" ", "-"),
  name,
  typed: [name],
  program: "Claude Code",
  folder: "first-mods",
  state: "running",
  doing,
  words: "",
  since: ago(6),
  holds: [],
  place: null,
  deaf: null,
  ...more,
});
const SESSIONS = {
  lines: [],
  runs: [],
  sessions: [
    session("Lamp pictures", "working"),
    session("Stone walls", "idle"),
    session("A sample program", "unknown", {
      program: "Sample",
      deaf: "program",
    }),
  ],
  counts: { you: 0, working: 1, line: 0, idle: 1, off: 0, unknown: 1 },
  claims: [],
  landings: [],
  namesOnlyAsTyped: false,
  away: { away: false, hook: true, turned: [], canTell: true, since: null },
  trouble: null,
  lineTrouble: null,
  at: ago(0),
};

const message = (id: string, state: string, more: object = {}) => ({
  id,
  from: { kind: "person" },
  to: { kind: "session", id: "lamp-pictures", name: "Lamp pictures" },
  kept: ago(30),
  shown: state === "kept" ? null : ago(29),
  read: state === "read" ? ago(28) : null,
  takenBack: null,
  state,
  letters: 12,
  ...more,
});
const MESSAGES = {
  messages: [
    message("20261231-145000", "kept"),
    message("20261231-144900", "shown"),
    message("20261231-144800", "read", {
      from: { kind: "session", name: "Boat engines" },
    }),
  ],
  unread: [],
  keeps: "week",
  atTurnEnd: "mine",
  maxLetters: 4000,
};

async function open(page: Page, answers: Record<string, Answer> = {}) {
  await page.clock.setFixedTime(NOW);
  await mockHost(page, {
    home_status: { result: sampleHome() },
    kit_status: healthyKit,
    sessions_show: { result: SESSIONS },
    sessions_checkouts: { result: { checkouts: [] } },
    sessions_clashes: { result: { repositories: [], at: ago(0) } },
    sessions_setup: { result: { file: "", parts: [], lines: null } },
    handoffs_waiting: { result: QUEUE },
    handoffs_beside: { result: BESIDE },
    handoff_open: {
      result: { editor: "Visual Studio Code", ownWindow: true, noted: true },
    },
    handoff_write: { result: { ok: true, handoff: {} } },
    handoff_not_needed: { result: { ok: true } },
    messages_list: { result: MESSAGES },
    message_leave: { result: { ok: true, message: {} } },
    message_words: { result: { words: "The lamp is blue." } },
    message_take_back: { result: { ok: true } },
    decisions_list: { result: [] },
    ...answers,
  });
  // What the window asked the host for, with what it sent.
  await page.addInitScript(() => {
    const scope = window as unknown as {
      asked: [string, unknown][];
      __TAURI_INTERNALS__: {
        invoke: (command: string, args?: unknown) => Promise<unknown>;
      };
    };
    const inner = scope.__TAURI_INTERNALS__.invoke;
    scope.asked = [];
    scope.__TAURI_INTERNALS__.invoke = (command, args) => {
      scope.asked.push([command, args]);
      return inner(command, args);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "What can start, and who is at work" }),
  ).toBeVisible();
}

const atWork = (page: Page) =>
  page.getByRole("tab", { name: "At work" }).click();

const asked = (page: Page, command: string) =>
  page.evaluate(
    (which) =>
      (window as unknown as { asked: [string, unknown][] }).asked
        .filter(([name]) => name === which)
        .map(([, args]) => args),
    command,
  );

async function audit(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes.map((n) => n.html)]),
  ).toEqual([]);
}

/** Pictures for a person to look at, only when asked for: `SPEAK_PICTURES=folder`. */
async function picture(page: Page, name: string) {
  const folder = process.env.SPEAK_PICTURES;
  if (folder)
    await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
}

test.describe("Waiting to start", () => {
  test("lists each handoff, what it cannot run beside, and opens one only on a press", async ({
    page,
  }) => {
    await open(page);
    const waiting = page.getByRole("region", { name: "Waiting to start" });
    await expect(waiting).toContainText("3 handoffs wait.");
    await expect(waiting).toContainText(
      "Not beside The lamp at night: both change src/Lamp.cs",
    );
    await expect(waiting).toContainText("It can run beside the others.");
    await expect(waiting).toContainText("nobody can tell what it shares");
    await expect(waiting).toContainText("saved by you");
    await expect(waiting).toContainText("saved by Boat engines");
    await expect(waiting).toContainText(
      /No session has taken it yet\. Opened 3:16 pm, 4 minutes ago/,
    );
    await audit(page);
    await picture(page, "page");
    expect(await asked(page, "handoff_open")).toEqual([]);

    await waiting
      .getByRole("button", {
        name: "Open in Visual Studio Code: A coloured lamp",
      })
      .click();
    await expect(waiting).toContainText(
      "Opened in Visual Studio Code, in its project's window. Read the words there and press Enter.",
    );
    expect(await asked(page, "handoff_open")).toEqual([
      { id: "20261231-101500-lamp-s2", front: false },
    ]);
  });

  test("one whose folder is not known keeps its button, greyed, and Copy", async ({
    page,
  }) => {
    await open(page);
    const button = page.getByRole("button", {
      name: "Open in Visual Studio Code: Shorter first words",
    });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAccessibleDescription(/folder is not known/);
    await expect(
      page.getByRole("button", { name: "Copy its words" }),
    ).toHaveCount(3);
  });

  test("two buttons where the person chose to pick each time", async ({
    page,
  }) => {
    await open(page, {
      handoffs_waiting: { result: { ...QUEUE, opensIn: "both" } },
      handoff_open: {
        result: { editor: "Visual Studio Code", ownWindow: false },
      },
    });
    await expect(
      page.getByRole("button", {
        name: "Open in its project's window: A coloured lamp",
      }),
    ).toBeEnabled();
    // The window in front needs no folder.
    const front = page.getByRole("button", {
      name: "Open in the window in front: Shorter first words",
    });
    await front.click();
    await expect(
      page.getByText("Its session works in that window's folder"),
    ).toBeVisible();
    expect(await asked(page, "handoff_open")).toEqual([
      { id: "20261231-101700-own", front: true },
    ]);
  });

  test("without the editor it says what to do, and a refusal says why", async ({
    page,
  }) => {
    await open(page, {
      handoffs_waiting: {
        result: { ...QUEUE, way: { state: "no-editor" } },
      },
      handoff_not_needed: {
        result: { ok: false, refusal: "a session took it at 3:19 pm" },
      },
    });
    const waiting = page.getByRole("region", { name: "Waiting to start" });
    await expect(
      waiting.getByText("Needs Visual Studio Code, which is not").first(),
    ).toBeVisible();
    await waiting.getByText("Its words", { exact: true }).first().click();
    await expect(waiting.getByLabel(/^The words of/).first()).toContainText(
      "take this handoff",
    );
    await waiting.getByRole("button", { name: "Not needed" }).first().click();
    await expect(waiting).toContainText(
      "Nothing was changed: a session took it at 3:19 pm",
    );
  });

  test("a handoff is written for any project, with no design list", async ({
    page,
  }) => {
    await open(page, {
      handoffs_waiting: { result: { ...QUEUE, handoffs: [] } },
    });
    const waiting = page.getByRole("region", { name: "Waiting to start" });
    await expect(waiting).toContainText("Nothing waits to start.");
    await waiting.getByText("Write a handoff").click();
    const save = waiting.getByRole("button", { name: "Save to the queue" });
    await expect(save).toBeDisabled();
    await waiting.getByLabel("Name").fill("Tidy the README");
    await waiting.getByLabel("Project").selectOption("my-website");
    await waiting.getByLabel("Words for the session").fill("Make it shorter.");
    await audit(page);
    await picture(page, "write");
    await save.click();
    await expect(waiting).toContainText("Saved. It waits above");
    expect(await asked(page, "handoff_write")).toEqual([
      {
        root: "D:/Sample/my-website",
        name: "Tidy the README",
        words: "Make it shorter.",
      },
    ]);
    await expect(waiting.getByLabel("Name")).toHaveValue("");
  });
});

test.describe("A message for a session", () => {
  test("says when it will be heard before it is left, and that it approves nothing", async ({
    page,
  }) => {
    await open(page);
    await atWork(page);
    const every = page.getByRole("region", { name: "Every session" });
    const leave = every.getByRole("button", {
      name: "Leave a message: Lamp pictures",
    });
    await leave.click();
    await expect(every).toContainText(
      "It hears of it at its next step. It approves nothing",
    );
    await expect(every.getByLabel("For Lamp pictures")).toBeFocused();
    await every.getByLabel("For Lamp pictures").fill("Leave the crane.");
    await audit(page);
    await picture(page, "message");
    await every.getByRole("button", { name: "Leave it", exact: true }).click();
    await expect(every).toContainText("Kept. It hears of it at its next step.");
    expect(await asked(page, "message_leave")).toEqual([
      { session: "lamp-pictures", words: "Leave the crane." },
    ]);
  });

  test("a session that has finished its turn, and one that cannot hear", async ({
    page,
  }) => {
    await open(page, {
      message_leave: { result: { ok: false, refusal: "it closed just now" } },
    });
    await atWork(page);
    const deaf = page.getByRole("button", {
      name: "Leave a message: A sample program",
    });
    await expect(deaf).toBeDisabled();
    await expect(deaf).toHaveAccessibleDescription(/No message can reach it/);
    await page
      .getByRole("button", { name: "Leave a message: Stone walls" })
      .click();
    await expect(page.getByText("nothing can wake it")).toBeVisible();
    // A refusal keeps what was typed.
    await page.getByLabel("For Stone walls").fill("Stop at the gate.");
    await page.getByRole("button", { name: "Leave it", exact: true }).click();
    await expect(page.getByText("Not kept: it closed just now")).toBeVisible();
    await expect(page.getByLabel("For Stone walls")).toHaveValue(
      "Stop at the gate.",
    );
  });

  test("where the lines are not set up, one sentence says where they are", async ({
    page,
  }) => {
    await open(page, {
      sessions_show: {
        result: {
          ...SESSIONS,
          sessions: [session("Lamp pictures", "working", { deaf: "lines" })],
        },
      },
    });
    await atWork(page);
    await expect(
      page.getByText("the lines for messages must be in your settings"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Leave a message: Lamp pictures" }),
    ).toBeDisabled();
  });

  test("the list says how far each got, opens its words, and takes back one not read", async ({
    page,
  }) => {
    await open(page);
    await atWork(page);
    const list = page.getByRole("region", { name: "Messages" });
    await expect(list.getByRole("listitem")).toHaveCount(3);
    await expect(list.getByRole("listitem").nth(0)).toContainText(
      /Kept, not shown yet\s*2:50 pm, 30 minutes ago\s*From you to Lamp pictures/,
    );
    await expect(list.getByRole("listitem").nth(2)).toContainText(
      "From Boat engines to Lamp pictures",
    );
    await expect(
      list.getByRole("button", { name: "Take it back" }),
    ).toHaveCount(2);
    expect(await asked(page, "message_words")).toEqual([]);
    await list.getByText("Its words").first().click();
    await expect(list.getByText("The lamp is blue.")).toBeVisible();
    await list.getByRole("button", { name: "Take it back" }).first().click();
    await expect(list).toContainText("Taken back, and its words deleted.");
    expect(await asked(page, "message_take_back")).toEqual([
      { id: "20261231-145000" },
    ]);
  });

  test("no list at all while no message was left", async ({ page }) => {
    await open(page, {
      messages_list: { result: { ...MESSAGES, messages: [] } },
    });
    await atWork(page);
    await expect(page.getByRole("region", { name: "Messages" })).toHaveCount(0);
  });
});

test("a handoff and a message half written stand open after a power cut (0.248.0)", async ({
  page,
}) => {
  await open(page, {
    handoffs_waiting: { result: { ...QUEUE, handoffs: [] } },
  });
  await remembers(page);
  await page.getByRole("button", { name: "Sessions", exact: true }).click();
  const waiting = page.getByRole("region", { name: "Waiting to start" });
  await waiting.getByText("Write a handoff").click();
  await waiting.getByLabel("Name").fill("Tidy the README");
  await waiting.getByLabel("Words for the session").fill("Make it shorter.");
  await atWork(page);
  const every = page.getByRole("region", { name: "Every session" });
  await every
    .getByRole("button", { name: "Leave a message: Lamp pictures" })
    .click();
  await every.getByLabel("For Lamp pictures").fill("Leave the crane.");
  await comeBack(page);
  await page.getByRole("tab", { name: "What next" }).click();
  await expect(waiting.getByLabel("Name")).toHaveValue("Tidy the README");
  await expect(waiting.getByLabel("Words for the session")).toHaveValue(
    "Make it shorter.",
  );
  await waiting.getByRole("button", { name: "Save to the queue" }).click();
  await atWork(page);
  await expect(every.getByLabel("For Lamp pictures")).toHaveValue(
    "Leave the crane.",
  );
  await every.getByRole("button", { name: "Leave it", exact: true }).click();
  await expect.poll(() => halfWritten(page)).toEqual({});
});
