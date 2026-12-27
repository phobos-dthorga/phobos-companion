import type { SentEditing } from "../notes/editing";
import type { Failed } from "../shell/types";

/** The lines an AI program needs to start the kit's MCP server: the kit's `mcp setup` (0.70.0, `docs/ai.md`, A1). */
export type AiProgramsSetup = {
  name: string;
  command: string;
  args: string[];
  env: Record<string, string>;
  /** The server list most programs keep (Claude Desktop, LM Studio, Gemini CLI and others), as JSON text. */
  serversJson: string;
  /** Claude Code's command, run once in a terminal. */
  claudeCode: string;
};

export type AiProgramsReading =
  | { state: "reading" }
  | { state: "browser" }
  | { state: "ready"; setup: AiProgramsSetup }
  | Failed;

/** Where a service's key comes from now (0.71.0). The key itself never reaches the window. */
export type AiKeySource =
  | { from: "environment"; variable: string }
  | { from: "store" }
  | { from: "none" };

export type AiLength = "short" | "medium" | "long";

/** Settings' three groups, in order (0.115.0): on this computer, a program the person logs in to, a service charged per use. */
/** `makes` is a service only plugins' jobs ask, for pictures or sounds (0.142.0): it has a key, and answers no question. */
export type AiKind = "local" | "program" | "key" | "makes";

/** What a program's own login check said (0.115.0): only these three facts are read from it. */
export type AiLogin = {
  loggedIn: boolean;
  how: "plan" | "key" | "unknown";
  /** The plan's name as the program gave it, such as "max". */
  plan: string | null;
};

export type AiServiceStatus = {
  id: string;
  name: string;
  api: "anthropic" | "openai" | "program" | "fal" | "elevenlabs";
  /** It runs on this computer: nothing leaves it, and it needs no key. */
  local: boolean;
  kind: AiKind;
  needsKey: boolean;
  key: AiKeySource;
  model: string | null;
  /** For a program: whether it is on this computer. Always true for the other kinds. */
  found: boolean;
  /** For a program: where to get it, in words. */
  get: string | null;
  /** For a program: whether it has been tried with the Companion. Always true for the other kinds. */
  tried: boolean;
  /** For a program: what its login check said, once looked at in this run. */
  login: AiLogin | null;
  /** The pictures and sounds a plugin's job may ask it for, by name (0.142.0). */
  makes: string[];
};

export type AiMonth = {
  month: string;
  answers: number;
  inputTokens: number;
  outputTokens: number;
  /** What the services charged, as far as the Companion knows their prices, in millionths of a US dollar (0.142.0). */
  spent: number;
};

/** AI services for help on pages (0.71.0, `docs/ai.md`, A2), as the host keeps them. */
export type AiStatus = {
  services: AiServiceStatus[];
  chosen: string | null;
  length: AiLength;
  /** Whether the model may ask the tool kit's reports while it answers (0.73.0). */
  tools: boolean;
  /** Whether an AI that asks the reports may read mods' saved settings too (0.226.0); off until switched on. */
  modSettings: boolean;
  /** Whether AI services is on in Settings → Going online. */
  onlineOn: boolean;
  /** The key store's name, or null when this computer has none the program can use. */
  keyStore: string | null;
  ready: boolean;
  month: AiMonth;
};

export type AiStatusReading =
  | { state: "reading" }
  | { state: "browser" }
  | { state: "ready"; status: AiStatus }
  | Failed;

/** A question of the person's own about a part of a page (0.144.0): their words, and that part's text as it stood on screen. */
export type AiQuestion = {
  game: string;
  page: string;
  /** The part's name in words; the page's own where the question is about all of it. */
  about: string;
  address: string;
  words: string;
  shown: string;
  /** The text being edited there, where the page has an editor of its own (0.225.0). */
  editing: SentEditing | null;
};

/** What a press of Send would send, built and shown by the host first. */
export type AiPrepared = {
  id: number;
  what: string;
  service: string;
  model: string;
  local: boolean;
  /** Which kind of service answers (0.115.0). */
  kind: AiKind;
  /** Whether this question is charged per use: a key, or a program whose login check said it uses one. */
  charged: boolean;
  /** Whether the model may ask the tool kit's reports (0.73.0). */
  tools: boolean;
  instruction: string;
  text: string;
  characters: number;
};

export type AiStop = "finished" | "calling" | "cut" | "refused" | "failed";

export type AiAnswer = {
  text: string;
  stop: AiStop;
  problem: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
};

/** A report the model asked for (0.73.0): what it asked in a few words, the tool kit's answer, and whether it was sent. */
export type AiCallView = {
  tool: string;
  summary: string;
  text: string;
  characters: number;
  failed: boolean;
  sent: boolean;
};

/** What the window hears while an answer comes. */
export type AiEvent =
  { kind: "text"; text: string } | { kind: "call"; call: AiCallView };

/** Where a question stands after Send or a yes: answered, or waiting on the person for an online model's report. */
export type AiStep =
  | {
      step: "answered";
      answer: AiAnswer;
      calls: AiCallView[];
      toolsUnavailable: boolean;
    }
  | { step: "waiting"; call: AiCallView; calls: AiCallView[] };
