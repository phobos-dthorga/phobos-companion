import { describe, expect, it } from "vitest";
import { isSteamShot, moved, orderOf, pictureOf } from "./gallery";

describe("gallery plans", () => {
  it("sends starting indexes rather than positions or arbitrary extra fields", () => {
    expect(
      orderOf([
        { index: 2, prepared: "copy.png" },
        { source: "new.png", bytes: 40 },
        { index: 0 },
      ]),
    ).toEqual([{ index: 2 }, { source: "new.png" }, { index: 0 }]);
  });
  it("moves a picture without changing its identity or the original order", () => {
    const entries = [{ index: 0 }, { index: 1 }, { index: 2 }];
    const next = moved(entries, 2, 0);
    expect(next.map((entry) => entry.index)).toEqual([2, 0, 1]);
    expect(next[0]).toBe(entries[2]);
    expect(entries.map((entry) => entry.index)).toEqual([0, 1, 2]);
    expect(moved(entries, 0, -1)).toBe(entries);
  });
  it("shows the prepared copy first and groups Valve screenshots by their recorded source folder", () => {
    const picture = pictureOf(
      { source: "original.png", picture: "download.png", prepared: "copy.jpg" },
      0,
    )!;
    expect(picture.path).toBe("copy.jpg");
    expect(
      isSteamShot({
        ...picture,
        source: "X:/Steam/userdata/12/760/remote/555/screenshots",
      }),
    ).toBe(true);
    expect(isSteamShot({ ...picture, source: "X:/Game/screenshots" })).toBe(
      false,
    );
  });
});
