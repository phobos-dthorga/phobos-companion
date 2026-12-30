import { describe, expect, it } from "vitest";
import {
  byKind,
  entryParts,
  escapeHtml,
  firstFile,
  hunkHtml,
  isTest,
  pathParts,
  piecesToHtml,
  linesOf,
  onePerPath,
  shownLines,
  sides,
  writtenWords,
  entriesWritten,
  insideRequest,
} from "./presentation";
import type { FileChange, Hunk, InsideMove } from "./types";

function file(
  path: string,
  kind: FileChange["kind"],
  additions = 0,
): FileChange {
  return {
    path,
    oldPath: null,
    change: "changed",
    kind,
    language: "plain",
    binary: false,
    additions,
    deletions: 0,
    hunks: [],
    truncated: false,
  };
}

const hunk: Hunk = {
  header: "void Turn()",
  lines: [
    { kind: " ", old: 1, new: 1, text: "class Wheel" },
    { kind: "-", old: 2, new: null, text: "  void Turn() { }" },
    { kind: "+", old: null, new: 2, text: "  void Turn() { Spin(); }" },
    { kind: "+", old: null, new: 3, text: "  // a <b> & c" },
  ],
};

describe("highlighted code, line by line", () => {
  const roles = ["keyword", "string", "plain"];

  it("wraps each piece in its role, and leaves plain text bare", () => {
    expect(
      piecesToHtml(
        [
          [
            ["class", 0, 0],
            [" A", 2, 0],
          ],
          [['"x"', 1, 0]],
        ],
        roles,
      ),
    ).toEqual([
      '<span class="tok-keyword">class</span> A',
      '<span class="tok-string">"x"</span>',
    ]);
  });

  it("joins neighbouring pieces of one kind, and names their style", () => {
    expect(
      piecesToHtml(
        [
          [
            ["a", 0, 3],
            ["b", 0, 3],
            ["c", 2, 4],
          ],
        ],
        roles,
      ),
    ).toEqual([
      '<span class="tok-keyword tok-italic tok-bold">ab</span><span class="tok-underline">c</span>',
    ]);
  });

  it("escapes every piece, so code never becomes markup", () => {
    expect(piecesToHtml([[["<b> & </span>", 1, 0]]], roles)).toEqual([
      '<span class="tok-string">&lt;b&gt; &amp; &lt;/span&gt;</span>',
    ]);
  });

  it("gives a piece coloured by a set from VS Code its colour, and only a colour written #RRGGBB", () => {
    expect(
      piecesToHtml(
        [
          [
            ["if", -1, 0, "#C586C0"],
            [" x", -1, 2, "#D4D4D4"],
            ["y", -1, 0, 'red" onclick="x'],
          ],
        ],
        roles,
      ),
    ).toEqual([
      '<span style="color:#C586C0">if</span><span class="tok-bold" style="color:#D4D4D4"> x</span>y',
    ]);
  });

  it("gives an empty line back empty", () => {
    expect(piecesToHtml([[]], roles)).toEqual([""]);
  });
});

describe("a hunk's two sides", () => {
  it("is the code as it was and as it now stands", () => {
    expect(sides(hunk)).toEqual({
      old: "class Wheel\n  void Turn() { }",
      new: "class Wheel\n  void Turn() { Spin(); }\n  // a <b> & c",
    });
  });

  it("takes a removed line from the old side and every other from the new", () => {
    const html = hunkHtml(
      hunk,
      ["OLD-1", "OLD-2"],
      ["NEW-1", "NEW-2", "NEW-3"],
    );
    expect(html).toEqual(["NEW-1", "OLD-2", "NEW-2", "NEW-3"]);
  });

  it("escapes the text when there are no colours", () => {
    expect(hunkHtml(hunk, null, null)[3]).toBe("  // a &lt;b&gt; &amp; c");
    expect(escapeHtml("<script>")).toBe("&lt;script&gt;");
  });

  it("leaves removed lines out of the code as it now stands", () => {
    expect(shownLines(hunk, "new").map((line) => line.kind)).toEqual([
      " ",
      "+",
      "+",
    ]);
    expect(shownLines(hunk, "changes")).toHaveLength(4);
    expect(shownLines(hunk, "old").map((line) => line.kind)).toEqual([
      " ",
      "-",
    ]);
  });
});

