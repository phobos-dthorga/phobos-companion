import { readChanges, readCommits } from "../code/desktopClient";
import { readMods } from "../modlist/desktopClient";
import { askConnections } from "../connections/desktopClient";
import type { Found } from "../connections/types";
import type { GameHome } from "../home/types";
import { t } from "../i18n/runtime";
import { readCatalogue } from "../reports/desktopClient";
import { readSettings } from "../settings/desktopClient";
import { readTestLists } from "../tests/desktopClient";
import { readTimeline } from "../timeline/desktopClient";
import { readStatus } from "../memory/desktopClient";
import { readList } from "../performance/desktopClient";
import type { Summary } from "../performance/types";
import { formatStarted } from "../memory/presentation";
import type { StatusData } from "../memory/types";
import {
  fromActions,
  fromChanges,
  fromCode,
  fromCommits,
  fromMods,
  fromGuide,
  fromPages,
  fromPluginPages,
  fromReports,
  fromTabs,
  fromWatches,
  fromRecordings,
  fromSettings,
  fromTests,
  fromTimeline,
  type Candidate,
  type Kind,
} from "./goto";
import { hiddenPages } from "./hidden.svelte";
import { GUIDE_KIND_WORDS } from "../guide/entries";
import { guideEntries, pluginPages } from "../plugins/added.svelte";
import { pageServes } from "../home/kinds";

/**
 * What Go to anything searches (docs/cross-links.md, N2), gathered from the same readings the pages make: one place, so Go to
 * anything and the Search page (0.160.0), which counts the same things, never disagree. Moved here from GoTo.svelte.
 */
export type Source =
  | "version"
  | "test"
  | "fact"
  | "setting"
  | "report"
  | "watch"
  | "recording"
  | "mod"
  | "commit";

const SOURCES: Source[] = [
  "version",
  "test",
  "fact",
  "setting",
  "report",
  "watch",
  "recording",
  "mod",
  "commit",
];

/** Each source's kind, for words saying which could not be read. */
export const SOURCE_KIND: Record<Source, Kind> = {
  version: "version",
  test: "test",
  fact: "fact",
  setting: "setting",
  report: "report",
  watch: "watch",
  recording: "recording",
  mod: "mod",
  commit: "commit",
};

/** How long after the last key code is asked for. */
export const CODE_WAIT_MS = 350;

export class Gathered {
  loaded = $state<Record<Source, Candidate[] | "reading" | "failed">>(
    Object.fromEntries(SOURCES.map((s) => [s, "reading"])) as Record<
      Source,
      Candidate[] | "reading" | "failed"
    >,
  );
  code = $state<Candidate[]>([]);
  searchingCode = $state(false);
  private game: GameHome | null;
  private waiting: number | undefined;
  private asked = 0;

  constructor(game: GameHome | null) {
    this.game = game;
  }

  get reading(): boolean {
    return Object.values(this.loaded).some((v) => v === "reading");
  }

  /** The sources that could not be read. */
  get failed(): Source[] {
    return (Object.entries(this.loaded) as [Source, unknown][])
      .filter(([, v]) => v === "failed")
      .map(([k]) => k);
  }

  /** Every thing gathered, whatever is typed: pages, tabs, actions, the Guide, what the readings brought and code found. */
  get candidates(): Candidate[] {
    const game = this.game;
    return [
      ...fromPages(
        game?.id ?? null,
        (page) => t(`page-${page}`),
        hiddenPages(),
      ),
      ...fromPluginPages(
        game?.id ?? null,
        pluginPages(game?.id ?? null),
        (plugin) => t("plugin-page-from", { plugin }),
      ),
      ...fromTabs(
        game?.id ?? null,
        (page) => t(`page-${page}`),
        t,
        hiddenPages(),
      ),
      ...fromActions(
        game?.id ?? null,
        game && pageServes(game.kind, "explorer")
          ? [
              {
                label: t("explorer-look-action"),
                detail: t("page-explorer"),
                page: "explorer",
                focus: { start: "yes" },
              },
            ]
          : [],
      ),
      ...fromGuide(game?.id ?? null, guideEntries(), (kind) =>
        t(GUIDE_KIND_WORDS[kind as keyof typeof GUIDE_KIND_WORDS]),
      ),
      ...Object.values(this.loaded).flatMap((v) => (Array.isArray(v) ? v : [])),
      ...this.code,
    ];
  }

