import { describe, expect, it } from "vitest";
import { isKnownKind, KIND_LOOKS, lanes } from "./presentation";
import { laid, MARKS, markOf, moved } from "./marks";
import {
  drawChart,
  drawDay,
  halfFor,
  LEAST,
  MOUTH,
  ordered,
  QUIET,
  type Chart,
  type River,
} from "./rivers";
import { drawScenery, STAMPS } from "./scenery";
import { DRAGON, furnish, ISLAND, WHALE } from "./sea";
import type { Fact, FactKind } from "./types";
import { aboutWords, monthWords } from "./words";

/** So many days from one in September, over months of different lengths. */
const dayAt = (i: number) =>
  new Date(Date.UTC(2026, 8, 20 + i)).toISOString().slice(0, 10);

function on(
  day: number,
  product: string,
  kind: FactKind = "version-written",
  more: Partial<Fact> = {},
): Fact {
  return {
    kind,
    time: `${dayAt(day)}T12:00:00+00:00`,
    source: "git",
    product,
    repository: "repo",
    changelog: `mods/${product}/CHANGELOG.md`,
    ...more,
  };
}

const times = (count: number, make: (i: number) => Fact) =>
  Array.from({ length: count }, (_, i) => make(i));

/** Rivers of every fate: to the sea, joining, joining one that joins, ending alone, renamed, and one day long. */
const HISTORY: Fact[] = [
  ...times(30, (i) => on(i, "Main", "installed")),
  ...times(60, () => on(12, "Main")),
  ...times(9, (i) => on(i * 3, "Second")),
  on(2, "Early", "product-started"),
  on(8, "Early", "product-ended", { mergedInto: "Main" }),
  on(3, "Later", "product-started"),
  on(18, "Later", "product-ended", { mergedInto: "Main" }),
  on(1, "Latest"),
  on(22, "Latest", "product-ended", { mergedInto: "Main" }),
  on(0, "Small stream"),
  on(6, "Small stream", "product-ended", { mergedInto: "Later" }),
  on(4, "Alone"),
  on(9, "Alone", "product-ended"),
  on(5, "Before", "installed", { productId: "one-mod" }),
  on(11, "After", "product-renamed", { productId: "one-mod" }),
  on(20, "After", "installed", { productId: "one-mod" }),
  on(29, "New today", "product-started"),
];

function draw(facts: Fact[], width = 1200, text = 1): Chart {
  const found = lanes(facts);
  return drawChart({ lanes: found.lanes, days: found.days, width, text });
}

const named = (chart: Chart, name: string): River =>
  chart.rivers.find((river) => river.lane.name === name)!;

/** Every number in a path, for looking for one that is none. */
const broken = (d: string) => /NaN|Infinity|undefined/.test(d);

