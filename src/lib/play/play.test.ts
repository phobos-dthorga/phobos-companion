import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import catalogue from "../../../locales/en-AU.json";
import { BIRDS, emptyFor, heightOf, oneBird, PRESSED_HEIGHT } from "./birds";
import { isSmile } from "./play.svelte";
import { foundFrom, SECRETS } from "./secrets";

const messages: Record<string, string> = catalogue.messages;

describe("the small surprises", () => {
  it("are each found somewhere in the code, and named on the Secrets tab", () => {
    const code = readdirSync("src/lib/play")
      .filter((file) => file.endsWith(".svelte"))
      .map((file) => readFileSync(`src/lib/play/${file}`, "utf8"))
      .join("\n");
    for (const one of SECRETS) {
      expect(code, one.id).toContain(`find("${one.id}")`);
      for (const key of [one.name, one.where, one.reads])
        expect(messages[key], key).toBeTruthy();
    }
  });

  it("keep only what is a secret of this version, and nothing of a broken record", () => {
    expect(foundFrom('["bird","gone","smile"]')).toEqual(["smile", "bird"]);
    expect(foundFrom("{broken")).toEqual([]);
    expect(foundFrom('"bird"')).toEqual([]);
    expect(foundFrom(null)).toEqual([]);
  });

  it("are fetched only through PlayPart, so Play switched off fetches none", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" })
      .map((file) => file.replaceAll("\\", "/"))
      .filter(
        (file) => /\.(svelte|ts)$/.test(file) && !file.endsWith("test.ts"),
      );
    const drawn = /(Smile|SleepingDragon|Birds|Secrets|Head)\.svelte"/;
    const wrong = files
      .filter((file) => !file.startsWith("lib/play/"))
      .flatMap((file) =>
        readFileSync(`src/${file}`, "utf8")
          .split("\n")
          .filter(
            (line) =>
              line.includes("/play/") &&
              drawn.test(line) &&
              !/part=\{\(\) => import\(/.test(line),
          )
          .map((line) => `${file}: ${line.trim()}`),
      );
    expect(wrong).toEqual([]);
  });
});

describe("the smile", () => {
  it("is known with spaces round it, and is nothing else", () => {
    expect(isSmile(" ^,==,^ ")).toBe(true);
    expect(isSmile("^,==,^ hello")).toBe(false);
    expect(isSmile("")).toBe(false);
  });
});

describe("the bird", () => {
  it("is one of them at any chance", () => {
    expect(oneBird(0)).toBe(BIRDS[0]);
    expect(oneBird(0.9999)).toBe(BIRDS.at(-1));
    expect(oneBird(1)).toBe(BIRDS.at(-1));
    for (const bird of BIRDS) expect(messages[bird.name]).toBeTruthy();
  });

  it("comes soon at first, and then now and then", () => {
    expect(emptyFor(true, 1)).toBeLessThan(emptyFor(false, 0));
  });

  it("flies over the hills and under the lanes, and sits on the horizon", () => {
    for (const chance of [0, 1]) {
      const high = heightOf(300, false, chance);
      expect(high).toBeGreaterThan(160);
      expect(high + PRESSED_HEIGHT).toBeLessThan(300);
    }
    expect(heightOf(300, true, 0) + PRESSED_HEIGHT).toBeGreaterThan(300);
  });
});