  private settle<T>(
    source: Source,
    answer: Promise<{ state: string } & Partial<T>>,
    read: (value: T) => Candidate[],
  ) {
    void answer.then((value) => {
      this.loaded[source] =
        value.state === "ready"
          ? read(value as T)
          : value.state === "browser"
            ? []
            : "failed";
    });
  }

  /** Reads every source once. */
  start() {
    const game = this.game;
    this.settle<{ list: { settings: Parameters<typeof fromSettings>[0] } }>(
      "setting",
      readSettings(),
      (v) => fromSettings(v.list.settings),
    );
    if (!game) {
      for (const source of SOURCES)
        if (source !== "setting") this.loaded[source] = [];
      return;
    }
    const id = game.id;
    this.settle<{ repositories: Parameters<typeof fromChanges>[1] }>(
      "version",
      readChanges(id),
      (v) => fromChanges(id, v.repositories),
    );
    this.settle<{ lists: Parameters<typeof fromTests>[1] }>(
      "test",
      readTestLists(id),
      (v) => fromTests(id, v.lists),
    );
    this.settle<{ timeline: { facts: Parameters<typeof fromTimeline>[1] } }>(
      "fact",
      readTimeline(id),
      (v) => fromTimeline(id, v.timeline.facts),
    );
    this.settle<{ entries: Parameters<typeof fromReports>[1] }>(
      "report",
      readCatalogue(id),
      (v) => fromReports(id, v.entries),
    );
    this.settle<{ status: StatusData | null }>(
      "watch",
      readStatus(id, null),
      (v) => fromWatches(id, v.status?.kept ?? [], formatStarted),
    );
    // 0.119.0: performance recordings, where the game's tools keep them.
    if (pageServes(game.kind, "performance"))
      this.settle<{ recordings: Summary[] }>("recording", readList(id), (v) =>
        fromRecordings(id, v.recordings),
      );
    else this.loaded.recording = [];
    // 0.110.0: the mods on this PC, where the game's list can be read, and each repository's newest commits.
    if (pageServes(game.kind, "modlist"))
      this.settle<{ listing: { mods: Parameters<typeof fromMods>[1] } }>(
        "mod",
        readMods(id),
        (v) =>
          fromMods(id, v.listing.mods, (m) =>
            [m.id, m.number, m.authors].filter(Boolean).join(" · "),
          ),
      );
    else this.loaded.mod = [];
    const repositories = game.repositories ?? [];
    void Promise.all(
      repositories.map((repository) => readCommits(id, repository, 0)),
    ).then((answers) => {
      this.loaded.commit = answers.every((a) => a.state === "failed")
        ? repositories.length
          ? "failed"
          : []
        : answers.flatMap((a) =>
            a.state === "ready"
              ? fromCommits(id, a.found.repository, a.found.commits)
              : [],
          );
    });
  }

  /** Code is searched as you type, a moment after the last key, in every repository of the game. */
  searchCode(query: string) {
    const game = this.game;
    const text = query.trim();
    window.clearTimeout(this.waiting);
    if (!game || text.length < 2 || text.startsWith("dthorga://")) {
      this.code = [];
      this.searchingCode = false;
      return;
    }
    const id = game.id;
    const repositories = game.repositories ?? [];
    this.waiting = window.setTimeout(async () => {
      const mine = ++this.asked;
      this.searchingCode = true;
      const answers = await Promise.all(
        repositories.map((repository) =>
          askConnections<Found>(id, repository, "find", text).then((a) =>
            a.state === "ready" && a.answer.ok
              ? fromCode(id, repository, a.answer.data.things)
              : [],
          ),
        ),
      );
      if (mine !== this.asked) return;
      this.code = answers.flat();
      this.searchingCode = false;
    }, CODE_WAIT_MS);
  }

  stop() {
    window.clearTimeout(this.waiting);
    this.asked++;
  }
}
