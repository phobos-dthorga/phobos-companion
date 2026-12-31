import { readdirSync, readFileSync } from "node:fs";
import { matchesGlob, posix } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The gate skips a slow step while the files it reads are unchanged (0.246.0, phobos-rimworld's slice sc-s12), so a file its list leaves out
 * is a change nobody checks here. What the code takes in by a written path is held to the lists; GitHub's own run skips nothing.
 */
const gate = JSON.parse(readFileSync("config/gate.json", "utf-8")) as {
  stages: { steps: { name: string; inputs?: string[] }[] }[];
};
const inputs = Object.fromEntries(
  gate.stages
    .flatMap(({ steps }) => steps)
    .map(({ name, inputs: given = [] }) => [name, given]),
);
/** Words the program carries and About shows: they change what a test reads, never whether the program compiles. */
const WORDS_ONLY = ["CHANGELOG.md", "THIRD_PARTY_NOTICES.md"];

function files(folder: string, kind: RegExp): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory())
      return entry.name === "target" ? [] : files(path, kind);
    return kind.test(entry.name) ? [path] : [];
  });
}

/** Paths a file names, by `pattern`, as they are from the repository's own folder. */
const named = (where: string[], pattern: RegExp, beside: boolean) =>
  where.flatMap((file) =>
    [...readFileSync(file, "utf-8").matchAll(pattern)].map(([, path]) =>
      beside ? posix.join(posix.dirname(file), path) : posix.normalize(path),
    ),
  );
const missing = (step: string, paths: string[]) =>
  [...new Set(paths)].filter(
    (path) =>
      !inputs[step].some(
        (glob) =>
          matchesGlob(path, glob) ||
          path === glob ||
          path.startsWith(`${glob}/`),
      ),
  );

describe("what the gate's slow steps say they read", () => {
  const rust = named(
    files("src-tauri", /\.rs$/),
    /include_(?:str|bytes)!\("([^"]+)"\)/g,
    true,
  );

  it("names every file the program takes in", () => {
    expect(rust.length).toBeGreaterThan(30);
    expect(missing("rust tests", rust)).toEqual([]);
    for (const step of ["rust lints", "desktop program"])
      expect(missing(step, rust).sort(), step).toEqual(WORDS_ONLY);
  });

  it("names every file the window audit opens, and each plugin's page it serves", () => {
    const tests = files("tests", /\.ts$/);
    const read = [
      ...named(tests, /readFileSync\(\s*"([^"]+)"/g, false),
      ...named(tests, /new URL\(\s*"(\.[^"]+)"/g, true),
      ...named(tests, /"((?:own-plugins|examples|src-tauri)\/[^"]+)"/g, false),
    ];
    expect(read.length).toBeGreaterThan(8);
    expect(missing("window audit", read)).toEqual([]);
  });

  it("names every file the window is built from", () => {
    const from = named(
      files("src", /\.(ts|svelte)$/),
      /(?:from|glob\() ?"(\.\.\/[^"*]+\.json|\.\.\/[^"]+\*\.md)"/g,
      true,
    );
    expect(from).toContain("guide/*.md");
    for (const step of ["window audit", "desktop program"])
      expect(missing(step, from), step).toEqual([]);
  });
});
