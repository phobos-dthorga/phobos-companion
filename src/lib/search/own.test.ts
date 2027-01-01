import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  further,
  isOwn,
  isPrivate,
  leavesPage,
  MOST,
  OWN_SOURCES,
  ownCounted,
  ownEditor,
  ownIn,
  ownOff,
  ownPlace,
  START,
  STEP,
  whereWords,
} from "./own";
import { hasFilter, KIT_SOURCES, plainWords } from "./presentation";
import type { KitSource, OpenedPart, OwnTarget } from "./types";

// As phobos-modkit's record-search and private-search print them (1.394.0).
const doc: OwnTarget = {
  kind: "doc",
  repository: "iron-works",
  game: "first",
  path: "docs/works.md",
  line: 5,
  title: "Steel works",
  above: [],
};
const entry: OwnTarget = {
  kind: "entry",
  repository: "iron-works",
  game: "tools",
  changelog: "CHANGELOG.md",
  product: "Works",
  version: "0.2.0",
  section: "Added",
  lead: "The crane lifts a slab.",
  title: "Works 0.2.0",
};
const card: OwnTarget = {
  kind: "card",
  repository: "iron-works",
  id: "crane-height",
  standing: true,
  title: "How high is the crane?",
  asked: "2026-12-01",
  at: null,
};
const chat: OwnTarget = {
  kind: "chat",
  program: "claude-code",
  session: "one",
  title: "Lifting a slab",
  began: "2026-12-31T10:00:00Z",
  at: "2026-12-31T10:00:00Z",
  who: "person",
};

const source = (more: Partial<KitSource>): KitSource => ({
  id: "records",
  title: "Records",
  context: "records",
  asked: true,
  available: true,
  built: true,
  count: 1,
  groups: [],
  ...more,
});

describe("the person's own records on the Search page", () => {
  it("are never taken for a game's source, and belong to Records and Everywhere alone", () => {
    for (const id of OWN_SOURCES) {
      expect(isOwn(id)).toBe(true);
      expect((KIT_SOURCES as readonly string[]).includes(id)).toBe(false);
    }
    expect(isOwn("save")).toBe(false);
    expect(
      (
        ["page", "play", "code", "help", "records", "everywhere"] as const
      ).filter(ownIn),
    ).toEqual(["records", "everywhere"]);
  });

  it("counts what has matches or no index yet, and says apart what is switched off", () => {
    const sources = [
      source({}),
      source({ id: "answers", count: 0 }),
      source({ id: "notes", count: 0, built: false }),
      source({ id: "chats", count: 0, available: false, off: true }),
    ];
    expect(ownCounted(sources).map((s) => s.id)).toEqual(["records", "notes"]);
    expect(ownOff(sources).map((s) => s.id)).toEqual(["chats"]);
  });

  it("opens a standing card on Decisions and a changelog entry on Changes, in the game that lists it", () => {
    expect(ownPlace(card, "first", null)).toMatchObject({
      page: "decisions",
      focus: { decision: "iron-works/crane-height" },
    });
    const where = ownPlace(entry, "first", "**The crane lifts a slab.** It…");
    expect(where).toMatchObject({
      page: "changes",
      game: "tools",
      focus: { repository: "iron-works", changelog: "CHANGELOG.md" },
      dialog: {
        kind: "code",
        request: {
          product: "Works",
          entry: {
            version: "0.2.0",
            section: "Added",
            text: "**The crane lifts a slab.** It…",
          },
        },
      },
    });
    expect([card, entry].map(leavesPage)).toEqual([true, true]);
  });

  it("opens everything else on the page itself: a record, a note, a conversation, a card that was taken off", () => {
    for (const target of [doc, chat, { ...card, standing: false }]) {
      expect(leavesPage(target)).toBe(false);
      expect(ownPlace(target, "first", "words")).toBeNull();
    }
    expect(ownPlace(entry, "first", null)).toBeNull();
  });

  it("gives a section's file and line to the editor, and nothing else has one", () => {
    expect(ownEditor(doc, null)).toEqual({
      game: "first",
      repository: "iron-works",
      file: "docs/works.md",
      line: 5,
    });
    expect(ownEditor({ ...doc, game: null }, null)).toBeNull();
    expect(ownEditor(chat, "first")).toBeNull();
  });

  it("shows more on one side, and goes on from the outermost entry once it holds all it may", () => {
    const items = [3, 9, 12].map((spot) => ({ spot })) as OpenedPart[];
    expect(further("before", START, items)).toEqual({
      shown: { before: START.before + STEP, after: START.after },
      spot: null,
    });
    const full = { before: MOST, after: MOST };
    expect(further("before", full, items).spot).toBe(3);
    expect(further("after", full, items)).toEqual({
      shown: { before: STEP, after: STEP },
      spot: 12,
    });
  });

  it("says where each stands, with its day where it has one", () => {
    expect(whereWords(doc)).toEqual({
      key: "own-search-where-doc",
      facts: { path: "docs/works.md", line: 5 },
      when: null,
    });
    expect(whereWords(card).key).toBe("own-search-where-waiting");
    expect(
      whereWords({ ...card, standing: false, at: "2026-12-02" }),
    ).toMatchObject({ key: "own-search-where-answered", when: "2026-12-02" });
    expect(whereWords({ ...chat, title: "" }).key).toBe(
      "own-search-where-chat-unnamed",
    );
  });

  it("knows repo: as a filter", () => {
    expect(hasFilter("repo:iron crane")).toBe(true);
    expect(plainWords('crane repo:"iron works"')).toBe("crane");
  });

  /** What a picture covers is left out of the text a session or an AI is handed too (`ScreenNoteButton`, `hideSecrets`). */
  it("covers a note's and a conversation's words wherever they are drawn", () => {
    expect(OWN_SOURCES.filter(isPrivate)).toEqual(["notes", "chats"]);
    const drawn = (file: string) =>
      readFileSync(new URL(file, import.meta.url), "utf8").replace(/\s+/g, " ");
    const list = drawn("./OwnMatches.svelte");
    for (const part of [
      "<span data-secret={secret} >{#if match.name}",
      "<span data-secret={secret}>{whereOf(targetOf(match))}</span>",
      '<p class="small" data-secret={secret}> <Marked text={match.text}',
    ])
      expect(list).toContain(part);
    const panel = drawn("./OwnReading.svelte");
    for (const part of [
      '<span data-secret={secret} >{opened?.title || t("own-search-reading-title")}</span',
      "<article class:here={part.here} data-secret={secret}>",
    ])
      expect(panel).toContain(part);
  });
});
