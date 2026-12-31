import { describe, expect, it } from "vitest";
import { carriedParts, listedWith, standing } from "./presentation";
import type { About, Carried } from "./types";

const about: About = {
  version: "0.25.0",
  built_commit: "abc1234",
  built_unix: 1_795_000_000,
  built_from: "D:/repos/companion",
  repository_name: "companion",
  program: null,
  data_folder: null,
  source: null,
  repository_version: "0.25.0",
  commits_since: 0,
  this_version: null,
  newer: [],
  installer: null,
  libraries: [],
  giving: [],
};

describe("where the running program stands", () => {
  it("says a newer version is in the repository, with its installer when built", () => {
    const newer = {
      ...about,
      repository_version: "0.26.0",
      newer: [{ version: "0.26.0", date: null, summary: "" }],
      installer: "C:/setup.exe",
    };
    expect(standing(newer)).toEqual({
      kind: "newer",
      version: "0.26.0",
      installer: "C:/setup.exe",
    });
  });

  it("tells changes not yet in a version from being up to date", () => {
    expect(standing({ ...about, commits_since: 3 })).toEqual({
      kind: "changes",
      commits: 3,
    });
    expect(standing(about)).toEqual({ kind: "current" });
    expect(standing({ ...about, commits_since: null })).toEqual({
      kind: "unknown",
    });
  });

  it("finds the list entry that holds the program's repository", () => {
    const games = [
      { id: "a", repositories: ["x"] },
      { id: "tools", repositories: ["kit", "companion"] },
    ];
    expect(listedWith(games, "companion")).toBe("tools");
    expect(listedWith(games, "elsewhere")).toBeNull();
  });
});

describe("what the program carries", () => {
  const one = (name: string, part: string, licence = "MIT"): Carried => ({
    name,
    part,
    licence,
    version: "1",
    source: "",
    note: "",
  });
  const all = [one("a", "P"), one("b", "Q", "ISC"), one("ab", "P")];

  it("keeps each one's place in the whole list, which its texts are asked for by", () => {
    expect(
      carriedParts(all, "").map((p) => [p.name, p.rows.map((r) => r.at)]),
    ).toEqual([
      ["P", [0, 2]],
      ["Q", [1]],
    ]);
  });

  it("finds by name or licence, and leaves out a part with nothing found", () => {
    expect(
      carriedParts(all, " isc ").map((p) => p.rows.map((r) => r.at)),
    ).toEqual([[1]]);
    expect(carriedParts(all, "B").flatMap((p) => p.rows)).toHaveLength(2);
    expect(carriedParts(all, "zzz")).toEqual([]);
  });
});
