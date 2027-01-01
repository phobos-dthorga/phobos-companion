import { heard, started } from "../shell/progress";
import {
  buildOwn,
  readOwnAll,
  readOwnGroup,
  readOwnOverview,
} from "./desktopClient";
import { OWN_VIEW } from "./own";
import type {
  Asked,
  KitSource,
  Matches,
  Mode,
  Overview,
  SourceState,
} from "./types";

type Kit<T> = Asked<{ available: boolean; data: T; commandLine: string }>;

/**
 * The person's own records as the Search page holds them (0.253.0): asked beside the game's own search and never in its place, so neither
 * waits for the other. No game is in any of it.
 */
export class OwnRecords {
  built = $state<Kit<{ sources: SourceState[] }>>({ state: "reading" });
  progress = $state(started());
  times = $state(0);
  overview = $state<Kit<Overview> | null>(null);
  matches = $state<Kit<Matches> | null>(null);
  private overviewFor = "";
  private matchesFor = "";

  /** The tool kit is too old to search them. */
  get missing(): boolean {
    return this.built.state === "ready" && !this.built.value.available;
  }

  /** Each source's index, as the last build left it. */
  get indexes(): SourceState[] {
    return this.built.state === "ready" && this.built.value.available
      ? this.built.value.data.sources
      : [];
  }

  get sources(): KitSource[] {
    return this.overview?.state === "ready" && this.overview.value.available
      ? this.overview.value.data.sources
      : [];
  }

  /** Nothing to look for in the words, and those too short for Any letters. */
  get short(): { dropped: string[] } | null {
    return this.overview?.state === "ready" &&
      this.overview.value.available &&
      this.overview.value.data.short
      ? { dropped: this.overview.value.data.dropped }
      : null;
  }

  get count(): number {
    return this.sources.reduce((n, s) => n + s.count, 0);
  }

  title(id: string): string {
    return (
      [...this.sources, ...this.indexes].find((s) => s.id === id)?.title ?? id
    );
  }

  async build(rebuild: boolean, quiet = false): Promise<void> {
    if (!quiet) this.built = { state: "reading" };
    this.progress = started();
    this.built = await buildOwn(rebuild, (message) => {
      this.progress = heard(this.progress, message);
    });
    this.times++;
  }

  /** Counts for the words, asked again when they, how they match or the indexes change. */
  look(words: string, mode: Mode): void {
    const about = `${words}\n${mode}\n`;
    const key = `${about}${this.times}`;
    if (!words || this.built.state === "reading") {
      this.overview = null;
      this.overviewFor = "";
      return;
    }
    if (key === this.overviewFor) return;
    if (!this.overviewFor.startsWith(about))
      this.overview = { state: "reading" };
    this.overviewFor = key;
    void readOwnOverview(words, mode).then((answer) => {
      if (this.overviewFor === key) this.overview = answer;
    });
  }

  /** One repository's matches, or every match, a page at a time; nothing for another view. */
  list(
    view: string | null,
    words: string,
    mode: Mode,
    source: string,
    group: string,
    page: number,
  ): void {
    // Every match has no source or repository of its own, though a match open from it does.
    if (view === OWN_VIEW) source = group = "";
    const about = `${view}\n${words}\n${mode}\n${source}\n${group}\n${page}\n`;
    const key = `${about}${this.times}`;
    if (!view || !words || this.built.state === "reading") {
      this.matches = null;
      this.matchesFor = "";
      return;
    }
    if (key === this.matchesFor) return;
    if (!this.matchesFor.startsWith(about)) this.matches = { state: "reading" };
    this.matchesFor = key;
    const asked =
      view === OWN_VIEW
        ? readOwnAll(words, mode, page)
        : readOwnGroup(words, mode, source, group, page);
    void asked.then((answer) => {
      if (this.matchesFor === key) this.matches = answer;
    });
  }

  /** Lets the last answers go, so the next look asks again. */
  again(): void {
    this.overviewFor = "";
    this.matchesFor = "";
    this.times++;
  }
}
