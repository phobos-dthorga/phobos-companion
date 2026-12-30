import { describe, expect, it } from "vitest";
import {
  drawClutch,
  linesOf,
  sizeOf,
  type Clutch,
  type ClutchVersion,
} from "./clutch";
import { drawEgg, roomForBands, shellOf } from "./clutchEgg";
import { COLOURS, looksOf } from "./clutchLooks";

const ENTRIES = ["Added", "Added", "Changed", "Save compatibility"];

function version(
  name: string,
  sections: string[] = ENTRIES,
  more: Partial<ClutchVersion> = {},
): ClutchVersion {
  return {
    version: name,
    name,
    facts: `${sections.length} entries`,
    sections,
    waiting: 0,
    hatching: false,
    ...more,
  };
}

const many = (count: number, from = 0) =>
  Array.from({ length: count }, (_, i) =>
    version(
      `0.${1222 - from - i}.0`,
      ENTRIES.concat(ENTRIES, ENTRIES).slice(0, 1 + (i % 12)),
    ),
  );
const looks = looksOf(ENTRIES);
const draw = (
  versions: ClutchVersion[],
  width: number,
  more: Partial<Parameters<typeof drawClutch>[0]> = {},
) => drawClutch({ versions, older: [], newer: [], looks, width, ...more });

