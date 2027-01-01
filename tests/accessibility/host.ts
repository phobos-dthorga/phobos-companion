import type { NoteMail } from "../../src/lib/notemail/types";
import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * The installed program's security policy, from src-tauri/tauri.conf.json, put on the page as the program would (0.69.1: the
 * browser checks ran without it, so a picture of the Picks page that the installed program refused passed here).
 */
export async function useInstalledPolicy(
  page: Page,
  change: (csp: string) => string = (csp) => csp,
) {
  const config = JSON.parse(
    readFileSync("src-tauri/tauri.conf.json", "utf-8"),
  ) as { app: { security: { csp: string } } };
  const csp = change(config.app.security.csp);
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") return route.fallback();
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), "content-security-policy": csp },
    });
  });
}

const DAY = 86_400;
const nowSeconds = () => Math.floor(Date.now() / 1000);

/** Invented games, for the audit only. The program itself never shows sample data. */
export function sampleHome() {
  const now = nowSeconds();
  return {
    list_found: true,
    games: [
      {
        id: "first",
        name: "First Sample",
        repositories: ["first-mods", "first-tools"],
        last_worked: now,
        latest: [
          {
            repository: "first-mods",
            hash: "4d332dd",
            unix: now,
            subject: "A sample change made today",
          },
          {
            repository: "first-library",
            unix: now - 3 * DAY,
            subject: "An older sample change",
          },
        ],
        unfinished: [
          { repository: "first-mods", files: 4, last_touched: now - 2 * DAY },
        ],
        handoffs: [
          {
            repository: "first-tools",
            file: "docs/handoff-2026-11-01-sample.md",
            title: "Handoff: a sample piece of work",
            written: "2026-11-01",
            modified: null,
            stands: "Where it stands: A and B are built. C is left.",
          },
        ],
        pending: [
          {
            product: "Sample Mod",
            repository: "first-mods",
            unreleased: 0,
            draft_version: "1.2.0",
            draft_date: "2026-11-09",
            earlier_drafts: 2,
          },
        ],
        open_work: ["A sample item still to do"],
        problems: [
          {
            repository: "first-gone",
            problem: "missing",
            detail: "/sample/first-gone",
          },
        ],
      },
      {
        id: "second",
        name: "Second Sample",
        repositories: ["second-mods"],
        last_worked: now - 40 * DAY,
        latest: [
          {
            repository: "second-mods",
            unix: now - 40 * DAY,
            subject: "A sample change from a while ago",
          },
        ],
        unfinished: [],
        pending: [],
        open_work: [],
        problems: [],
      },
      {
        id: "third",
        name: "Third Sample",
        repositories: [],
        last_worked: null,
        latest: [],
        unfinished: [],
        pending: [],
        open_work: [],
        problems: [],
      },
    ],
  };
}

/** What the stand-in host answers: a result or a failure, after any progress messages, each sent a pause apart. `events` go to
 *  the last event channel a request handed over (0.74.0: the Chat page's agent speaks through the channel its start gave). */
export type Answer = {
  result?: unknown;
  failure?: unknown;
  progress?: unknown[];
  events?: unknown[];
  pauseMs?: number;
};

/** The window settles its language before it draws (0.141.0), so a page has loaded a moment before it can hear a key: waits until it is drawn. */
function openDrawn(page: Page) {
  const goto = page.goto.bind(page);
  page.goto = async (...where) => {
    const response = await goto(...where);
    await page.locator("#app > *").first().waitFor({ state: "attached" });
    return response;
  };
}

/** How the note by e-mail stands (0.246.0): nothing set up, unless a test says otherwise. */
export function noteMail(change: Partial<NoteMail> = {}): NoteMail {
  return {
    on: false,
    providers: [
      {
        id: "gmail",
        name: "Gmail",
        server: "smtp.example.com",
        port: 465,
        page: "https://example.com/gmail",
      },
      {
        id: "fastmail",
        name: "Fastmail",
        server: "smtp.example.org",
        port: 465,
        page: "https://example.com/fastmail",
      },
    ],
    account: null,
    password: false,
    store: "Windows Credential Manager",
    quiet: { on: true, from: 1320, until: 480 },
    last: null,
    refused: null,
    ...change,
  };
}

/** What a window hears when the last one left nothing (0.248.0). */
export const nothingLeft = {
  choice: { place: true, words: true },
  place: null,
  held: null,
  suddenly: false,
  items: [],
  unread: 0,
};

