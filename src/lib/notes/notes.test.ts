import { describe, expect, it } from "vitest";
import { nameOf, noteStamp, SHOWN_MAX, shownText } from "./notes";

describe("noteStamp", () => {
  it("names a note by the owner's own clock, so notes sort by when", () => {
    expect(noteStamp(new Date(2026, 10, 19, 9, 5, 7))).toBe("20261119-090507");
    expect(noteStamp(new Date(2026, 0, 2, 23, 59, 59))).toBe("20260102-235959");
  });
});

describe("shownText", () => {
  it("drops empty lines and the spaces round each", () => {
    expect(shownText("  Ready to play \n\n  Which 9\n")).toBe(
      "Ready to play\nWhich 9",
    );
  });

  it("cuts a long part short, saying so, within what the host takes", () => {
    const cut = Array.from(shownText("é".repeat(SHOWN_MAX + 5)));
    expect(cut).toHaveLength(SHOWN_MAX);
    expect(cut.at(-1)).toBe("…");
  });
});

describe("nameOf", () => {
  it("keeps a short name, on one line", () => {
    expect(nameOf("  Could not find\n a Def ")).toBe("Could not find a Def");
  });

  it("cuts a long one short, saying so", () => {
    expect(nameOf("x".repeat(200))).toBe(`${"x".repeat(79)}…`);
  });
});
