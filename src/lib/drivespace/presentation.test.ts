import { describe, expect, it } from "vitest";
import { folderOf, wordFor } from "./places";
import {
  driveShown,
  hundredths,
  nameOf,
  putOffNow,
  PUT_OFF_MS,
  readPutOff,
  shareWords,
  split,
  toMention,
  within,
} from "./presentation";
import type { Drive } from "./types";

const drive = (id: string, state: Drive["state"], label = ""): Drive => ({
  id,
  root: `${id}:\\`,
  name: `${id}:`,
  label,
  total: 1000,
  free: 10,
  state,
  lastLook: null,
});

describe("the drive shown", () => {
  const drives = [drive("C", "fine"), drive("D", "low"), drive("E", "nearly")];

  it("is the one asked for, else the one that needs room most, else the first", () => {
    expect(driveShown(drives, "C")?.id).toBe("C");
    expect(driveShown(drives, undefined)?.id).toBe("E");
    expect(driveShown(drives, "gone")?.id).toBe("E");
    expect(driveShown([drives[0]!, drive("F", "fine")], "")?.id).toBe("C");
    expect(driveShown([], "C")).toBeNull();
  });

  it("carries the name the person gave it, once", () => {
    expect(nameOf(drive("D", "fine", "Work"))).toBe("D: Work");
    expect(nameOf(drive("D", "fine"))).toBe("D:");
    expect(nameOf(drive("D", "fine", "D:"))).toBe("D:");
  });
});

describe("shares", () => {
  it("never go past the whole, or below nothing", () => {
    expect(hundredths(50, 200)).toBe(25);
    expect(hundredths(300, 200)).toBe(100);
    expect(hundredths(-1, 200)).toBe(0);
    expect(hundredths(5, 0)).toBe(0);
  });

  it("say that something small is there", () => {
    expect(shareWords(1, 1000, "en-AU", "under 1%")).toBe("under 1%");
    expect(shareWords(0, 1000, "en-AU", "under 1%")).toBe("0%");
    expect(shareWords(931, 1000, "en-AU", "under 1%")).toBe("93%");
  });
});

describe("a path", () => {
  it("is told from the drive's top, on Windows and on Linux", () => {
    expect(within("D:\\", "D:\\Videos\\2025")).toBe("Videos\\2025");
    expect(within("/", "/home/me")).toBe("home/me");
    expect(within("D:\\", "K:\\Videos")).toBeNull();
    expect(split("/home/me/a.iso")).toEqual({
      name: "a.iso",
      before: "/home/me/",
    });
    expect(split("a.iso")).toEqual({ name: "a.iso", before: "" });
  });
});

describe("a folder in the page's address", () => {
  it("is a word that says nothing of its name", () => {
    const word = wordFor("Videos\\private");
    expect(word).toMatch(/^f\d+$/);
    expect(wordFor("Videos\\private")).toBe(word);
    expect(folderOf(word)).toBe("Videos\\private");
  });

  it("is the drive's top for no word, or one of another run", () => {
    expect(wordFor("")).toBe("");
    for (const word of [undefined, "", "f0", "f9999", "Videos", "f1x"])
      expect(folderOf(word)).toBe("");
  });
});

describe("the note on Home", () => {
  const drives = [drive("C", "fine"), drive("D", "low"), drive("E", "nearly")];

  it("speaks of the drives that need room, the fullest first", () => {
    expect(toMention(drives, {}, 0).map((one) => one.id)).toEqual(["E", "D"]);
  });

  it("is put off for a week, unless the drive gets worse", () => {
    const off = putOffNow([drives[1]!], {}, 1000);
    expect(toMention([drives[1]!], off, 1000)).toEqual([]);
    expect(toMention([drive("D", "nearly")], off, 1000)).toHaveLength(1);
    expect(toMention([drives[1]!], off, 1000 + PUT_OFF_MS)).toHaveLength(1);
  });

  it("forgets what was put off long ago, and keeps the rest", () => {
    const first = putOffNow([drives[1]!], {}, 0);
    expect(Object.keys(putOffNow([drives[2]!], first, 1))).toEqual(["D", "E"]);
    expect(Object.keys(putOffNow([drives[2]!], first, PUT_OFF_MS))).toEqual([
      "E",
    ]);
  });

  it("reads only what it wrote itself", () => {
    const off = putOffNow([drives[1]!], {}, 0);
    expect(readPutOff(JSON.stringify(off))).toEqual(off);
    for (const text of [null, "", "[]", "7", '{"D":{"state":"odd","until":1}}'])
      expect(readPutOff(text)).toEqual({});
  });
});
