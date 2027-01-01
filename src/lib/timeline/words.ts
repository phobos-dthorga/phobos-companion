import { LOCALE, t } from "../i18n/runtime";
import { formatIsoDate, shortDay } from "../shell/dates";
import { formatSize } from "../shell/sizes";
import { isKnownKind, type Lane, type LaneCell } from "./presentation";
import type { Fact, FactKind } from "./types";

/** What the Timeline says of a fact, once for its chart and its days. */

/** A size the kit gave in bytes, in the units a person reads. */
function sizeOf(bytes: unknown): string {
  return formatSize(typeof bytes === "number" ? bytes : 0, LOCALE);
}

/** The words for each kind, with the key written out so the catalogue check can find it. */
const KIND_WORDS: Record<FactKind, (fact: Fact, count: number) => string> = {
  "product-started": (_, count) =>
    t("timeline-kind-product-started", { count }),
  "version-written": (_, count) =>
    t("timeline-kind-version-written", { count }),
  "entries-added": (_, count) => t("timeline-kind-entries-added", { count }),
  "entries-reworded": (_, count) =>
    t("timeline-kind-entries-reworded", { count }),
  "entries-removed": (_, count) =>
    t("timeline-kind-entries-removed", { count }),
  "version-removed": () => t("timeline-kind-version-removed"),
  "version-released": () => t("timeline-kind-version-released"),
  "product-renamed": (fact) =>
    t("timeline-kind-product-renamed", {
      was: fact.was ?? "",
      now: fact.now ?? "",
    }),
  "product-ended": (fact) =>
    fact.mergedInto
      ? t("timeline-kind-product-ended", { into: fact.mergedInto })
      : t("timeline-kind-product-ended-alone"),
  installed: () => t("timeline-kind-installed"),
  "went-back": () => t("timeline-kind-went-back"),
  "backed-up": () => t("timeline-kind-backed-up"),
  built: (fact) =>
    fact.ok === false
      ? t("timeline-kind-built-failed")
      : t("timeline-kind-built"),
  encoded: (fact, count) =>
    t("timeline-kind-encoded", { count: fact.mods?.length ?? count }),
  "setting-added": () => t("timeline-kind-setting-added"),
  "setting-removed": () => t("timeline-kind-setting-removed"),
  "setting-default": () => t("timeline-kind-setting-default"),
  "duplicates-removed": (_, count) =>
    t("timeline-kind-duplicates-removed", { count }),
  "backups-packed": (fact, count) =>
    t("timeline-kind-backups-packed", {
      count,
      before: sizeOf(fact.before),
      after: sizeOf(fact.after),
    }),
  "safe-copies": (fact) =>
    t("timeline-kind-safe-copies", {
      files: fact.files ?? 0,
      size: sizeOf(fact.bytes),
    }),
  "mod-list-change": (fact) =>
    t("timeline-kind-mod-list-change", { change: fact.change ?? "" }),
  "perf-recorded": (fact) =>
    t("timeline-kind-perf-recorded", {
      label: fact.label || fact.recording || "",
      finding: fact.finding ?? "",
    }),
  crashed: () => t("timeline-kind-crashed"),
  "memory-watched": (fact) =>
    t("timeline-kind-memory-watched", {
      label: fact.label || fact.watch || "",
    }),
};

export function kindWords(fact: Fact): string {
  // 0.117.1: a kind from a newer tool kit is named as the kit names it, never thrown on.
  return isKnownKind(fact.kind)
    ? KIND_WORDS[fact.kind](fact, fact.count ?? 0)
    : t("timeline-kind-other", { kind: String(fact.kind) });
}

/** What a fact says of itself: its version's opening words, whole since kit 1.375.2, else its commit's subject. */
export function aboutWords(fact: Fact): string {
  return fact.summary?.trim() || (fact.subject ?? "");
}