/** Stands in for the desktop host, through the same hooks Tauri provides. */
export async function mockHost(
  page: Page,
  answers: Record<string, Answer>,
): Promise<void> {
  openDrawn(page);
  // Every plugin is on unless a test says otherwise (0.133.0): most tests were written with them all in view.
  const withDefaults: Record<string, Answer> = {
    plugins_status: pluginsWith(),
    // Plugins added from a file (0.134.0): none, unless a test adds one.
    installed_plugins: { result: { keys: true, plugins: [], problem: null } },
    // Languages plugins bring (0.141.0): none, and the window in English.
    languages: { result: { languages: [], chosen: null } },
    words: { result: null },
    choose_language: { result: null },
    // What plugins' jobs did (0.139.0), asked once as the window starts: nothing yet.
    plugin_jobs: { result: [] },
    // What happened to plugins (0.140.0): nothing yet.
    plugin_diary: { result: [] },
    // A game's own tools (0.137.0): the kit is whole, as beside a repository, unless a test leaves some out.
    game_tools: { result: { switched_on: true, games: [] } },
    // The public list of plugins (0.136.0), never read yet unless a test says otherwise.
    plugin_list: {
      result: {
        switched_on: true,
        offers: { read: null, plugins: [] },
        status: { keys: true, plugins: [], problem: null },
      },
    },
    // Home's Workshop note (0.69.0) reads on every visit; a test that is not about it sees nothing waiting.
    publish_waiting: { result: { waiting: 0, mods: [] } },
    // Home's note after a crash (0.105.0) reads on every visit; a test that is not about it sees no crash and no look due.
    crash_status: {
      result: {
        lastShutdown: null,
        lastCheck: null,
        due: false,
        days: 3,
        dumps: [],
      },
    },
    // Home's Safe copies card (0.42.0) reads on every visit; a test that is not about it sees a game that lists none.
    safe_copies_status: { result: [] },
    // The page list's scan asks for the texts your players read (0.253.0); a test that is not about them sees a game with no table.
    texts_list: {
      result: { refusal: "no table says where the texts are", data: null },
    },
    // Home asks for design slices that need you (0.197.0); a test that is not about them sees a PC with no design lists.
    designs_list: { result: { repositories: [] } },
    // What only some games have on Game files, and a game's crashes on the Timeline (0.253.0): none, unless a test gives some.
    game_extras: { result: { starts: null, made: null, chart: null } },
    game_crashes: { result: { name: "", game: null, crashes: [], count: 0 } },
    // What is known about the things a page lists (0.253.0): nothing, unless a test gives some ("known_lines:versions").
    known_lines: { result: { read: "", things: [], limits: [] } },
    known_about: { result: { read: "", statements: [], limits: [] } },
    // The status bar's activity (0.86.0) is read every second on every page; a test that is not about it sees none yet.
    activity: { result: [] },
    // Whether a game runs (0.253.0), asked every few seconds: none does, unless a test says so.
    quiet_status: { result: { on: true, game: null } },
    // Every page's opening is timed (0.208.0); a test that is not about it hears nothing back.
    page_opening: { result: null },
    page_opened: { result: null },
    page_put_aside: { result: null },
    // Kept answers (0.116.0): a test that is not about them has none, so each page reads as before; reading ahead is on, as by
    // default, so the page list's numbers are read as before too; and the quick look has nothing to compare.
    kept_answer: { result: null },
    reading_ahead: { result: true },
    // Pages kept in memory (0.210.0): a test that is not about them keeps none, so each page reads as it opens.
    pages_kept: { result: 0 },
    // Where the last window was left and what was half written in it (0.248.0): nothing, unless a test keeps it (`remembering`).
    reopening_open: { result: nothingLeft },
    reopening_settled: { result: null },
    reopening_at: { result: null },
    unfinished_item: { result: null },
    // Closing the window (0.246.0): a test that is not about it is never asked. `closeTheWindow` in the page is the first close.
    watch_closing: { result: null },
    answer_closing: { result: null },
    closing_status: { result: { stays: true, withSystem: false } },
    // The note by e-mail (0.246.0), which Home asks about too: nothing set up, and off.
    note_mail_status: { result: noteMail() },
    look_for_changes: { result: {} },
    // The answers held in memory (0.213.0) are let go when the PC runs short of it.
    let_answers_go: { result: null },
    // The Memory page takes the key that marks from the game while a watch runs (0.98.0).
    memory_take_game_key: { result: null },
    memory_release_game_key: { result: null },
    // The window holds the key that records from the game while it runs (0.118.0).
    performance_take_game_key: { result: null },
    performance_release_game_key: { result: null },
    // Other pages tag mods and methods with what they cost, and Go to anything and Tests list recordings (0.119.0): a test that
    // is not about them sees a game whose tools have none.
    performance_costs: {
      result: { available: false, report: null, data: null, command_line: "" },
    },
    performance_list: {
      result: { available: false, report: null, data: null, command_line: "" },
    },
    // Search reads the person's own records beside the game's (0.253.0): a test that is not about them sees tools that cannot yet.
    search_own_build: {
      result: { available: false, data: null, command_line: "" },
    },
    search_own_sources: {
      result: { available: false, data: null, command_line: "" },
    },
    // Home's setup line (0.87.0) reads once; a test that is not about it sees everything here.
    setup_status: {
      result: {
        system: "windows",
        rows: [],
        repositories: [],
        games: 1,
        fetching: null,
      },
    },
    // Your code editor on Settings → Look and keys (0.147.0): a test that is not about it sees VS Code found and in use.
    editors_status: {
      result: {
        editors: [
          {
            id: "vscode",
            label: "Visual Studio Code",
            found: "C:/Sample/Code.exe",
            goesToLine: true,
            system: false,
          },
          {
            id: "system",
            label: "Your system's own choice",
            found: "",
            goesToLine: false,
            system: true,
          },
        ],
        chosen: null,
        inUse: "vscode",
      },
    },
    // Follow along (0.147.0) starts with the window: a test that is not about it has no editor, and follows by default.
    watch_editors: { result: null },
    follow_along_on: { result: true },
    editor_come_forward: { result: null },
    // A note handed to a session (0.225.0): a test that is not about it sees a computer with no editor for it.
    note_session_way: { result: { state: "no-editor" } },
    // What is worth saying once of the sessions (0.251.0): a test that is not about it has nothing said, and no kind switched off.
    notices_read: { result: { notices: [], putAway: 0, off: [], at: "" } },
    notices_off: { result: [] },
    // Handoffs that wait and messages left (0.244.0): a test that is not about them has none.
    handoffs_waiting: {
      result: {
        handoffs: [],
        projects: [],
        opensIn: "project",
        unread: [],
        maxName: 120,
        maxWords: 60000,
        way: { state: "no-editor" },
      },
    },
    handoffs_beside: { result: { handoffs: [] } },
    messages_list: { result: { messages: [], unread: [], maxLetters: 4000 } },
    // What next (0.250.0): a test that is not about it has no design lists, and nothing that needs the person.
    next_work: {
      result: {
        at: new Date(1_795_000_000_000).toISOString(),
        planAt: null,
        changed: false,
        lists: 0,
        maxTogether: 6,
        sorting: null,
        notPrepared: null,
        refused: [],
        waitingForGo: 0,
        needs: { items: [], count: 0, unread: 0 },
        groups: [],
        own: [],
        heldBack: [],
        unknown: [],
      },
    },
    how_far: { result: 1 },
    // Unlisted ideas (0.252.0): a test that is not about them has none.
    ideas_read: { result: { ideas: [], stand: 5 } },
    // The updater is read on About and Home (0.85.0); a test that is not about it sees this version as the newest.
    updates_status: { result: { state: "current", checked: 1_795_000_000 } },
    // The code colours in use are read at every start (0.77.0); a test that is not about them sees the theme's own.
    code_colours_status: {
      result: {
        chosen: "theme",
        sets: [],
        active: null,
        unreadable: [],
        fell_back: null,
      },
    },
    // And its daily run (0.44.0): not set, never run.
    safe_copies_daily: {
      result: {
        ok: true,
        title: "Daily safe copies: not set",
        refusal: null,
        data: {
          ok: true,
          schedule: { set: false, supported: true },
          next: null,
          last: null,
        },
      },
    },
    ...answers,
  };
  await page.addInitScript((given) => {
    const scope = window as unknown as Record<string, unknown>;
    scope.isTauri = true;
    let callbacks = 0;
    let events: { onmessage?: (message: unknown) => void } | undefined;
    const pause = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));
    scope.__TAURI_INTERNALS__ = {
      // A progress channel registers its callback here; the stand-in reaches the channel through the request instead.
      transformCallback: () => ++callbacks,
      invoke: async (
        command: string,
        args?: {
          top?: number;
          onProgress?: { onmessage?: (message: unknown) => void };
          onEvent?: { onmessage?: (message: unknown) => void };
          onClose?: { onmessage?: (message: unknown) => void };
        },
      ) => {
        // What each command was last asked with, for a test to read.
        ((scope.askedWith ??= {}) as Record<string, unknown>)[command] = args;
        const closing = args?.onClose;
        if (closing) scope.closeTheWindow = () => closing.onmessage?.(null);
        if (args?.onEvent) events = args.onEvent;
        const more = command === "run_report" && (args?.top ?? 0) > 100;
        // One command asked several kinds of question (connections) may have an answer for each kind: "command:kind"; a question
        // sent whole (the Explorer's) is told apart by its op.
        const asked = args as
          | {
              kind?: string;
              side?: string;
              value?: string | null;
              request?: { op?: string };
              command?: string;
              asked?: { report?: string | null };
            }
          | undefined;
        // The code viewer's two sides of a changed file (0.50.0) are told apart by their side.
        // A kept answer (0.116.0) is told apart by the reading it is for: "kept_answer:test_lists", and a report by its command
        // where a test has more than one (0.140.0).
        const kind =
          asked?.kind ??
          asked?.request?.op ??
          asked?.side ??
          // A plugin's own page asks several reports of one command (0.143.0): "ask_for_plugin_page:keep".
          asked?.asked?.report ??
          (command === "kept_answer" || command === "run_report"
            ? asked?.command
            : undefined);
        // One kind asked of several things (a file's names, 0.81.0) may have an answer for each: "command:kind:value".
        const answer =
          (kind && asked?.value
            ? given[`${command}:${kind}:${asked.value}`]
            : undefined) ??
          (kind ? given[`${command}:${kind}`] : undefined) ??
          given[more ? "run_report_more" : command];
        for (const message of answer.progress ?? []) {
          args?.onProgress?.onmessage?.(message);
          await pause(answer.pauseMs ?? 0);
        }
        for (const message of answer.events ?? []) {
          events?.onmessage?.(message);
          await pause(answer.pauseMs ?? 0);
        }
        if (answer.failure) throw answer.failure;
        return answer.result;
      },
    };
  }, withDefaults);
}

