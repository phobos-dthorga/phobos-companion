import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * This program's own test list (0.206.0, phobos-rimworld's slice dp-s6). Verdicts and other repositories' design lists name a row by
 * its number, so a number used twice, or a map that names no list, would quietly count the wrong row or none.
 */
const map = JSON.parse(readFileSync("config/test-evidence.json", "utf-8")) as {
  doc: string;
  rows: Record<string, unknown>;
};
const list = existsSync(map.doc) ? readFileSync(map.doc, "utf-8") : "";
const rows = list
  .split(/\r?\n/)
  .filter((line) => /^\|\s*\d+\s*\|/.test(line))
  .map((line) => line.split("|").map((cell) => cell.trim()));

describe("the test list", () => {
  it("is where the map says, with rows in it", () => {
    expect(rows.length).toBeGreaterThan(0);
  });

  it("uses each number once", () => {
    const numbers = rows.map((cells) => cells[1]);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it("says in every row what it shows, what to do, what passes, and the version it needs", () => {
    for (const cells of rows) {
      expect(cells.slice(2, 5).every(Boolean), `row ${cells[1]}`).toBe(true);
      expect(cells[2], `row ${cells[1]}`).toMatch(/\d+\.\d+\.\d+/);
    }
  });

  it("maps no row it does not hold", () => {
    const numbers = rows.map((cells) => cells[1]);
    for (const row of Object.keys(map.rows)) expect(numbers).toContain(row);
  });

  it("never calls a row untested: a row with no verdict has no verdict, and nothing more", () => {
    expect(list).not.toMatch(/untested|not (yet )?tested|partly tested/i);
  });
});