describe("the lines of one thing a commit changed", () => {
  // Turn() stood on lines 2 to 3 at the commit; the class on lines 1 to 4.
  const turn: Hunk = {
    header: "",
    lines: [
      { kind: " ", old: 1, new: 1, text: "class Wheel {" },
      { kind: "-", old: 2, new: null, text: "  void Turn() { }" },
      { kind: "+", old: null, new: 2, text: "  void Turn() {" },
      { kind: "+", old: null, new: 3, text: "    Spin(); }" },
      { kind: " ", old: 3, new: 4, text: "}" },
    ],
  };

  it("are its lines as the code now stands, and the removed lines where it stood", () => {
    expect([...linesOf(turn, { file: "W.cs", line: 2, end: 3 })]).toEqual([
      1, 2, 3,
    ]);
    expect([...linesOf(turn, { file: "W.cs", line: 1, end: 4 })]).toEqual([
      0, 1, 2, 3, 4,
    ]);
  });

  it("are none when it stood elsewhere", () => {
    expect(linesOf(turn, { file: "W.cs", line: 40, end: 50 }).size).toBe(0);
  });
});

describe("the files of a commit", () => {
  const files = [
    file("docs/notes.md", "words"),
    file("src/Small.cs", "code", 2),
    file("src/Big.cs", "code", 40),
    file("mods/Thing/Defs/Boats.xml", "data", 90),
  ];

  it("lists code first and leaves out kinds with none", () => {
    expect(byKind(files).map((group) => group.kind)).toEqual([
      "code",
      "data",
      "words",
    ]);
  });

  it("opens the code file with the most new lines", () => {
    expect(firstFile(files)?.path).toBe("src/Big.cs");
    expect(firstFile([])).toBeNull();
  });

  it("opens the code itself before its tests, however long the test", () => {
    const withTests = [
      file("tests/test_boats.py", "code", 100),
      file("src/Thing/BoatTests.cs", "code", 80),
      file("src/lib/boat.test.ts", "code", 70),
      file("src/Thing/Boat.cs", "code", 12),
    ];
    expect(firstFile(withTests)?.path).toBe("src/Thing/Boat.cs");
    expect(firstFile([file("tests/test_only.py", "code", 5)])?.path).toBe(
      "tests/test_only.py",
    );
    expect(isTest("src/Contest/Latest.cs")).toBe(false);
  });

  it("splits a path into its folder and its name", () => {
    expect(pathParts("src/Thing/Boat.cs")).toEqual({
      folder: "src/Thing/",
      name: "Boat.cs",
    });
    expect(pathParts("README.md")).toEqual({ folder: "", name: "README.md" });
  });
});

