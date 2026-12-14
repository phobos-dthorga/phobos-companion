import { describe, expect, it } from "vitest";
import type { Candidate } from "../navigation/goto";
import { place } from "../navigation/place";
import {
  candidateIn,
  contextFrom,
  hasFilter,
  ownSources,
  pageNumber,
  pieces,
  placeOfTarget,
  plainWords,
  snapshotPlace,
  sourceIn,
  startingContext,
} from "./presentation";

function candidate(
  kind: Candidate["kind"],
  label: string,
  page: Parameters<typeof place>[0],
  group?: string,
): Candidate {
  return {
    kind,
    label,
    detail: "",
    place: place(page, "rimworld", {}),
    group,
  } as Candidate;
}

describe("the Search page", () => {
  it("starts in the part of the program the person came from", () => {
    expect(startingContext("saves")).toBe("play");
    expect(startingContext("changes")).toBe("code");
    expect(startingContext(undefined)).toBe("everywhere");
    expect(contextFrom("help", "saves")).toBe("help");
    expect(contextFrom("anywhere", "saves")).toBe("play");
  });

  it("searches a source in its context, and on its own page only for This page", () => {
    expect(sourceIn("save", "play", undefined)).toBe(true);
    expect(sourceIn("save", "code", undefined)).toBe(false);
    expect(sourceIn("save", "page", "saves")).toBe(true);
    expect(sourceIn("log", "page", "saves")).toBe(false);
    expect(sourceIn("snapshot", "page", "explorer")).toBe(true);
    expect(sourceIn("recordings", "play", undefined)).toBe(true);
    expect(sourceIn("recordings", "page", "performance")).toBe(true);
    expect(sourceIn("recordings", "code", undefined)).toBe(false);
  });

  it("counts Go to anything's things by kind, then by group, and keeps kinds with none", () => {
    const things = [
      candidate("commit", "Steel tidy", "changes", "phobos-rimworld"),
      candidate("commit", "Steel again", "changes", "phobos-rimworld"),
      candidate("commit", "Steel kit", "changes", "phobos-modkit"),
      candidate("guide", "Wood", "guide"),
    ];
    const found = ownSources(things, "steel");
    const commits = found.find((o) => o.kind === "commit");
    expect(commits?.count).toBe(3);
    expect(commits?.groups[0]).toEqual({ name: "phobos-rimworld", count: 2 });
    expect(found.find((o) => o.kind === "guide")?.count).toBe(0);
    expect(candidateIn(things[0], "code", undefined)).toBe(true);
    expect(candidateIn(things[0], "help", undefined)).toBe(false);
    expect(candidateIn(things[3], "page", "guide")).toBe(true);
  });

  it("leaves the tool kit's filters out of the words matched against Go to anything", () => {
    expect(plainWords('steel mod:"Combat Extended" kind:ThingDef')).toBe(
      "steel",
    );
    expect(hasFilter("steel in:label")).toBe(true);
    expect(hasFilter("steel")).toBe(false);
  });

  it("cuts text at its marks, never past its ends", () => {
    expect(
      pieces("Growing steel", [
        [8, 13],
        [40, 50],
      ]),
    ).toEqual([
      { text: "Growing ", marked: false },
      { text: "steel", marked: true },
    ]);
    expect(pieces("<b>x</b>", undefined)).toEqual([
      { text: "<b>x</b>", marked: false },
    ]);
  });

  it("opens a match where it lives, and a setting in the editor instead", () => {
    expect(
      placeOfTarget("rimworld", { kind: "def", name: "Steel", patched: true })
        ?.focus,
    ).toEqual({ tab: "lookup", name: "Steel", look: "patched" });
    expect(
      placeOfTarget("rimworld", { kind: "log", signature: "abc" })?.page,
    ).toBe("logs");
    const recording = placeOfTarget("rimworld", {
      kind: "recording",
      recording: "20261118-081449-after-engine-loads",
      label: "after engine loads",
      method: "Phobos.Radio.Services.DataChannels.Total",
    });
    expect(recording?.page).toBe("performance");
    expect(recording?.focus).toEqual({
      recording: "20261118-081449-after-engine-loads",
      look: "callers",
      text: "Phobos.Radio.Services.DataChannels.Total",
    });
    expect(
      placeOfTarget("rimworld", {
        kind: "file",
        repository: "r",
        path: "p",
        line: 1,
      }),
    ).toBeNull();
    expect(snapshotPlace("rimworld", "Verse.Pawn").focus).toEqual({
      view: "kind",
      kind: "Verse.Pawn",
    });
  });

  it("reads a page number from an address", () => {
    expect(pageNumber("3")).toBe(3);
    expect(pageNumber("-1")).toBe(1);
    expect(pageNumber(undefined)).toBe(1);
  });
});
