import { describe, expect, it } from "vitest";
import { entry, pieces, search } from "../guide/entries";
import {
  diaryWords,
  entriesOf,
  EVERY_WORDS,
  needing,
  notesFor,
  wholeNumber,
} from "./added";
import type { InstalledPlugin } from "./types";

function plugin(guide: { name: string; text: string }[]): InstalledPlugin {
  return {
    id: "org.example.sizes",
    name: "Sizes",
    card: null,
    version: "1.0.0",
    previous: null,
    on: true,
    waits: false,
    problem: null,
    kept: 0,
    guide,
    pages: [],
    jobs: [],
    withdrawn: false,
    newer: null,
    updated: null,
    settings: [],
    itself: null,
    home: [],
  };
}

const file = (name: string, body: string, head = "kind: task") => ({
  name,
  text: `---\ntitle: ${name}\n${head}\n---\n${body}\n`,
});

describe("an added plugin's Guide entries", () => {
  it("never take the place of the Companion's own", () => {
    const { entries } = entriesOf(plugin([file("page-home", "Words.")]));
    expect(entries[0].id).toBe("added-org-example-sizes-page-home");
    expect(entries[0].plugin).toBe("Sizes");
    expect(entry("page-home")?.plugin).toBeNull();
  });

  it("link to each other and to the Companion's, and to nothing else", () => {
    const { entries } = entriesOf(
      plugin([
        file(
          "one",
          "See [two](two), [home](page-home), [gone](nowhere) and [web](https://example.org).",
          "kind: task\nsee: two, page-home, nowhere",
        ),
        file("two", "- [one](one)"),
      ]),
    );
    const [one, two] = entries;
    expect(one.see).toEqual(["added-org-example-sizes-two", "page-home"]);
    const links = (text: string) =>
      pieces(text).flatMap((piece) => (piece.style === "link" ? piece.id : []));
    expect(one.blocks[0].kind === "para" && links(one.blocks[0].text)).toEqual([
      "added-org-example-sizes-two",
      "page-home",
    ]);
    expect(one.text).toContain("gone");
    expect(
      two.blocks[0].kind === "list" && links(two.blocks[0].items[0]),
    ).toEqual(["added-org-example-sizes-one"]);
  });

  it("that can't be read are said, and the rest still show", () => {
    const { entries, broken } = entriesOf(
      plugin([
        { name: "bad", text: "no header" },
        file("page", "Words.", "kind: page\npage: home"),
        file("Odd Name", "Words."),
        file("good", "Words about gargoyles."),
      ]),
    );
    expect(entries.map((e) => e.title)).toEqual(["good"]);
    expect(broken.map((b) => b.name)).toEqual(["bad", "page", "Odd Name"]);
    expect(search("gargoyles", entries)).toHaveLength(1);
  });
});

describe("what Home says of added plugins", () => {
  it("is only what needs the person: a withdrawn one, or a newer one that waits", () => {
    const one = plugin([]);
    const newer = (why: "left" | "unsigned" | "waits") => ({
      ...one,
      newer: { version: "2.0.0", why },
    });
    const gone = { ...newer("waits"), withdrawn: true };
    const waits = newer("waits");
    const needs = needing([one, newer("left"), newer("unsigned"), waits, gone]);
    expect(needs).toEqual({ withdrawn: [gone], waiting: [waits] });
  });
});

describe("what a plugin joins (0.140.0)", () => {
  const note = (title: string, game: string | null, attention = false) => ({
    title,
    text: null,
    attention,
    time: 1,
    game,
    command: "org.example.sizes/sizes",
    report: null,
    listed: true,
  });

  it("puts on Home what is about the game shown or any, what needs you first", () => {
    const one = {
      ...plugin([]),
      home: [note("a", null), note("b", "other"), note("c", "rimworld", true)],
    };
    const titles = notesFor([one], "rimworld").map(({ note }) => note.title);
    expect(titles).toEqual(["c", "a"]);
  });

  it("takes only a whole number for one", () => {
    expect(["12", " -3 ", "1.5", "", "1e3", "many"].map(wholeNumber)).toEqual([
      12,
      -3,
      null,
      null,
      null,
      null,
    ]);
  });

  it("has words for each thing that happens and for how often", () => {
    const entry = {
      time: 1,
      plugin: "org.example.sizes",
      name: "",
      version: "1.0.0",
      what: "by-itself" as const,
      detail: "6",
      times: 1,
      since: null,
    };
    expect(diaryWords(entry)).toEqual({
      key: "plugins-diary-six",
      args: { name: "org.example.sizes", version: "1.0.0", detail: "6" },
    });
    expect(Object.keys(EVERY_WORDS)).toEqual(["0", "1", "6", "24"]);
  });
});