export const healthyKit: Answer = {
  result: { kit_version: "1.0.0", tools: 15 },
};

/** Every plugin that comes with the Companion (0.133.0), on because something uses it, but the ones a test says are off. */
export function pluginsWith(...off: string[]): Answer {
  return {
    result: [
      "agent-sessions",
      "workshop-publishing",
      "safe-copies",
      "rimworld",
    ].map((id) => ({
      id,
      choice: "found",
      on: !off.includes(id),
      signs: off.includes(id)
        ? []
        : [{ kind: "repository", what: "AGENTS.md", repository: "first-mods" }],
    })),
  };
}

/**
 * AI services (0.71.0): a model on this computer chosen and ready, a program you log in to that is here and logged in with a plan
 * (0.115.0), one that is not here, and a service charged per use with no key yet. Invented.
 */
export const sampleAiStatus = {
  services: [
    {
      id: "ollama",
      name: "Ollama",
      api: "openai",
      local: true,
      kind: "local",
      needsKey: false,
      key: { from: "none" },
      model: "sample-model:8b",
      found: true,
      get: null,
      tried: true,
      login: null,
      makes: [] as string[],
    },
    {
      id: "claude-code",
      name: "Claude Code",
      api: "program",
      local: false,
      kind: "program",
      needsKey: false,
      key: { from: "none" },
      model: "default",
      found: true,
      get: "Install Claude Code, then run claude once in a terminal and log in.",
      tried: false,
      login: { loggedIn: true, how: "plan", plan: "sample" },
      makes: [] as string[],
    },
    {
      id: "codex",
      name: "Codex",
      api: "program",
      local: false,
      kind: "program",
      needsKey: false,
      key: { from: "none" },
      model: null,
      found: false,
      get: "Install Codex, then run codex once in a terminal and sign in.",
      tried: false,
      login: null,
      makes: [] as string[],
    },
    {
      id: "anthropic",
      name: "Claude (Anthropic)",
      api: "anthropic",
      local: false,
      kind: "key",
      needsKey: true,
      key: { from: "none" },
      model: null,
      found: true,
      get: null,
      tried: true,
      login: null,
      makes: [] as string[],
    },
    {
      id: "openai",
      name: "OpenAI",
      api: "openai",
      local: false,
      kind: "key",
      needsKey: true,
      key: { from: "environment", variable: "SAMPLE_API_KEY" },
      model: null,
      found: true,
      get: null,
      tried: true,
      login: null,
      makes: ["Sample Picture"],
    },
    {
      id: "fal",
      name: "fal",
      api: "fal",
      local: false,
      kind: "makes",
      needsKey: true,
      key: { from: "none" },
      model: null,
      found: true,
      get: null,
      tried: true,
      login: null,
      makes: ["Sample Banana", "Sample Flux"],
    },
  ],
  chosen: "ollama",
  length: "short",
  onlineOn: false,
  keyStore: "Windows Credential Manager",
  ready: true,
  tools: true,
  modSettings: false,
  month: {
    month: "2026-11",
    answers: 3,
    inputTokens: 1200,
    outputTokens: 400,
    spent: 160_000,
  },
};

