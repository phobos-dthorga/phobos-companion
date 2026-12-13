import { describe, expect, it } from "vitest";
import { readToolLines } from "./toolLines";

describe("toolLines", () => {
  it("starts a part at each --- line, keeping the lines before the first", () => {
    const reading = readToolLines([
      "This run's log: C:\\logs\\run.log",
      "--- ModA 1.2.0",
      "Writing its release notes...",
      "--- ModB 0.3.0",
      "Recorded version 0.3.0 (private).",
    ]);
    expect(reading.sections.map((section) => section.heading)).toEqual([
      null,
      "ModA 1.2.0",
      "ModB 0.3.0",
    ]);
  });

  it("runs short steps of work together, in order", () => {
    const [section] = readToolLines([
      "Uploading the files.",
      "Preparing the item",
      "Waiting for Steam…",
    ]).sections;
    expect(section.lines).toEqual([
      {
        kind: "steps",
        steps: [
          "Uploading the files.",
          "Preparing the item",
          "Waiting for Steam…",
        ],
      },
    ]);
  });

  it("never takes a line with a number or brackets for a step", () => {
    const [section] = readToolLines([
      "Preparing the upload...",
      "Recorded version 1.1.0 (private).",
    ]).sections;
    expect(section.lines.map((line) => line.kind)).toEqual(["steps", "text"]);
  });

  it("reads a label, and shows a path or an address as code", () => {
    const [section] = readToolLines([
      "Receipt: D:\\A folder\\with spaces\\receipt",
      "Next: open https://example.org/item?id=1 and check it.",
    ]).sections;
    expect(section.lines[0]).toEqual({
      kind: "labelled",
      label: "Receipt",
      value: [{ text: "D:\\A folder\\with spaces\\receipt", style: "code" }],
      mark: null,
    });
    expect(section.lines[1]).toMatchObject({
      label: "Next",
      value: [
        { text: "open ", style: "plain" },
        { text: "https://example.org/item?id=1", style: "code" },
        { text: " and check it.", style: "plain" },
      ],
    });
  });

  it("never takes a drive letter or an address for a label", () => {
    const [section] = readToolLines([
      "C:\\Users\\someone\\file.txt was written",
      "https://example.org/x",
    ]).sections;
    expect(section.lines.map((line) => line.kind)).toEqual(["text", "text"]);
  });

  it("counts warnings and failures in each part and in all", () => {
    const reading = readToolLines([
      "--- A",
      "Warning: made from uncommitted changes.",
      "--- B",
      "Warning: another.",
      "Failed to reach Steam, so nothing was sent.",
    ]);
    expect(reading.sections.map((s) => [s.warnings, s.failures])).toEqual([
      [1, 0],
      [1, 1],
    ]);
    expect([reading.warnings, reading.failures]).toEqual([2, 1]);
  });

  it("keeps a long sentence whole and leaves out blank lines", () => {
    const [section] = readToolLines([
      "",
      "Asking the Steam client, signed in on this PC; nothing is typed and no password is used.",
    ]).sections;
    expect(section.lines).toHaveLength(1);
    expect(section.lines[0].kind).toBe("text");
  });

  it("gives nothing for no lines", () => {
    expect(readToolLines([])).toEqual({
      sections: [],
      warnings: 0,
      failures: 0,
    });
  });
});
