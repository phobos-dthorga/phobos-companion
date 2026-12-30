import { describe, expect, it } from "vitest";
import { MOST_LANES, drawSky, steady, ticksFor } from "./sky";
import { commit, run, session, story, turned } from "./sample";

const minutesPast = (hour: number, minutes = 0) =>
  new Date(2026, 11, 30, hour, minutes).toISOString();

describe("the night sky", () => {
  const told = story({
    from: minutesPast(0),
    to: minutesPast(8),
    sessions: [
      session("a", minutesPast(0), minutesPast(4), [
        [minutesPast(0), minutesPast(1)],
        [minutesPast(3), minutesPast(4)],
      ]),
      session("b", minutesPast(2), minutesPast(6), [
        [minutesPast(2), minutesPast(6)],
      ]),
    ],
    events: [
      commit("a", minutesPast(1), 2),
      commit("a", minutesPast(3, 30), 60),
      run("b", minutesPast(3), 6, true),
      run("b", minutesPast(4), 12, false),
      turned("b", minutesPast(5)),
    ],
  });
  const sky = drawSky(told, 1200);

  it("puts a moment where its share of the night is", () => {
    const [, second] = sky.lanes[0]!.stars;
    expect(second!.x).toBeCloseTo(
      sky.from + (3.5 / 8) * (sky.to - sky.from),
      5,
    );
  });

  it("keeps each constellation in its own lane, in the order they began", () => {
    expect(sky.lanes.map((lane) => lane.session?.key)).toEqual(["a", "b"]);
    const half = (sky.lanes[1]!.y - sky.lanes[0]!.y) / 2;
    for (const lane of sky.lanes)
      for (const star of lane.stars)
        expect(Math.abs(star.y - lane.y)).toBeLessThan(half);
  });

  it("draws the line solid where a session worked and dotted where it did not", () => {
    expect(sky.lanes[0]!.worked.match(/M/g)).toHaveLength(2);
    expect(sky.lanes[0]!.quiet.match(/M/g)).toHaveLength(1);
    expect(sky.lanes[1]!.quiet).toBe("");
  });

  it("makes a larger piece of work a brighter star, never larger than its lane", () => {
    const [small, large] = sky.lanes[0]!.stars;
    expect(large!.size).toBeGreaterThan(small!.size);
    expect(large!.size).toBeLessThanOrEqual(1.35);
  });

  it("raises a hill for each check, higher the longer it ran, and no star for one that passed", () => {
    expect(sky.hills).toHaveLength(2);
    expect(sky.hills[1]!.block.height).toBeGreaterThan(
      sky.hills[0]!.block.height,
    );
    expect(sky.lanes[1]!.stars.map((star) => star.mark)).toEqual([
      "failed",
      "turned",
    ]);
  });

  it("joins what happened at nearly the same moment into one star that holds it all", () => {
    const busy = drawSky(
      story({
        from: minutesPast(0),
        to: minutesPast(8),
        sessions: [session("a", minutesPast(0), minutesPast(4))],
        events: [0, 1, 2].map((i) => commit("a", minutesPast(2, i), 1)),
      }),
      1200,
    );
    expect(busy.lanes[0]!.stars).toHaveLength(1);
    expect(busy.lanes[0]!.stars[0]!.events).toHaveLength(3);
  });

  it("shows the first light only once the person came back", () => {
    expect(sky.dawn).not.toBeNull();
    expect(
      drawSky({ ...told, window: { ...told.window, going: true } }, 1200).dawn,
    ).toBeNull();
  });

  it("gives lanes to those with the most to tell, and says how many have none", () => {
    const names = Array.from({ length: 20 }, (_, i) => `s${i}`);
    const crowd = drawSky(
      story({
        from: minutesPast(0),
        to: minutesPast(8),
        sessions: names.map((name) =>
          session(name, minutesPast(1), minutesPast(2)),
        ),
        events: [
          commit("s19", minutesPast(1, 30), 3),
          { ...commit("s1", minutesPast(1, 40), 3), session: null },
        ],
      }),
      1200,
    );
    expect(crowd.lanes).toHaveLength(MOST_LANES);
    expect(crowd.lanes.at(-1)!.session).toBeNull();
    expect(crowd.lanes.map((lane) => lane.session?.key)).toContain("s19");
    expect(crowd.more).toBe(7);
  });

  it("puts each name over its lane in a narrow window, and grows with larger text", () => {
    const narrow = drawSky(told, 400);
    expect(narrow.lanes[0]!.nameAt.y).toBeLessThan(narrow.lanes[0]!.y - 8);
    expect(drawSky(told, 1200, 2).height).toBeGreaterThan(sky.height);
  });

  it("stays the same between two looks", () => {
    expect(drawSky(told, 1200)).toEqual(sky);
    expect(steady("a night")).toBe(steady("a night"));
  });
});

describe("the times along the ground", () => {
  const from = new Date(2026, 11, 30, 22, 40).getTime();
  const hour = 3_600_000;

  it("are whole hours, no more than there is room for", () => {
    const ticks = ticksFor(from, from + 8 * hour, 100, 1000, 90);
    expect(ticks.length).toBeGreaterThan(3);
    expect(ticks.length).toBeLessThanOrEqual(10);
    for (const { at } of ticks) expect(new Date(at).getMinutes()).toBe(0);
  });

  it("are days in a week", () => {
    const ticks = ticksFor(from, from + 168 * hour, 100, 1000, 90);
    expect(ticks.every((tick) => tick.day)).toBe(true);
    for (const { at } of ticks) expect(new Date(at).getHours()).toBe(0);
  });
});
