import { describe, expect, it } from "vitest";
import { cells, inlineText, isMarkdownPath, parseDocument } from "./document";

describe("a Markdown file read as a page", () => {
  it("reads headings, paragraphs and rules", () => {
    const blocks = parseDocument(
      "# Title\n\nFirst line\nsecond line.\n\n## Part **two**\n\n---\n\nSetext\n======\n",
    );
    expect(blocks).toEqual([
      { kind: "heading", level: 1, text: "Title" },
      { kind: "para", text: "First line second line." },
      { kind: "heading", level: 2, text: "Part **two**" },
      { kind: "rule" },
      { kind: "heading", level: 1, text: "Setext" },
    ]);
  });

  it("turns a mermaid fence into a diagram and keeps any other fence as code, untouched", () => {
    const blocks = parseDocument(
      "```mermaid\nflowchart LR\n  A --> B\n```\n\n```text\n<script>alert(1)</script>\n# not a heading\n```",
    );
    expect(blocks).toEqual([
      { kind: "diagram", source: "flowchart LR\n  A --> B" },
      {
        kind: "code",
        language: "text",
        text: "<script>alert(1)</script>\n# not a heading",
      },
    ]);
  });

  it("reads a table with its alignment, padding short rows", () => {
    const [table] = parseDocument(
      "| Name | Count | Note |\n| :--- | ---: | :-: |\n| `a|b` | 2 | [link](x.md) |\n| c |\n",
    );
    expect(table).toEqual({
      kind: "table",
      header: ["Name", "Count", "Note"],
      align: ["left", "right", "centre"],
      rows: [
        ["`a|b`", "2", "link"],
        ["c", "", ""],
      ],
    });
  });

  it("reads lists, nested items and an item carried on to the next line", () => {
    const [list, numbered] = parseDocument(
      "- one\n  carried on\n  - inner\n- two\n\n1. first\n2. second",
    );
    expect(list).toEqual({
      kind: "list",
      ordered: false,
      items: [
        { text: "one carried on", depth: 0 },
        { text: "inner", depth: 1 },
        { text: "two", depth: 0 },
      ],
    });
    expect(numbered).toEqual({
      kind: "list",
      ordered: true,
      items: [
        { text: "first", depth: 0 },
        { text: "second", depth: 0 },
      ],
    });
  });

  it("joins a quote and leaves out comments and front matter", () => {
    const blocks = parseDocument(
      "---\ntitle: x\n---\n<!-- generated: table T -->\n> said\n> twice\n<!--\nmany\nlines -->\nAfter.",
    );
    expect(blocks).toEqual([
      { kind: "quote", text: "said twice" },
      { kind: "para", text: "After." },
    ]);
  });

  it("keeps HTML as the words it was written in, for the page to show as text", () => {
    expect(parseDocument("<img src=x onerror=alert(1)>")).toEqual([
      { kind: "para", text: "<img src=x onerror=alert(1)>" },
    ]);
  });

  it("shows a link as its words and a picture as its description", () => {
    expect(
      inlineText("See [the guide](a.md#x), ![a map](m.png) and \\*this\\*."),
    ).toBe("See the guide, [a map] and *this*.");
  });

  it("splits cells on bars outside code only", () => {
    expect(cells("| a | `b|c` | d\\|e |")).toEqual(["a", "`b|c`", "d|e"]);
  });

  it("knows a Markdown file by its name", () => {
    expect(isMarkdownPath("docs/README.md")).toBe(true);
    expect(isMarkdownPath("notes.MARKDOWN")).toBe(true);
    expect(isMarkdownPath("src/thing.ts")).toBe(false);
  });
});
