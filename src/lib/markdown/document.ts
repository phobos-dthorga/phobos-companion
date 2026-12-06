/**
 * A Markdown file read as a page (0.154.0; the owner's card of 6 Dec 2026, "Code viewer + Guide"): headings, paragraphs, lists,
 * tables, quotes, code and Mermaid diagrams, as blocks of text. **Never markup**: every block holds plain text, which the page shows
 * with only its **bold** and `code` styled (RichText), so nothing in a file can become part of the page. What it does not read
 * (HTML, footnotes, nested quotes) stays as the words it was written in.
 */
import { isDiagramFence } from "../diagrams/presentation";

export type ListItem = { text: string; depth: number };
export type Align = "left" | "centre" | "right" | null;

export type DocBlock =
  | { kind: "heading"; level: number; text: string }
  | { kind: "para"; text: string }
  | { kind: "list"; ordered: boolean; items: ListItem[] }
  | { kind: "table"; header: string[]; align: Align[]; rows: string[][] }
  | { kind: "code"; language: string; text: string }
  | { kind: "diagram"; source: string }
  | { kind: "quote"; text: string }
  | { kind: "rule" };

/** The deepest a list is shown indented; deeper items stay at this depth. */
export const MAX_DEPTH = 3;

const FENCE = /^(\s*)(`{3,}|~{3,})\s*([^`\s]*)/;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const TABLE_DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

/**
 * A line's text as a person reads it: a link becomes its words, a picture its description in brackets, and an escaped mark the mark.
 * **Bold** and `code` are kept for RichText.
 */
export function inlineText(line: string): string {
  return line
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt: string) =>
      alt ? `[${alt}]` : "",
    )
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
    .replace(/<(https?:\/\/[^>\s]+)>/g, "$1")
    .replace(/\\([\\`*_{}[\]()#+\-.!|])/g, "$1");
}

/** A table row's cells: split on `|` outside `code`, with an escaped `\|` kept as a bar. */
export function cells(row: string): string[] {
  const found: string[] = [];
  let cell = "";
  let inCode = false;
  const text = row
    .trim()
    .replace(/^\|/, "")
    .replace(/(?<!\\)\|$/, "");
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (char === "\\" && text[at + 1] === "|") {
      cell += "|";
      at += 1;
    } else if (char === "`") {
      inCode = !inCode;
      cell += char;
    } else if (char === "|" && !inCode) {
      found.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }
  found.push(cell.trim());
  return found;
}

function alignOf(cell: string): Align {
  const left = cell.startsWith(":");
  const right = cell.endsWith(":");
  return left && right ? "centre" : right ? "right" : left ? "left" : null;
}

function indentOf(text: string): number {
  return (
    text.replace(/\t/g, "    ").length -
    text.replace(/\t/g, "    ").trimStart().length
  );
}

/** A Markdown file's blocks, in order. */
export function parseDocument(text: string): DocBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: DocBlock[] = [];
  let paragraph: string[] = [];
  let at = 0;

  const close = () => {
    if (paragraph.length)
      blocks.push({ kind: "para", text: inlineText(paragraph.join(" ")) });
    paragraph = [];
  };
  const lastList = () => {
    const last = blocks.at(-1);
    return last?.kind === "list" ? last : null;
  };

  // A file's front matter (a block between --- lines at its very top) is data, not words.
  if (lines[0]?.trim() === "---") {
    const end = lines.findIndex(
      (line, index) => index > 0 && line.trim() === "---",
    );
    if (end > 0) at = end + 1;
  }

  while (at < lines.length) {
    const raw = lines[at];
    const line = raw.trim();

    const fence = FENCE.exec(raw);
    if (fence) {
      close();
      const marker = fence[2];
      const language = fence[3] ?? "";
      const body: string[] = [];
      at += 1;
      while (at < lines.length && !lines[at].trim().startsWith(marker)) {
        body.push(
          lines[at].slice(Math.min(fence[1].length, indentOf(lines[at]))),
        );
        at += 1;
      }
      at += 1;
      const content = body.join("\n");
      blocks.push(
        isDiagramFence(language)
          ? { kind: "diagram", source: content }
          : { kind: "code", language, text: content },
      );
      continue;
    }

    if (line.startsWith("<!--")) {
      close();
      while (at < lines.length && !lines[at].includes("-->")) at += 1;
      at += 1;
      continue;
    }

    if (!line) {
      close();
      at += 1;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading && indentOf(raw) < 4) {
      close();
      blocks.push({
        kind: "heading",
        level: heading[1].length,
        text: inlineText(heading[2]),
      });
      at += 1;
      continue;
    }

    // A paragraph's line underlined with === or --- is a heading.
    if (paragraph.length === 1 && /^(=+|-+)$/.test(line)) {
      const text = paragraph[0];
      paragraph = [];
      blocks.push({
        kind: "heading",
        level: line.startsWith("=") ? 1 : 2,
        text: inlineText(text),
      });
      at += 1;
      continue;
    }

    if (RULE.test(line)) {
      close();
      blocks.push({ kind: "rule" });
      at += 1;
      continue;
    }

    if (
      line.includes("|") &&
      at + 1 < lines.length &&
      TABLE_DIVIDER.test(lines[at + 1]) &&
      paragraph.length === 0
    ) {
      const header = cells(line).map(inlineText);
      const align = cells(lines[at + 1]).map(alignOf);
      const rows: string[][] = [];
      at += 2;
      while (at < lines.length && lines[at].trim() && lines[at].includes("|")) {
        const row = cells(lines[at]).map(inlineText);
        rows.push(header.map((_, index) => row[index] ?? ""));
        at += 1;
      }
      blocks.push({
        kind: "table",
        header,
        align: header.map((_, i) => align[i] ?? null),
        rows,
      });
      continue;
    }

    if (line.startsWith(">")) {
      close();
      const quoted: string[] = [];
      while (at < lines.length && lines[at].trim().startsWith(">")) {
        quoted.push(lines[at].trim().replace(/^>+\s?/, ""));
        at += 1;
      }
      blocks.push({
        kind: "quote",
        text: inlineText(quoted.filter(Boolean).join(" ")),
      });
      continue;
    }

    const item = ITEM.exec(raw);
    if (item) {
      close();
      const ordered = /\d/.test(item[2]);
      const depth = Math.min(MAX_DEPTH, Math.floor(indentOf(item[1]) / 2));
      const entry = { text: inlineText(item[3]), depth };
      const list = lastList();
      if (list && (list.ordered === ordered || depth > 0))
        list.items.push(entry);
      else blocks.push({ kind: "list", ordered, items: [entry] });
      at += 1;
      continue;
    }

    // An indented line after a list item carries on that item, even after a blank line.
    const list = lastList();
    if (list && paragraph.length === 0 && indentOf(raw) >= 2) {
      const last = list.items[list.items.length - 1];
      last.text = `${last.text} ${inlineText(line)}`;
      at += 1;
      continue;
    }

    paragraph.push(line);
    at += 1;
  }
  close();
  return blocks;
}

/** Whether a file's path is one the code viewer can read as a page. */
export function isMarkdownPath(path: string): boolean {
  return /\.(md|markdown)$/i.test(path);
}