/** Every number an SVG path holds, two and two. */
const placesIn = (d: string) =>
  [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(
    (m) => [Number(m[1]), Number(m[2])] as const,
  );

describe("the looks of a changelog's sections", () => {
  it("gives the usual words a look of their own, and no two of them the same pattern", () => {
    const known = [
      "",
      "Added",
      "Changed",
      "Fixed",
      "Removed",
      "Deprecated",
      "Security",
      "Save compatibility",
      "For modders",
      "Compatibility",
      "Compatibility and limits",
      "Balance",
      "Dependencies",
    ];
    const found = looksOf(known);
    expect(found.size).toBe(known.length);
    expect(new Set([...found.values()].map((one) => one.pattern)).size).toBe(
      known.length,
    );
    expect(looksOf(["added"]).get("added")).toEqual(found.get("Added"));
  });

  it("gives any other word a look nobody else has, the same every time and in any order", () => {
    const words = ["Artwork", "Docs", "Hazards", "Known limits", "Notes"];
    const one = looksOf([...words, "Added"]);
    const other = looksOf(["Added", ...words].reverse());
    for (const word of words) expect(other.get(word)).toEqual(one.get(word));
    const said = [...one.values()].map((l) => `${l.pattern} ${l.colour}`);
    expect(new Set(said).size).toBe(said.length);
    // None needs its colour to tell it apart.
    const patterns = words.map((w) => one.get(w)!.pattern);
    expect(new Set(patterns).size).toBe(words.length);
  });

  it("tells a dozen unknown sections apart by pattern alone", () => {
    const words = Array.from({ length: 10 }, (_, i) => `Kind ${i}`);
    const looks = [
      ...looksOf(["Added", "Changed", "Fixed", ...words]).values(),
    ];
    expect(new Set(looks.map((look) => look.pattern)).size).toBe(looks.length);
  });

  it("draws a section named as something every object has", () => {
    for (const word of ["Constructor", "__proto__"])
      expect(() =>
        drawEgg({
          version: "1",
          sections: [word],
          looks: looksOf([word]),
          height: 184,
        }),
      ).not.toThrow();
  });

  it("leaves room for letters as wide as they are tall", () => {
    expect(linesOf("版本一：最初的正式发布版本", 24, 208)).toBe(2);
  });

  it("takes every colour from the theme", () => {
    for (const colour of Object.values(COLOURS))
      expect(colour).toContain("var(--colour-");
  });
});

describe("one egg", () => {
  it("has a band for each entry, from the crown down, in its section's look", () => {
    const egg = drawEgg({
      version: "1.0.0",
      sections: ENTRIES,
      looks,
      height: 200,
    });
    expect(egg.bands.map((band) => band.section)).toEqual(ENTRIES);
    expect(egg.bands.map((band) => band.look)).toEqual(
      ENTRIES.map((section) => looks.get(section)),
    );
    // A line between each two, and a stronger one where a new section begins.
    expect(egg.seams.map((seam) => seam.section)).toEqual([false, true, true]);
    expect(egg.cracks).toBeNull();
  });

  it("begins its last band above the straw, however many it has", () => {
    for (const count of [2, 6, 12, 20]) {
      const sections = Array.from({ length: count }, () => "Added");
      const wish = { version: "1.0.0", sections, looks, height: 200 };
      const lowest = (sunk: number) =>
        Math.max(
          ...placesIn(drawEgg({ ...wish, sunk }).seams.at(-1)!.d).map(
            ([, y]) => y,
          ),
        );
      const straw = 200 - 16;
      // As much of it shows as of any other band.
      expect(straw - lowest(16)).toBeGreaterThan((straw / count) * 0.9);
      expect(lowest(16)).toBeLessThan(lowest(0));
    }
  });

  it("says how many entries it has when there is no room for a band each", () => {
    const sections = Array.from({ length: 60 }, () => "Added");
    const egg = drawEgg({ version: "1.0.0", sections, looks, height: 140 });
    expect(egg.entries).toBe(60);
    expect(egg.bands).toHaveLength(roomForBands(140));
    expect(roomForBands(140)).toBeLessThan(60);
  });

  it("keeps every scale of every pattern within its shell's own width", () => {
    const words = ["", "Added", "Changed", "Fixed", "Removed", "Deprecated"];
    words.push("Security", "Save compatibility", "For modders", "Balance");
    words.push("Compatibility", "Compatibility and limits", "Dependencies");
    words.push("Docs", "Notes", "Artwork", "Hazards");
    const every = looksOf(words);
    for (const word of words) {
      const egg = drawEgg({
        version: word,
        sections: [word, word],
        looks: every,
        height: 160,
      });
      const places = egg.bands.flatMap((band) =>
        band.layers.flatMap((layer) => placesIn(layer.d)),
      );
      expect(places.length).toBeGreaterThan(20);
      for (const [x, y] of places) {
        expect(x).toBeGreaterThanOrEqual(-1);
        expect(x).toBeLessThanOrEqual(egg.width + 1);
        expect(y).toBeGreaterThanOrEqual(-1);
        expect(y).toBeLessThanOrEqual(egg.height * 1.06);
      }
    }
  });

  it("is round: a scale at its edge is narrower than the same one in front", () => {
    const shell = shellOf(154, 200);
    const wide = (round: number) =>
      shell.place(round + 0.2, 0.5)[0] - shell.place(round, 0.5)[0];
    expect(wide(0)).toBeGreaterThan(wide(1.2) * 2);
  });

  it("is the same egg for the same version, and cracks only while it is being written", () => {
    const wish = { version: "1.0.0", sections: ENTRIES, looks, height: 120 };
    expect(drawEgg(wish)).toEqual(drawEgg(wish));
    expect(drawEgg({ ...wish, hatching: true }).cracks?.d).toMatch(/^M/);
  });

  it("is smooth with no entries", () => {
    const egg = drawEgg({ version: "1", sections: [], looks, height: 120 });
    expect(egg.bands).toEqual([]);
    expect(egg.outline).toMatch(/^M/);
  });
});

/** What no picture may do, whatever is in it. */
function holds(scene: Clutch) {
  const boxes = scene.eggs.map((one) => one.press);
  for (const nest of [scene.newer, scene.older])
    if (nest) boxes.push(nest.press);
  for (const box of boxes) {
    expect(box.x).toBeGreaterThanOrEqual(-0.5);
    expect(box.y).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(scene.width + 0.5);
    expect(box.y + box.height).toBeLessThanOrEqual(scene.height + 0.5);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  // Nothing pressable lies over another.
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => {
      const across =
        Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const down =
        Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      expect(across > 0.5 && down > 0.5).toBe(false);
    }),
  );
  for (const one of scene.eggs) {
    // The egg stands in what is pressed for it, above its own words.
    expect(one.x).toBeGreaterThanOrEqual(one.press.x - 1);
    expect(one.x + one.egg.width).toBeLessThanOrEqual(
      one.press.x + one.press.width + 1,
    );
    expect(one.y + one.egg.height).toBeLessThanOrEqual(one.press.y + one.words);
  }
}

