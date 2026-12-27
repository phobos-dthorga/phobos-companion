import type {
  BatchPlan,
  Card,
  OnSteam,
  PageCard,
  PagePicture,
  PictureView,
  BatchResult,
  BatchRow,
  PendingRow,
  PublishingRepository,
  StatusRow,
  Visibility,
} from "./types";

/**
 * Each mod's card on the Publish page (0.69.0): where it stands on Steam and its one next step, from the kit's `status` and
 * `pending`, in publication order (dependencies first).
 */

/** The one next step a card offers. */
export type NextStep =
  /** The package is not ready: the kit says why. */
  | "fix"
  /** Something blocks it (a hold, a missing cover, a dependency not on Steam yet). */
  | "blocked"
  /** Your own Steam client says its item is gone (0.159.0): start it over, so the next upload makes a new item. */
  | "gone"
  /** Not on Steam yet: prepare, then upload privately. */
  | "create"
  /** On Steam with an older version: prepare, then send the update. */
  | "update"
  /** On Steam at this version, with a Workshop page changed since: the page can go alone (0.227.0). */
  | "page"
  /** On Steam, up to date, not public yet: after your subscription test, make it public. */
  | "public"
  /** Nothing to do. */
  | "done";

export type ModCard = {
  mod: string;
  version: string | null;
  itemId: string | null;
  uploadedVersion: string | null;
  visibility: Visibility | null;
  due: boolean;
  blockers: string[];
  error: string | null;
  requires: string[];
  /** What Steam last said of its item, or null when nobody asked about this number (0.159.0). */
  onSteam: OnSteam | null;
  step: NextStep;
};

/** The step a mod is at. A hold blocks everything but a private test, which the mod view still offers. */
export function nextStep(
  row: StatusRow,
  pending: PendingRow | undefined,
): NextStep {
  if (row.itemId && pending?.onSteam?.state === "gone") return "gone";
  // A page goes without the package, so a package that is not ready does not hide it.
  if (
    row.itemId &&
    pagesAlone(pending) &&
    (row.blockers.length === 0 || pending?.uploadedVisibility === "private")
  )
    return "page";
  if (row.package !== "ready" || row.error) return "fix";
  if (!row.itemId) return row.blockers.length > 0 ? "blocked" : "create";
  if (pending?.needsUpload)
    return row.blockers.length > 0 ? "blocked" : "update";
  if (pending?.uploadedVisibility !== "public") return "public";
  return "done";
}

/** Whether a mod's page alone waits: a version still to be sent takes its page along. */
function pagesAlone(pending: PendingRow | undefined): boolean {
  return !!pending && !pending.needsUpload && pending.page?.waiting === true;
}

/**
 * A card's page when it may be sent on its own (0.227.0), or null: it changed, or the tools can't tell which page Steam has; nothing is
 * wrong with it; and a hold is passed only while the item is private.
 */
export function pageToSend(card: Card | null): PageCard | null {
  const page = card?.page;
  if (!card?.itemId || !page || page.problem || !page.fingerprint) return null;
  if (!page.waiting && page.known) return null;
  if (card.hold && card.uploadedVisibility !== "private") return null;
  return page;
}

/** What changed on a page, as a message key and its count of pictures. */
export function pageChange(page: PageCard): { key: string; count: number } {
  const count = page.pictures.length;
  if (page.words)
    return {
      key:
        count > 0 ? "publish-page-changed-both" : "publish-page-changed-words",
      count,
    };
  return {
    key:
      count > 0
        ? "publish-page-changed-pictures"
        : "publish-page-changed-unknown",
    count,
  };
}

/** Every mod of a repository as a card, in the kit's order (dependencies first). */
export function cardsOf(repository: PublishingRepository): ModCard[] {
  if (repository.failure !== undefined) return [];
  const pending = new Map(repository.pending.mods.map((row) => [row.mod, row]));
  return repository.status.mods.map((row) => {
    const waiting = pending.get(row.mod);
    return {
      mod: row.mod,
      version: row.version ?? waiting?.version ?? null,
      itemId: row.itemId,
      uploadedVersion: waiting?.uploadedVersion ?? null,
      visibility: waiting?.uploadedVisibility ?? null,
      due: waiting?.needsUpload ?? false,
      blockers: row.blockers,
      error: row.error ?? null,
      requires: row.requires,
      onSteam: waiting?.onSteam ?? null,
      step: nextStep(row, waiting),
    };
  });
}

/** How many items of a repository have a newer version than the one on Steam, or a page changed since. */
export function waitingCount(repository: PublishingRepository): number {
  return repository.failure !== undefined
    ? 0
    : repository.pending.mods.filter(
        (row) => row.needsUpload || pagesAlone(row),
      ).length;
}

/** The mods whose item the owner's own Steam client last named gone: what Start over may take (0.159.0). */
export function goneOf(cards: ModCard[]): ModCard[] {
  return cards.filter(
    (c) => c.onSteam?.state === "gone" && c.onSteam.via === "client",
  );
}

/** What Steam last said of a card's item, as a message key, or null when nothing was asked (0.159.0). */
export function onSteamWords(c: ModCard): string | null {
  if (!c.itemId || !c.onSteam) return null;
  return ON_STEAM_WORDS[c.onSteam.state];
}