describe("the Timeline's rivers", () => {
  const chart = draw(HISTORY);

  it("shows every fact that belongs to a product, on its own day", () => {
    const shown = chart.rivers.flatMap((river) =>
      river.stops.flatMap((stop) => stop.cell.facts),
    );
    expect(new Set(shown)).toEqual(new Set(HISTORY));
    const acrossOf = new Map(chart.days.map((one) => [one.day, one.x]));
    for (const river of chart.rivers)
      for (const stop of river.stops)
        expect(stop.x).toBe(acrossOf.get(stop.day));
  });

  it("gives each day of each product a button of its own, never smaller than a control", () => {
    for (const width of [480, 1366, 1920, 2560])
      for (const text of [1, 1.5, 2]) {
        const one = draw(HISTORY, width, text);
        expect(one.day).toBeGreaterThanOrEqual(LEAST);
        one.rivers.forEach((river, i) => {
          expect(river.height).toBeGreaterThanOrEqual(LEAST);
          const above = one.rivers[i - 1];
          if (above)
            expect(river.top).toBeGreaterThanOrEqual(above.top + above.height);
        });
      }
  });

  it("draws nothing outside its frame, and every mark inside its row", () => {
    for (const width of [480, 1366, 2560]) {
      const one = draw(HISTORY, width);
      expect(one.width).toBeGreaterThanOrEqual(width);
      for (const river of one.rivers) {
        for (const [x, y, half] of river.course) {
          expect(x).toBeGreaterThan(one.names);
          expect(x).toBeLessThanOrEqual(one.width);
          expect(y - half).toBeGreaterThan(one.horizon);
          expect(y + half).toBeLessThan(one.height);
        }
        for (const stop of river.stops) {
          expect(stop.y).toBeGreaterThan(river.top + 10);
          expect(stop.y).toBeLessThan(river.top + river.height - 10);
        }
      }
    }
  });

  it("runs wider on a day when more happened, and narrow on a day when nothing did", () => {
    expect(halfFor(0, 100)).toBe(QUIET);
    expect(halfFor(40, 100)).toBeGreaterThan(halfFor(10, 100));
    const wideOn = (river: River, day: number) => {
      const x = chart.days.find((one) => one.day === dayAt(day))!.x;
      return river.course.reduce((a, b) =>
        Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a,
      )[2];
    };
    const main = named(chart, "Main");
    expect(wideOn(main, 12)).toBeGreaterThan(wideOn(main, 5) * 1.8);
    expect(wideOn(named(chart, "After"), 15)).toBeLessThan(5);
  });

  it("takes each river where it went: the sea, another river, or the sand", () => {
    const main = named(chart, "Main");
    expect(main.fate).toBe("sea");
    expect(main.to).toBeGreaterThan(chart.shore);
    expect(main.to).toBeLessThan(chart.shore + MOUTH + chart.day);
    const alone = named(chart, "Alone");
    expect(alone.fate).toBe("sand");
    expect(alone.to).toBeLessThan(chart.shore);
    for (const [name, into] of [
      ["Early", "Main"],
      ["Later", "Main"],
      ["Latest", "Main"],
      ["Small stream", "Later"],
    ] as const) {
      const river = named(chart, name);
      expect(river.fate).toBe("joins");
      const [x, y] = river.course[river.course.length - 1]!;
      const nearest = named(chart, into).course.reduce((a, b) =>
        Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a,
      );
      expect(Math.abs(nearest[1] - y)).toBeLessThan(4);
    }
  });

  it("joins another river by the end of the day after its last, however far away that lies", () => {
    for (const width of [480, 1366, 2560]) {
      const one = draw(HISTORY, width);
      for (const river of one.rivers.filter((r) => r.fate === "joins")) {
        const last = river.stops[river.stops.length - 1]!.x;
        expect(river.to - last, river.lane.name).toBeLessThan(one.day * 2);
      }
    }
  });

  it("draws the water of one that joins before the river it joins", () => {
    const names = chart.waters.map((river) => river.lane.name);
    expect(names).toHaveLength(chart.rivers.length);
    expect(names.indexOf("Early")).toBeLessThan(names.indexOf("Main"));
    expect(names.indexOf("Small stream")).toBeLessThan(names.indexOf("Later"));
  });

  it("says where days are left out of the scale, and how many", () => {
    const one = draw([on(0, "Only"), on(1, "Only"), on(6, "Only")]);
    expect(one.days.map((day) => day.skipped)).toEqual([0, 0, 4]);
  });

  it("keeps a renamed product one river, under its new name", () => {
    expect(chart.rivers.some((river) => river.lane.name === "Before")).toBe(
      false,
    );
    expect(named(chart, "After").stops).toHaveLength(3);
  });

  it("lets no river cross another: two are in the same order wherever both run", () => {
    // A great many joining one another, each on a day of its own.
    const many: Fact[] = [...HISTORY];
    for (let i = 0; i < 24; i++) {
      many.push(on(i % 9, `Stream ${i}`));
      many.push(
        on(9 + ((i * 7) % 19), `Stream ${i}`, "product-ended", {
          mergedInto: i % 5 === 4 ? `Stream ${i - 1}` : i % 2 ? "Main" : "New",
        }),
      );
    }
    many.push(on(8, "New"), on(29, "New"));
    for (const facts of [HISTORY, many]) {
      const one = draw(facts);
      one.rivers.forEach((upper, i) => {
        for (const lower of one.rivers.slice(i + 1))
          for (const [x, y] of upper.course) {
            const beside = lower.course.find(
              ([other]) => Math.abs(other - x) < one.day / 8,
            );
            if (beside)
              expect(
                y - beside[1],
                `${upper.lane.name} over ${lower.lane.name} at ${x}`,
              ).toBeLessThan(4);
          }
      });
    }
  });

  it("puts those that joined beside the one they joined, the earliest nearest", () => {
    const names = ordered(lanes(HISTORY).lanes).map((lane) => lane.name);
    const main = names.indexOf("Main");
    expect(names.slice(main - 2, main + 3)).toEqual([
      "Latest",
      "Early",
      "Main",
      "Small stream",
      "Later",
    ]);
  });

  it("gives each a row when two say they joined each other", () => {
    const facts = [
      on(0, "One"),
      on(3, "One", "product-ended", { mergedInto: "Two" }),
      on(1, "Two"),
      on(3, "Two", "product-ended", { mergedInto: "One" }),
    ];
    const one = draw(facts);
    expect(one.rivers.map((river) => river.lane.name).sort()).toEqual([
      "One",
      "Two",
    ]);
    for (const river of one.rivers) expect(broken(river.water)).toBe(false);
  });

  it("names each month once, over all of its days", () => {
    expect(chart.months.map((one) => one.day.slice(0, 7))).toEqual([
      "2026-09",
      "2026-10",
    ]);
    expect(chart.months.reduce((sum, one) => sum + one.width, 0)).toBe(
      chart.day * chart.days.length,
    );
  });

  it("gives screenshots a row of their own under the rivers", () => {
    const found = lanes(HISTORY);
    const one = drawChart({
      lanes: found.lanes,
      days: found.days,
      shots: new Map([
        [dayAt(4), 3],
        [dayAt(7), 0],
      ]),
      width: 1200,
    });
    expect(one.road?.stops).toMatchObject([{ day: dayAt(4), count: 3 }]);
    expect(one.road!.top).toBeGreaterThanOrEqual(one.foot);
    expect(one.road!.height).toBeGreaterThanOrEqual(LEAST);
    expect(one.road!.top + one.road!.height).toBeLessThanOrEqual(one.height);
    expect(chart.road).toBeNull();
  });

  it("makes a row tall enough for a long name in large text", () => {
    const long = "A very long name that a person gave to a small mod";
    const small = draw([on(0, long)], 480);
    const large = draw([on(0, long)], 480, 2);
    expect(large.rivers[0]!.height).toBeGreaterThan(small.rivers[0]!.height);
    // No word is cut in the middle: the column is as wide as the longest.
    const wide = draw([on(0, "Phobos Manufacturing")], 480, 2);
    expect(wide.names).toBeGreaterThan(13 * 8 * 2);
    expect(wide.names).toBeLessThan(480 * 0.56);
  });

  it("draws the same picture from the same history", () => {
    expect(draw(HISTORY)).toEqual(chart);
    expect(drawScenery(draw(HISTORY))).toEqual(drawScenery(chart));
    expect(furnish(draw(HISTORY))).toEqual(furnish(chart));
  });

  it("draws nothing, one day and a very long history without a broken line", () => {
    const huge: Fact[] = [];
    for (let i = 0; i < 40; i++)
      for (let day = i; day < 400; day += 1 + (i % 7))
        huge.push(on(day, `Mod ${i}`));
    for (const facts of [[], [on(0, "Only")], huge]) {
      const one = draw(facts);
      const land = drawScenery(one);
      for (const d of [
        ...one.rivers.flatMap((r) => [r.water, r.deep, r.current, r.bank]),
        land.contours,
        land.strong,
        land.sea,
        land.waves,
        land.swell,
        ...land.ranges,
        ...land.tides,
        furnish(one).light,
      ])
        expect(broken(d)).toBe(false);
      expect(one.rivers.flatMap((river) => river.stops)).toHaveLength(
        new Set(facts.map((fact) => `${fact.product} ${fact.time}`)).size,
      );
    }
  }, 30_000);
});

