import { describe, expect, it } from "vitest";
import {
  cardsOf,
  chosenOf,
  goesAs,
  goingOf,
  goingPublic,
  goneOf,
  nextStep,
  onSteamWords,
  pageChange,
  pageToSend,
  pictureViews,
  planFits,
  toggledIn,
  waitingCount,
  onlyStaleNotes,
} from "./presentation";

describe("release notes that only need writing again (0.165.2)", () => {
  it("is told apart from a real refusal", () => {
    expect(
      onlyStaleNotes(
        "PhobosFramework: generated release notes are stale; write them again",
      ),
    ).toBe(true);
    expect(onlyStaleNotes("Work on it is not committed")).toBe(false);
    expect(onlyStaleNotes(null)).toBe(false);
  });
});
import type {
  BatchPlan,
  BatchRow,
  Card,
  PageCard,
  PendingRow,
  PublishingRepository,
  StatusRow,
} from "./types";

const row = (mod: string, more: Partial<StatusRow> = {}): StatusRow => ({
  mod,
  version: "1.0.0",
  itemId: null,
  operation: "create",
  package: "ready",
  blockers: [],
  requires: [],
  ...more,
});

const waiting = (mod: string, more: Partial<PendingRow> = {}): PendingRow => ({
  mod,
  version: "1.0.0",
  itemId: null,
  uploadedVersion: null,
  uploadedVisibility: null,
  needsUpload: false,
  ...more,
});

describe("each mod's next step", () => {
  it("is fixing first, then what blocks it", () => {
    expect(
      nextStep(
        row("A", { package: "not ready", error: "stale notes" }),
        undefined,
      ),
    ).toBe("fix");
    expect(nextStep(row("A", { blockers: ["Held"] }), waiting("A"))).toBe(
      "blocked",
    );
  });

  it("goes from a new item to an update to public to done", () => {
    expect(nextStep(row("A"), waiting("A"))).toBe("create");
    const onSteam = { itemId: "3900000001" };
    expect(
      nextStep(
        row("A", onSteam),
        waiting("A", {
          ...onSteam,
          needsUpload: true,
          uploadedVisibility: "private",
        }),
      ),
    ).toBe("update");
    expect(
      nextStep(
        row("A", onSteam),
        waiting("A", {
          ...onSteam,
          uploadedVersion: "1.0.0",
          uploadedVisibility: "private",
        }),
      ),
    ).toBe("public");
    expect(
      nextStep(
        row("A", onSteam),
        waiting("A", {
          ...onSteam,
          uploadedVersion: "1.0.0",
          uploadedVisibility: "public",
        }),
      ),
    ).toBe("done");
  });
});

describe("a repository's cards", () => {
  const repository: PublishingRepository = {
    repository: "mods",
    status: {
      game: "Sample",
      appId: "100",
      mods: [
        row("Base"),
        row("Content", {
          requires: ["Base"],
          blockers: ["Base has no published item ID yet"],
        }),
      ],
    },
    pending: { mods: [waiting("Base"), waiting("Content")] },
  };

  it("keeps the kit's order and joins what waits", () => {
    const cards = cardsOf(repository);
    expect(cards.map((c) => [c.mod, c.step])).toEqual([
      ["Base", "create"],
      ["Content", "blocked"],
    ]);
    expect(waitingCount(repository)).toBe(0);
  });

  it("shows nothing for a repository that could not be read", () => {
    expect(cardsOf({ repository: "x", failure: "broken" })).toEqual([]);
    expect(waitingCount({ repository: "x", failure: "broken" })).toBe(0);
  });
});

const batchRow = (mod: string, more: Partial<BatchRow> = {}): BatchRow => ({
  mod,
  version: "1.1.0",
  title: mod,
  itemId: "3900000001",
  uploadedVersion: "1.0.0",
  visibility: "private",
  hold: null,
  requires: [],
  waiting: true,
  chosen: true,
  state: "go",
  operation: "update",
  sendAs: "private",
  pastHold: false,
  blockers: [],
  notes: [],
  ...more,
});

const plan = (mods: BatchRow[], publicToo = false): BatchPlan => ({
  public: publicToo,
  build: true,
  mods,
  order: mods.filter((m) => m.state === "go").map((m) => m.mod),
  checks: { installed: "on", verdicts: "off" },
  fingerprint: "f00d",
});

describe("a batch's plan (0.156.0)", () => {
  const shown = plan([
    batchRow("Base"),
    batchRow("Content", { requires: ["Base"], sendAs: "public" }),
    batchRow("Other", { chosen: false, state: "not-chosen" }),
    batchRow("New", { itemId: null, operation: "create" }),
  ]);

  it("knows which mods it chose and which go", () => {
    expect(chosenOf(shown)).toEqual(["Base", "Content", "New"]);
    expect(goingOf(shown).map((r) => r.mod)).toEqual([
      "Base",
      "Content",
      "New",
    ]);
    expect(goingPublic(shown).map((r) => r.mod)).toEqual(["Content"]);
  });

  it("ticks and unticks in the plan's order", () => {
    expect(toggledIn(shown, ["Content", "Base"], "Other")).toEqual([
      "Base",
      "Content",
      "Other",
    ]);
    expect(toggledIn(shown, ["Base", "Content"], "Base")).toEqual(["Content"]);
  });

  it("fits only the same mods and the same choice of going public", () => {
    expect(planFits(shown, ["New", "Base", "Content"], false)).toBe(true);
    expect(planFits(shown, ["Base", "Content"], false)).toBe(false);
    expect(planFits(shown, ["Base", "Content", "New"], true)).toBe(false);
  });

  it("says how each goes", () => {
    expect(goesAs(shown.mods[0]).key).toBe("publish-batch-goes-update");
    expect(goesAs(shown.mods[1]).key).toBe("publish-batch-goes-public");
    expect(goesAs(shown.mods[3]).key).toBe("publish-batch-goes-new");
    expect(goesAs({ ...shown.mods[0], operation: "page" }).key).toBe(
      "publish-batch-goes-page",
    );
  });
});