/** Nothing on this PC shows agent sessions at work, so their features are hidden. */
export const agentsHidden: Answer = pluginsWith("agent-sessions");

/** A made-up picture 8 x 4 pixels (0.53.0), handed over wherever a page reads a picture. */
export const SAMPLE_PNG = Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAECAYAAACzzX7wAAAAHElEQVR4nGNsaGj4z4AEGhoaGJH5TMgcbIByBQDwkwQIPakIVQAAAABJRU5ErkJggg==",
    "base64",
  ),
);

/** Chooses a game from the picker in the top bar (0.66.0: the games left the side column for it). */
export async function chooseGame(page: Page, name: string) {
  await page.getByRole("button", { name: /Looking at/ }).click();
  await page
    .locator("#game-picker-list")
    .getByRole("button", { name: new RegExp(name) })
    .click();
}

/** Opens a tab of the page shown (0.66.0), by the words it starts with: a tab with something waiting adds them to its name. */
export async function openTab(page: Page, name: string) {
  await page.getByRole("tab", { name: new RegExp(`^${name}`) }).click();
}

/** A made-up tone a quarter of a second long, as a 16-bit mono WAV at 8 kHz. */
export function toneWav(hz: number, amplitude: number): number[] {
  const rate = 8000;
  const frames = 2000;
  const bytes = Buffer.alloc(44 + frames * 2);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(36 + frames * 2, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++)
    bytes.writeInt16LE(
      Math.round(amplitude * 32767 * Math.sin((2 * Math.PI * hz * i) / rate)),
      44 + i * 2,
    );
  return Array.from(bytes);
}

