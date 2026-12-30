import { describe, expect, it } from "vitest";
import { drawDragon } from "./dragon";
import type { Stretch, Turn } from "./presentation";
import type { Waiting } from "./types";

function stretch(
  id: string,
  from: number,
  to: number,
  minutes: number,
  passed = true,
): Stretch {
  return {
    id,
    by: id,
    began: "2026-12-30T01:00:00Z",
    minutes,
    passed,
    from,
    to,
  };
}

function turn(by: string, more: Partial<Waiting> = {}): Turn {
  const waiting: Waiting = {
    id: by,
    place: 1,
    by,
    why: "",
    stuck: false,
    joinedAt: null,
    after: [],
    lands: [],
    note: null,
    usual: null,
    repository: null,
    marked: false,
    ...more,
  };
  return { waiting, at: null, minutes: null, guessed: false };
}

const RUNS = [stretch("a", 0, 0.25, 5), stretch("b", 0.25, 1, 15)];
const wide = { runs: RUNS, running: 0.5, turns: [], width: 1000 };

describe("the dragon", () => {
  it("has one spine plate a minute, every fifth of them marked", () => {
    const { body } = drawDragon(wide);
    expect(body.map((one) => one.plates.length)).toEqual([5, 15]);
    expect(body[1]!.plates.filter((plate) => plate.fifth)).toHaveLength(3);
  });

  it("draws a run that failed as one gap, with no plates or scales", () => {
    const [gap] = drawDragon({
      ...wide,
      runs: [stretch("f", 0, 1, 9, false)],
    }).body;
    expect(gap!.gap).not.toBeNull();
    expect([gap!.pieces, gap!.plates, gap!.scales]).toEqual([[], [], []]);
  });

  it("writes a time only under a stretch with room for it", () => {
    const { body } = drawDragon({
      ...wide,
      runs: [stretch("thin", 0, 0.05, 1), stretch("wide", 0.05, 1, 19)],
    });
    expect(body[0]!.timeAt).toBeNull();
    expect(body[1]!.timeAt).not.toBeNull();
  });

  it("leaves out a time that would touch the one before", () => {
    const seven = Array.from({ length: 7 }, (_, i) =>
      stretch(`${i}`, i / 7, (i + 1) / 7, 3),
    );
    const at = drawDragon({ ...wide, runs: seven, width: 830 })
      .body.map((one) => one.timeAt)
      .filter((x) => x !== null);
    expect(at.length).toBeGreaterThan(2);
    for (let i = 1; i < at.length; i++)
      expect(at[i]! - at[i - 1]!).toBeGreaterThanOrEqual(66);
  });

  it("breathes further the nearer the run is to its usual time", () => {
    const reach = (running: number | null) =>
      drawDragon({ ...wide, running }).fire!.glow.r;
    expect(reach(0.9)).toBeGreaterThan(reach(0.1));
    expect(reach(4)).toBe(reach(1));
    expect(reach(null)).toBe(reach(0.5));
  });

  it("sleeps only when nothing ran today and nothing runs", () => {
    const asleep = drawDragon({ ...wide, runs: [], running: false });
    expect(asleep.sleep).toHaveLength(3);
    expect(asleep.bare).not.toBeNull();
    expect(asleep.fire).toBeNull();
    expect(drawDragon({ ...wide, running: false }).sleep).toEqual([]);
    expect(drawDragon({ ...wide, runs: [], running: 0.2 }).sleep).toEqual([]);
  });

  it("numbers only the lanterns that can go, and joins one to what it waits for", () => {
    const { lanterns, waits } = drawDragon({
      ...wide,
      turns: [
        turn("Ada", { lands: ["Kit 1.2.0"] }),
        turn("Bo", { stuck: true, after: ["kit 1.2.0"] }),
        turn("Cy"),
      ],
    });
    expect(lanterns.map((one) => one.number)).toEqual([1, null, 2]);
    expect(lanterns.map((one) => one.first)).toEqual([true, false, false]);
    expect(waits).toHaveLength(1);
  });

  it("says how many wait beyond the lanterns there is room for", () => {
    const nine = Array.from({ length: 9 }, (_, i) => turn(`${i}`));
    expect(drawDragon({ ...wide, turns: nine }).more?.count).toBe(3);
    expect(drawDragon({ ...wide, turns: nine, width: 400 }).more?.count).toBe(
      4,
    );
  });

  it("keeps every part inside the picture at every width", () => {
    const turns = Array.from({ length: 9 }, (_, i) => turn(`${i}`));
    for (const width of [0, 320, 500, 719, 720, 1000, 1600]) {
      const scene = drawDragon({ ...wide, running: 1, turns, width });
      expect(scene.width).toBeGreaterThanOrEqual(320);
      for (const one of scene.lanterns) {
        expect(one.x).toBeGreaterThan(0);
        expect(one.x).toBeLessThan(scene.width);
        expect(one.y).toBeLessThan(scene.height);
      }
      expect(scene.head.x).toBeLessThan(scene.width);
      expect(JSON.stringify(scene)).not.toContain("NaN");
    }
  });
});
