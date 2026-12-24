import { describe, expect, it } from "vitest";
import { matchesFilter } from "./filter";
import { wantedWords, workshopNumberIn } from "./workshopNumber";

const LINK =
  "https://steamcommunity.com/sharedfiles/filedetails/?id=3820401180&searchtext=x";

describe("a Workshop number", () => {
  it("is read from a link or alone, and from nothing else", () => {
    expect(workshopNumberIn(LINK)).toBe("3820401180");
    expect(workshopNumberIn("steam://url/CommunityFilePage/3820401180")).toBe(
      "3820401180",
    );
    expect(workshopNumberIn(" 3820401180 ")).toBe("3820401180");
    expect(workshopNumberIn("12345")).toBeNull();
    expect(workshopNumberIn("https://example.com/?id=abc")).toBeNull();
  });

  it("is what a pasted link filters by", () => {
    expect(wantedWords(LINK)).toEqual(["3820401180"]);
    expect(wantedWords("Smart  Medicine")).toEqual(["smart", "medicine"]);
    expect(matchesFilter(["Radio", "3820401180"], LINK)).toBe(true);
    expect(matchesFilter(["Radio", "3820401181"], LINK)).toBe(false);
  });
});
