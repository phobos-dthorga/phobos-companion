import { LOCALE } from "../i18n/runtime";
import type { ProgressMessage } from "../shell/progress";
import { luminance } from "../theme/contrast";
import { ALL_ROLES, validColour } from "../theme/presentation";
import type { PluginJob } from "./types";

/**
 * The window's side of the door to a plugin's own page (0.135.0, `docs/plugins.md`, slice 3); the page's side is
 * `src-tauri/src/plugin_frame_door.js`. A page is told how the window looks and which game is shown, and may ask for its own
 * plugin's reports. **Nothing else it says does anything**: it can press none of the Companion's buttons or keys, and what it asks
 * is checked by the host, which knows by itself whose page is open.
 */
export type PageContext = {
  format: 1;
  language: string;
  dark: boolean;
  colourAmount: string;
  colours: Record<string, string>;
  game: { id: string; name: string } | null;
  page: string;
  /** Its own plugin's settings as they stand, by name (0.140.0). */
  settings: Record<string, unknown>;
  /** Its own plugin's jobs, the newest first, and how each stands (0.139.0). */
  jobs: { id: string; title: string; how: PluginJob["how"] }[];
};

/** What a page asks of its own plugin's tools, as it said it: the host reads it strictly. */
export type PageAsk = {
  command: string;
  report: string | null;
  top: number | null;
  input: unknown;
};

/** The job a page asks its own plugin to plan (0.139.0). The person answers the plan in the Companion's window, never in the page. */
export type PlanAsk = { command: string; job: string; input: unknown };

/** What became of a plan: the job it began, or null when the person said no; or why there was none. */
export type Planned =
  | { state: "ready"; began: { id: string } | null }
  | { state: "failed"; why: string };

/** One of the plugin's reports, as its page is given it. */
export type PageAnswer = { report: unknown; data: unknown };

export type AskedForPage =
  { state: "ready"; answer: PageAnswer } | { state: "failed"; why: string };

export type Door = {
  /** Tells the page how things stand again: the game shown or the theme changed. */
  tell: () => void;
  close: () => void;
};

/** How the window looks now, for a page to draw itself the same: the theme's colours by role, from the window's own root. */
export function looks(
  root: HTMLElement = document.documentElement,
): Pick<PageContext, "language" | "dark" | "colourAmount" | "colours"> {
  const colours: Record<string, string> = {};
  for (const role of ALL_ROLES) {
    const value = root.style
      .getPropertyValue(`--colour-${role.replaceAll("_", "-")}`)
      .trim();
    if (validColour(value)) colours[role] = value;
  }
  return {
    language: LOCALE,
    dark: !colours.canvas || luminance(colours.canvas) < 0.2,
    colourAmount: root.dataset.colour ?? "medium",
    colours,
  };
}

/** A page's request as the host takes it, or null for anything that is not one. */
export function asked(data: unknown): { id: number; asked: PageAsk } | null {
  const said = data as { id?: unknown; asked?: Record<string, unknown> } | null;
  const from = said?.asked;
  if (typeof said?.id !== "number" || typeof from?.command !== "string")
    return null;
  return {
    id: said.id,
    asked: {
      command: from.command,
      report: typeof from.report === "string" ? from.report : null,
      top: Number.isInteger(from.top) ? Math.max(1, from.top as number) : null,
      input: from.input ?? null,
    },
  };
}

/** A page's request to plan a job, as the host takes it, or null for anything that is not one. */
export function plans(data: unknown): { id: number; asked: PlanAsk } | null {
  const said = data as { id?: unknown; asked?: Record<string, unknown> } | null;
  const from = said?.asked;
  if (
    typeof said?.id !== "number" ||
    typeof from?.command !== "string" ||
    typeof from.job !== "string"
  )
    return null;
  return {
    id: said.id,
    asked: {
      command: from.command,
      job: from.job,
      input: from.input ?? null,
    },
  };
}

/**
 * Opens the door to the page in a frame: each document that says hello from that frame, and from nowhere else, gets a line of its
 * own. `leave` is the page giving the keyboard back.
 */
export function openDoor(
  frame: HTMLIFrameElement,
  with_: {
    context: () => PageContext;
    ask: (
      asked: PageAsk,
      onProgress: (progress: ProgressMessage) => void,
    ) => Promise<AskedForPage>;
    plan: (
      asked: PlanAsk,
      onProgress: (progress: ProgressMessage) => void,
    ) => Promise<Planned>;
    leave: () => void;
  },
): Door {
  let line: MessagePort | null = null;
  const tell = () =>
    line?.postMessage({ kind: "context", context: with_.context() });

  async function hear(own: MessagePort, data: unknown) {
    const kind = (data as { kind?: unknown } | null)?.kind;
    if (kind === "leave") with_.leave();
    // What a reading waits for names the Companion's other readings, which are not a plugin's to hear of.
    const progressOf = (id: number) => (progress: ProgressMessage) => {
      const { waiting: _, ...told } = progress;
      own.postMessage({ kind: "progress", id, progress: told });
    };
    if (kind === "plan") {
      const request = plans(data);
      if (!request) return;
      const { id } = request;
      const planned = await with_.plan(request.asked, progressOf(id));
      own.postMessage(
        planned.state === "ready"
          ? { kind: "answer", id, answer: planned.began }
          : { kind: "failed", id, why: planned.why },
      );
      return;
    }
    if (kind !== "ask") return;
    const request = asked(data);
    if (!request) return;
    const { id } = request;
    const answer = await with_.ask(request.asked, progressOf(id));
    own.postMessage(
      answer.state === "ready"
        ? { kind: "answer", id, answer: answer.answer }
        : { kind: "failed", id, why: answer.why },
    );
  }

  const greeted = (event: MessageEvent) => {
    const page = frame.contentWindow;
    if (!page || event.source !== page) return;
    if ((event.data as { companion?: unknown })?.companion !== "hello") return;
    line?.close();
    const { port1, port2 } = new MessageChannel();
    line = port1;
    port1.onmessage = (message) => void hear(port1, message.data);
    // A page held in its frame has no origin to name; only this frame's own window hears this.
    page.postMessage({ companion: "door" }, "*", [port2]);
    tell();
  };
  window.addEventListener("message", greeted);
  return {
    tell,
    close: () => {
      window.removeEventListener("message", greeted);
      line?.close();
      line = null;
    },
  };
}