describe("a Workshop page on its own (0.227.0)", () => {
  const page: PageCard = {
    waiting: true,
    known: true,
    words: true,
    pictures: ["workshop/A/images/header.png"],
    tag: "A-v1.0.0-page2",
    modFiles: false,
    why: null,
    problem: null,
    fingerprint: "0123456789abcdef",
    bytes: 900,
  };
  const card = (more: Partial<Card> = {}): Card => ({
    mod: "A",
    itemId: "3900000001",
    uploadedVersion: "1.0.0",
    uploadedVisibility: "public",
    hold: null,
    requires: [],
    itemUrl: null,
    receipts: [],
    reminders: [],
    page,
    ...more,
  });
  const onSteam = { itemId: "3900000001" };

  it("is the next step only at the version Steam has", () => {
    const sent = { ...onSteam, uploadedVisibility: "public" as const, page };
    expect(nextStep(row("A", onSteam), waiting("A", sent))).toBe("page");
    expect(
      nextStep(row("A", onSteam), waiting("A", { ...sent, needsUpload: true })),
    ).toBe("update");
    expect(
      nextStep(
        row("A", { ...onSteam, blockers: ["Held"] }),
        waiting("A", sent),
      ),
    ).not.toBe("page");
    expect(
      nextStep(
        row("A", onSteam),
        waiting("A", { ...sent, page: { ...page, waiting: false } }),
      ),
    ).toBe("done");
  });

  it("counts among what waits", () => {
    expect(
      waitingCount({
        repository: "mods",
        status: { game: "Sample", appId: "100", mods: [row("A", onSteam)] },
        pending: { mods: [waiting("A", { ...onSteam, page }), waiting("B")] },
      }),
    ).toBe(1);
  });

  it("can be sent when it changed or nobody can tell, never with a problem or past a public item's hold", () => {
    expect(pageToSend(card())).toBe(page);
    expect(pageToSend(null)).toBeNull();
    expect(pageToSend(card({ page: undefined }))).toBeNull();
    const with_ = (more: Partial<PageCard>) =>
      pageToSend(card({ page: { ...page, ...more } }));
    expect(with_({ waiting: false })).toBeNull();
    expect(with_({ waiting: false, known: false })).not.toBeNull();
    expect(with_({ problem: "not committed", fingerprint: null })).toBeNull();
    expect(pageToSend(card({ hold: "Held" }))).toBeNull();
    expect(
      pageToSend(card({ hold: "Held", uploadedVisibility: "private" })),
    ).toBe(page);
  });

  it("says what changed", () => {
    expect(pageChange(page)).toEqual({
      key: "publish-page-changed-both",
      count: 1,
    });
    expect(pageChange({ ...page, pictures: [] }).key).toBe(
      "publish-page-changed-words",
    );
    expect(pageChange({ ...page, words: false }).key).toBe(
      "publish-page-changed-pictures",
    );
  });
});

describe("an item Steam no longer has (0.159.0)", () => {
  const item = { itemId: "3900000001" };
  const said = (
    state: "live" | "gone" | "hidden",
    via: "client" | "public",
  ) => ({
    state,
    words: "",
    via,
    at: "2026-12-07T09:00:00+11:00",
    result: state === "live" ? 1 : 9,
  });
  const repository = (
    onSteam: ReturnType<typeof said> | null,
  ): PublishingRepository => ({
    repository: "repo",
    status: { game: "RimWorld", appId: "294100", mods: [row("A", item)] },
    pending: {
      mods: [waiting("A", { ...item, uploadedVisibility: "private", onSteam })],
    },
  });

  it("is gone, ahead of every other step, only on its own client's word", () => {
    const gone = cardsOf(repository(said("gone", "client")));
    expect(gone[0].step).toBe("gone");
    expect(goneOf(gone).map((c) => c.mod)).toEqual(["A"]);
    expect(onSteamWords(gone[0])).toBe("publish-on-steam-gone");
  });

  it("is only hidden on the public pages, and never started over from them", () => {
    const hidden = cardsOf(repository(said("hidden", "public")));
    expect(hidden[0].step).toBe("public");
    expect(goneOf(hidden)).toEqual([]);
    expect(onSteamWords(hidden[0])).toBe("publish-on-steam-hidden");
    expect(onSteamWords(cardsOf(repository(null))[0])).toBeNull();
  });
});

describe("the preview's pictures", () => {
  it("shows the repository's copy once read, says why otherwise", () => {
    const pictures = [
      { address: "https://r/a.png", path: "w/a.png" },
      { address: "https://r/b.png", path: "w/b.png" },
      { address: "https://r/c.png", path: "w/c.png" },
      { address: "https://else/d.png", path: null },
    ];
    expect(
      pictureViews(pictures, { "w/a.png": "blob:a" }, { "w/c.png": "gone" }),
    ).toEqual({
      "https://r/a.png": { state: "shown", source: "blob:a" },
      "https://r/b.png": { state: "loading" },
      "https://r/c.png": { state: "failed", reason: "gone" },
      "https://else/d.png": { state: "elsewhere" },
    });
    expect(pictureViews(undefined, {}, {})).toEqual({});
  });
});