describe("the land and the sea of the chart", () => {
  const wideOf = new Map(STAMPS.map((stamp) => [stamp.id, stamp]));

  it("stands no hill, wood or house on a river or its marks", () => {
    for (const width of [480, 1920]) {
      const chart = draw(HISTORY, width);
      const { placed } = drawScenery(chart);
      expect(placed.length).toBeGreaterThan(20);
      for (const one of placed) {
        const { wide, high } = wideOf.get(one.id)!;
        expect(one.x).toBeLessThan(chart.shore);
        const from = one.x - (wide / 2) * one.scale * 0.8;
        const to = one.x + (wide / 2) * one.scale * 0.8;
        for (const river of chart.rivers)
          for (const stop of river.stops) {
            if (stop.x < from || stop.x > to) continue;
            const above = one.y < stop.y;
            const below = one.y - high * one.scale > stop.y;
            expect(above || below, `${one.id} on ${river.lane.name}`).toBe(
              true,
            );
          }
      }
    }
  });

  it("keeps the dragon, the compass, the island and the whale in the sea and off one another", () => {
    for (const [facts, width] of [
      [HISTORY, 480],
      [HISTORY, 1366],
      [HISTORY, 2560],
      [[on(0, "Only")], 1366],
    ] as const) {
      const chart = draw([...facts], width);
      const sea = furnish(chart);
      const boxes = [
        {
          x: sea.dragon.x,
          y: sea.dragon.y,
          width: DRAGON.width * sea.dragon.scale,
          height: DRAGON.height * sea.dragon.scale,
        },
        {
          x: sea.compass.x - sea.compass.r,
          y: sea.compass.y - sea.compass.r,
          width: sea.compass.r * 2,
          height: sea.compass.r * 2,
        },
        ...(
          [
            [sea.island, ISLAND],
            [sea.whale, WHALE],
          ] as const
        ).flatMap(([at, own]) =>
          at
            ? [
                {
                  x: at.x,
                  y: at.y,
                  width: own.width * at.scale,
                  height: own.height * at.scale,
                },
              ]
            : [],
        ),
      ];
      boxes.forEach((box, i) => {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(sea.width + 1);
        expect(box.y).toBeGreaterThanOrEqual(chart.horizon - 1);
        expect(box.y + box.height).toBeLessThanOrEqual(chart.height + 1);
        for (const other of boxes.slice(0, i))
          expect(
            box.y > other.y + other.height - 4 ||
              box.x > other.x + other.width - 1,
          ).toBe(true);
      });
      expect(sea.moon.y - sea.moon.r).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("the chart's words", () => {
  it("never names a month so that its year reads as a day", () => {
    expect(monthWords("2026-12-04", false)).toBe("Dec 2026");
    expect(monthWords("2026-12-04", true)).toBe("Dec");
  });

  it("shows a summary as it is written, and the commit's subject where there is none", () => {
    const said = (summary: string) =>
      aboutWords(on(0, "Only", "version-written", { summary }));
    const long =
      "Air combat: aircraft as air-defence targets, warning receivers, chaff and flares, oxygen and turrets aiming worse";
    expect(said(long)).toBe(long);
    expect(said("The new look")).toBe("The new look");
    expect(
      aboutWords(on(0, "Only", "version-written", { subject: "A commit" })),
    ).toBe("A commit");
  });
});

describe("the marks", () => {
  it("draws every kind, one it does not know and screenshots, no two alike", () => {
    const known = new Map(MARKS);
    for (const kind of [...Object.keys(KIND_LOOKS), "other", "shots"])
      expect(known.has(kind), kind).toBe(true);
    const drawn = MARKS.map(([, shapes]) => shapes.map((s) => s.d).join(" "));
    expect(new Set(drawn).size).toBe(MARKS.length);
    expect(isKnownKind("something-new")).toBe(false);
    expect(markOf("something-new")).toBe("other");
  });

  it("moves a drawing whole, whatever letters it is written in", () => {
    expect(moved("M0 0H4V6L-1 -2A2 3 0 1 1 5 6Z", 10, 20, 2)).toBe(
      "M10 20H18V32L8 16A4 6 0 1 1 20 32Z",
    );
  });

  it("lays many marks of a kind as one, so a long history stays quick", () => {
    const all = times(200, (i) => on(i, "Main")).map((fact, i) => ({
      kind: fact.kind,
      x: i * 44,
      y: 50,
    }));
    const found = laid([...all, { kind: "installed", x: 5, y: 5 }], 1);
    expect(found.map((one) => one.kind)).toEqual([
      "version-written",
      "installed",
    ]);
  });
});

describe("a day's own water", () => {
  it("puts each hour's mark in its hour, on the water, inside the strip", () => {
    const strip = drawDay(
      "2026-11-18",
      [
        { hour: 0, count: 1, kind: "installed" },
        { hour: 13, count: 90, kind: "version-written" },
        { hour: 23, count: 4, kind: "backed-up" },
      ],
      480,
      50,
    );
    expect(strip.marks.map((mark) => mark.x)).toEqual([10, 270, 470]);
    for (const mark of strip.marks) {
      expect(mark.y).toBeGreaterThan(5);
      expect(mark.y).toBeLessThan(45);
    }
    expect(broken(strip.water + strip.current + strip.bank)).toBe(false);
  });
});