/** A mark's short name, for the key beside the overview and a day's sum. */
export const MARK_NAMES: Record<FactKind, string> = {
  "version-released": "timeline-mark-version-released",
  "product-ended": "timeline-mark-product-ended",
  installed: "timeline-mark-installed",
  "went-back": "timeline-mark-went-back",
  "version-written": "timeline-mark-version-written",
  "product-started": "timeline-mark-product-started",
  "product-renamed": "timeline-mark-product-renamed",
  "version-removed": "timeline-mark-version-removed",
  "entries-removed": "timeline-mark-entries-removed",
  "entries-reworded": "timeline-mark-entries-reworded",
  "entries-added": "timeline-mark-entries-added",
  "backed-up": "timeline-mark-backed-up",
  built: "timeline-mark-built",
  encoded: "timeline-mark-encoded",
  "setting-added": "timeline-mark-setting-added",
  "setting-removed": "timeline-mark-setting-removed",
  "setting-default": "timeline-mark-setting-default",
  "duplicates-removed": "timeline-mark-duplicates-removed",
  "backups-packed": "timeline-mark-backups-packed",
  "safe-copies": "timeline-mark-safe-copies",
  "mod-list-change": "timeline-mark-mod-list-change",
  "perf-recorded": "timeline-mark-perf-recorded",
  "memory-watched": "timeline-mark-memory-watched",
  crashed: "timeline-mark-crashed",
};

/** A kind's short name, or the kit's own word for one this page does not know. */
export const markName = (kind: string): string =>
  isKnownKind(kind) ? t(MARK_NAMES[kind]) : t("timeline-kind-other", { kind });

/** What a day's button on the chart says: the product, the day, the strongest thing and how much more there was. */
export function cellWords(name: string, day: string, cell: LaneCell): string {
  const top =
    cell.facts.find((fact) => fact.kind === cell.strongest) ?? cell.facts[0]!;
  return t("timeline-cell", {
    product: name,
    day,
    what: kindWords(top),
    more: cell.facts.length - 1,
  });
}

/**
 * A month over the chart's days: "Dec 2026", or "Dec" where there is no room for the year. Never "Dec 26", which reads as a day beside
 * the days' own numbers.
 */
export function monthWords(day: string, tight: boolean): string {
  const { date, month } = shortDay(`${day.slice(0, 7)}-01`);
  return tight
    ? month.replace(/\s*\d+$/, "")
    : formatIsoDate(`${day.slice(0, 7)}-01`)
        .slice(date.length)
        .trim();
}

/** Where a product's row ended, when it did. */
export const endWords = (lane: Lane): string =>
  !lane.ended
    ? ""
    : lane.mergedInto
      ? t("timeline-lane-merged", { into: lane.mergedInto })
      : t("timeline-lane-ended");

/** One setting's words: its label, or its key where the settings window's label is not known, and what happened to it. */
export function settingWords(fact: Fact): string {
  const name = fact.label || fact.key || "";
  return fact.kind === "setting-default"
    ? t("timeline-setting-default", {
        name,
        before: fact.before ?? "",
        after: fact.after ?? "",
      })
    : fact.kind === "setting-removed"
      ? t("timeline-setting-removed", { name, before: fact.before ?? "" })
      : t("timeline-setting-added", { name, after: fact.after ?? "" });
}

/** How many of each kind a commit's settings row holds, in words. */
export function settingsHead(facts: Fact[]): string {
  const count = (kind: FactKind) => facts.filter((f) => f.kind === kind).length;
  return t("timeline-settings-row", {
    added: count("setting-added"),
    changed: count("setting-default"),
    removed: count("setting-removed"),
  });
}

/** The words for several mods done together. */
export function batchWords(kind: FactKind, count: number): string {
  if (kind === "backed-up") return t("timeline-batch-backed-up", { count });
  if (kind === "went-back") return t("timeline-batch-went-back", { count });
  return t("timeline-batch-installed", { count });
}