/** The host's answer to a saved screen note. */
export const savedNote: Answer = {
  result: {
    id: "20261203-051200",
    folder: "C:/Sample/screen-notes/20261203-051200",
  },
};

/** Keeps the newest screen note the window sends, for `sentNote`. Called after `mockHost`, before the page opens. */
export async function keepSentNotes(page: Page) {
  await page.addInitScript(() => {
    const scope = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (c: string, a: unknown, o: unknown) => Promise<unknown>;
      };
      sentNote: Record<string, string> | null;
    };
    scope.sentNote = null;
    const invoke = scope.__TAURI_INTERNALS__.invoke;
    scope.__TAURI_INTERNALS__.invoke = (command, args, options) => {
      if (command === "save_screen_note") {
        const { headers } = options as { headers: Record<string, string> };
        scope.sentNote = JSON.parse(
          decodeURIComponent(headers["x-screen-note"]),
        );
      }
      return invoke(command, args, options);
    };
  });
}

/** The newest screen note the window sent, once it has sent one. */
export async function sentNote(page: Page): Promise<Record<string, string>> {
  const sent = await page.waitForFunction(
    () => (window as unknown as { sentNote: unknown }).sentNote,
  );
  return (await sent.jsonValue()) as Record<string, string>;
}

/** Presses one part's Ask a session, looks at the question it starts with, and closes the dialog again (0.132.0). */
export async function asks(page: Page, about: string, question: string) {
  await page
    .getByRole("button", {
      name: `Ask a session about ${about}`,
      exact: true,
    })
    .first()
    .click();
  const dialog = page.getByRole("dialog", {
    name: `A question about ${about}`,
  });
  await expect(dialog.getByLabel("What do you want to ask?")).toHaveValue(
    question,
  );
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
}

/** Goes to a page by the page list, turning it to the side the page is on first when another is shown (0.253.0). */
export async function toPage(page: Page, name: string) {
  const list = page.getByRole("navigation", { name: "Pages" });
  const row = list.getByRole("button", { name, exact: true });
  const sides = list.locator(".side");
  await list.getByRole("button", { name: "Home", exact: true }).waitFor();
  for (let side = 0; (await row.count()) === 0; side += 1) {
    if (side >= (await sides.count())) break;
    await sides.nth(side).click();
  }
  if ((await row.count()) === 0)
    await list.getByRole("button", { name: "Tools", exact: true }).click();
  await row.click();
}