describe("an entry's words", () => {
  it("splits the bold opening from the rest", () => {
    expect(
      entryParts({ text: "**Boats float.** On water.", lead: "Boats float." }),
    ).toEqual({ lead: "Boats float.", rest: "On water." });
    expect(
      entryParts({ text: "Safe with a running save.", lead: "Safe" }),
    ).toEqual({ lead: "", rest: "Safe with a running save." });
    expect(
      entryParts({ text: "**Boats float**", lead: "Boats float" }),
    ).toEqual({ lead: "Boats float", rest: "" });
  });

  it("keeps the entry whole where the opening's sentence runs on, so no half sentence is shown", () => {
    for (const more of [
      ", with how far away it stands. The cursor says the same.",
      "; a quiet run says nothing.",
      " again after a load.",
      " (it was off).",
    ]) {
      const text = `**An antenna says how noisy its spot is**${more}`;
      expect(
        entryParts({ text, lead: "An antenna says how noisy its spot is" }),
      ).toEqual({ lead: "An antenna says how noisy its spot is", rest: text });
    }
    expect(
      entryParts({
        text: '**It says "Stop."** Then it stops.',
        lead: 'It says "Stop."',
      }).rest,
    ).toBe("Then it stops.");
  });

  it("drops the colon or dash joining the opening to the rest, which then starts with a capital", () => {
    for (const joiner of [":", " —", " –", " -"])
      expect(
        entryParts({
          text: `**Distances are measured on one layer**${joiner} the game measures them.`,
          lead: "Distances are measured on one layer",
        }).rest,
      ).toBe("The game measures them.");
    expect(
      entryParts({ text: "**Cold.** -5 degrees at night.", lead: "Cold." })
        .rest,
    ).toBe("-5 degrees at night.");
  });

  it("shows an entry written beside it without its marks, cut to a line", () => {
    expect(writtenWords("**Sails.** Boats have sails.")).toBe(
      "Sails. Boats have sails.",
    );
    expect(writtenWords("x".repeat(200), 20)).toBe(`${"x".repeat(20)}…`);
    // Many write an entry with no full stop: it is whole all the same.
    expect(writtenWords("Add dark mode")).toBe("Add dark mode");
  });
});

describe("files that share a path (0.240.1)", () => {
  it("joins a link that became a file into one changed file", () => {
    const one = (change: FileChange["change"], added: number, taken: number) =>
      ({
        path: "CLAUDE.md",
        oldPath: null,
        change,
        kind: "words",
        language: "markdown",
        binary: false,
        additions: added,
        deletions: taken,
        hunks: [{ header: change, lines: [] }],
        truncated: false,
      }) as FileChange;
    const joined = onePerPath([one("removed", 0, 1), one("added", 2, 0)]);
    expect(joined).toHaveLength(1);
    expect(joined[0]).toMatchObject({
      change: "changed",
      additions: 2,
      deletions: 1,
    });
    expect(joined[0]!.hunks).toHaveLength(2);
  });
});

describe("commits inside a submodule (0.196.0)", () => {
  const move: InsideMove = {
    path: "external/kit",
    old: "a".repeat(40),
    new: "b".repeat(40),
    direction: "forward",
    commitsInAll: 2,
    reason: null,
    commits: [
      {
        hash: "b".repeat(40),
        time: "2026-12-17T07:13:46+00:00",
        author: "A",
        subject: "1.1.1: two boats",
        files: 1,
        additions: 1,
        deletions: 1,
        paths: ["boats.py"],
        changelogs: [],
      },
      {
        hash: "c".repeat(40),
        time: null,
        author: "A",
        subject: "1.1.0: reads boats",
        files: 2,
        additions: 4,
        deletions: 0,
        paths: ["CHANGELOG.md", "boats.py"],
        changelogs: [
          { changelog: "docs/CHANGELOG.md", entries: ["**Reads boats.**"] },
          { changelog: "CHANGELOG.md", entries: ["**One.**", "**Two.**"] },
        ],
      },
    ],
  };

  it("opens a commit as the submodule's own, on the first changelog it wrote into", () => {
    const request = insideRequest("outer", move, move.commits[1]);
    expect(request.repository).toBe("outer/external/kit");
    expect(request.commit).toBe("c".repeat(40));
    expect(request.changelog).toBe("docs/CHANGELOG.md");
    expect(request.product).toBe("external/kit");
    expect(request.entry.lead).toBe("1.1.0: reads boats");
  });

  it("falls back to the top changelog for a commit that wrote none, and counts every entry", () => {
    expect(insideRequest("outer", move, move.commits[0]).changelog).toBe(
      "CHANGELOG.md",
    );
    expect(entriesWritten(move.commits[1])).toBe(3);
    expect(entriesWritten(move.commits[0])).toBe(0);
  });
});