describe("the clutch", () => {
  it("has an egg for every version, whatever the width, the count and the size of the text", () => {
    for (const width of [0, 380, 430, 700, 832, 1310, 1968, 2600])
      for (const count of [1, 2, 3, 5, 6])
        for (const letters of [1, 1.5]) {
          const versions = many(count);
          const scene = draw(versions, width, {
            letters,
            older: many(6, 6),
            newer: many(2, 12),
          });
          expect(scene.eggs.map((one) => one.version.version)).toEqual(
            versions.map((one) => one.version),
          );
          holds(scene);
        }
  });

  it("stands the newest first from the left, in rows of three where it is narrow", () => {
    const rowsOf = (scene: Clutch) =>
      new Set(scene.eggs.map((one) => one.press.y)).size;
    const wide = draw(many(6), 1310);
    expect(rowsOf(wide)).toBe(1);
    const xs = wide.eggs.map((one) => one.press.x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(rowsOf(draw(many(6), 430))).toBe(2);
  });

  it("makes a version with more entries a larger egg, gently", () => {
    expect(sizeOf(1)).toBeLessThan(sizeOf(6));
    expect(sizeOf(6)).toBeLessThan(sizeOf(13));
    expect(sizeOf(1)).toBeGreaterThan(sizeOf(400) * 0.7);
  });

  it("draws the pages before and after with their own versions, and leaves them to the pager where it is narrow", () => {
    const more = { older: many(6, 6), newer: many(1, 40) };
    const wide = draw(many(6), 1310, more);
    expect(wide.older!.eggs).toHaveLength(6);
    expect(wide.newer!.eggs.map((one) => one.version.version)).toEqual([
      "0.1182.0",
    ]);
    expect(wide.newer!.press.x).toBeLessThan(wide.eggs[0]!.press.x);
    expect(wide.older!.press.x).toBeGreaterThan(wide.eggs.at(-1)!.press.x);
    const narrow = draw(many(6), 430, more);
    expect([narrow.older, narrow.newer]).toEqual([null, null]);
    expect(draw(many(6), 1310).older).toBeNull();
  });

  it("sets a lantern by each version tests still wait on, inside its own place", () => {
    const [one, two] = [
      version("2.0.0", ENTRIES, { waiting: 12 }),
      version("1"),
    ];
    for (const width of [430, 1310]) {
      const { eggs } = draw([one, two], width);
      expect(eggs.map((egg) => egg.lantern !== null)).toEqual([true, false]);
      const { lantern, press } = eggs[0]!;
      expect(lantern!.x).toBeGreaterThanOrEqual(press.x);
      expect(lantern!.x + 40 * lantern!.scale).toBeLessThanOrEqual(
        press.x + press.width + 0.5,
      );
      // Its number is read at 15 px of its own drawing: never under 12.
      expect(15 * lantern!.scale).toBeGreaterThanOrEqual(12);
    }
  });

  it("leaves room for a long name, and none in it still draws the nest", () => {
    const short = draw([version("1.0.0")], 430);
    const long = draw(
      [version("2.0.0-beta.12+build.77.of.a.long.night.in.the.cavern")],
      430,
    );
    expect(long.eggs[0]!.press.height).toBeGreaterThan(
      short.eggs[0]!.press.height,
    );
    const empty = draw([], 1310);
    expect(empty.eggs).toEqual([]);
    expect(empty.mother.wing.skin).toMatch(/^M/);
    expect(empty.height).toBeGreaterThan(200);
  });

  it("keeps the mother's wing clear of her mouth", () => {
    for (const width of [430, 832, 1310, 1968]) {
      const { mother } = draw(many(6), width);
      const [x] = placesIn(mother.wing.bones[0]!)[0]!;
      const nose = mother.head.x - 95 * mother.head.scale;
      expect(x).toBeLessThan(nose - 10);
    }
  });

  it("is the same picture for the same versions", () => {
    expect(draw(many(6), 1310)).toEqual(draw(many(6), 1310));
  });

  it("draws nothing that is not a number", () => {
    const said = JSON.stringify(
      draw(many(6), 1968, { older: many(6, 6), newer: many(6, 12) }),
    );
    expect(said).not.toMatch(/NaN|Infinity|undefined/);
  });
});

describe("the words round it", () => {
  it("knows how many lines words take", () => {
    expect(linesOf("0.238.0", 20, 160)).toBe(1);
    expect(linesOf("Not yet in a version", 20, 120)).toBe(2);
    expect(linesOf("2.0.0-beta.12+build.77", 20, 60)).toBeGreaterThan(3);
  });
});