export const ON_STEAM_WORDS: Record<OnSteam["state"], string> = {
  live: "publish-on-steam-live",
  gone: "publish-on-steam-gone",
  hidden: "publish-on-steam-hidden",
  unknown: "publish-on-steam-unknown",
};

/** The step's words, as a message key. */
export const STEP_WORDS: Record<NextStep, string> = {
  fix: "publish-step-fix",
  blocked: "publish-step-blocked",
  gone: "publish-step-gone",
  create: "publish-step-create",
  update: "publish-step-update",
  page: "publish-step-page",
  public: "publish-step-public",
  done: "publish-step-done",
};

/** A visibility's words, as a message key. */
export const VISIBILITY_WORDS: Record<Visibility, string> = {
  private: "publish-visibility-private",
  friends: "publish-visibility-friends",
  unlisted: "publish-visibility-unlisted",
  public: "publish-visibility-public",
};

/** The mods a plan chose, in its order. */
export function chosenOf(plan: BatchPlan): string[] {
  return plan.mods.filter((row) => row.chosen).map((row) => row.mod);
}

/** The mods that would go up, in order. */
export function goingOf(plan: BatchPlan): BatchRow[] {
  return plan.mods.filter((row) => row.state === "go");
}

/** A choice with one mod ticked or unticked, kept in the plan's order. */
export function toggledIn(
  plan: BatchPlan,
  chosen: string[],
  mod: string,
): string[] {
  const next = new Set(chosen);
  if (next.has(mod)) next.delete(mod);
  else next.add(mod);
  return plan.mods.map((row) => row.mod).filter((name) => next.has(name));
}

/** Whether the plan shown is for this choice: the same mods and the same choice of going public. */
export function planFits(
  plan: BatchPlan,
  chosen: string[],
  publicToo: boolean,
): boolean {
  const shown = chosenOf(plan);
  return (
    plan.public === publicToo &&
    shown.length === chosen.length &&
    shown.every((mod) => chosen.includes(mod))
  );
}

/** A row's state in words, as a message key. */
export const BATCH_STATE_WORDS: Record<BatchRow["state"], string> = {
  go: "publish-batch-state-go",
  blocked: "publish-batch-state-blocked",
  "not-chosen": "publish-batch-state-not-chosen",
  nothing: "publish-batch-state-nothing",
};

/** How a mod that goes up goes, as a message key and its visibility. */
export function goesAs(row: BatchRow): { key: string; visibility: string } {
  const visibility = VISIBILITY_WORDS[row.sendAs ?? "private"];
  if (row.operation === "create")
    return { key: "publish-batch-goes-new", visibility };
  if (row.operation === "page")
    return { key: "publish-batch-goes-page", visibility };
  if (row.sendAs === "public" && row.visibility !== "public")
    return { key: "publish-batch-goes-public", visibility };
  return { key: "publish-batch-goes-update", visibility };
}

/** The mods of a batch that would become public. */
export function goingPublic(plan: BatchPlan): BatchRow[] {
  return goingOf(plan).filter(
    (row) => row.sendAs === "public" && row.visibility !== "public",
  );
}

/** What happened, in words, as a message key. */
export const OUTCOME_WORDS: Record<BatchResult["outcome"], string> = {
  sent: "publish-batch-outcome-sent",
  failed: "publish-batch-outcome-failed",
  skipped: "publish-batch-outcome-skipped",
  blocked: "publish-batch-outcome-blocked",
  "would-send": "publish-batch-outcome-would-send",
};

/** The one after (or before) an index in a list, wrapping round; the first when nothing is chosen. */
export function stepped<T>(list: T[], at: number, step: 1 | -1): T | undefined {
  if (list.length === 0) return undefined;
  if (at < 0) return list[0];
  return list[(at + step + list.length) % list.length];
}

/** The kit's words when a mod's only problem is release notes not yet written again (phobos-modkit `stage.py`). */
const STALE_NOTES = "generated release notes are stale";

/**
 * Whether a card's error only means its release notes need writing (0.165.2; the owner's screen note of 8 Dec 2026). Prepare
 * writes them, and so does Send several at once, so the card says so calmly instead of "Not ready to send".
 */
export function onlyStaleNotes(error: string | null | undefined): boolean {
  return !!error && error.includes(STALE_NOTES);
}

/**
 * How the preview draws each picture on a page (0.171.0): by its address, the repository's copy once the host handed it over, a note
 * while it is read or when it failed, and for an address with no repository file (or none named yet) the address alone, since the
 * Companion fetches nothing from the internet.
 */
export function pictureViews(
  pictures: PagePicture[] | undefined,
  sources: Record<string, string>,
  failures: Record<string, string>,
): Record<string, PictureView> {
  const views: Record<string, PictureView> = {};
  for (const { address, path } of pictures ?? [])
    views[address] =
      path === null
        ? { state: "elsewhere" }
        : sources[path]
          ? { state: "shown", source: sources[path] }
          : failures[path] !== undefined
            ? { state: "failed", reason: failures[path] }
            : { state: "loading" };
  return views;
}
