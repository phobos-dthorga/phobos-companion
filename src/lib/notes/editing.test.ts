import { describe, expect, it } from "vitest";
import { sentEditing, SOURCE_MAX, type Editing } from "./editing";

const EDITING: Editing = {
  name: "The page",
  text: "[h1]Base[/h1]\n",
  unsaved: true,
  repository: "sample-mods",
  files: ["workshop/Base/page.bbcode"],
};

describe("sentEditing", () => {
  it("sends the text whole, its last line end too", () => {
    expect(sentEditing(EDITING)).toEqual({
      name: "The page",
      source: "[h1]Base[/h1]\n",
      unsaved: true,
      cut: false,
    });
  });

  it("cuts a longer one to what the host takes, and says so", () => {
    const sent = sentEditing({ ...EDITING, text: "é".repeat(SOURCE_MAX + 1) });
    expect(Array.from(sent.source)).toHaveLength(SOURCE_MAX);
    expect(sent.cut).toBe(true);
  });
});
