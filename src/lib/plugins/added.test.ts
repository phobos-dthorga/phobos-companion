import { describe, expect, it } from "vitest";
import { entry, pieces, search } from "../guide/entries";
import { entriesOf } from "./added";
import type { InstalledPlugin } from "./types";

function plugin(guide: { name: string; text: string }[]): InstalledPlugin {
  return {
    id: "org.example.sizes",
    card: null,
    version: "1.0.0",
    previous: null,
    on: true,
    waits: false,
    problem: null,
    kept: 0,
    guide,
    pages: [],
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
    expect(entries[0].plugin).toBe("org.example.sizes");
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
