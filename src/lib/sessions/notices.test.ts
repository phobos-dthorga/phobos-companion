import { describe, expect, it } from "vitest";
import { cameFrom, stemsOf, type Leaf } from "./family";
import {
  besideNeeds,
  KINDS,
  linesFor,
  questionsOf,
  type Notice,
  type NoticeKind,
} from "./notices";

const notice = (
  kind: NoticeKind,
  name: string,
  more: Partial<Notice> = {},
): Notice => ({
  kind,
  key: `${kind} ${name}`,
  session: "a1",
  name,
  at: "2027-01-01T10:00:00Z",
  facts: {},
  ...more,
});

describe("what is worth saying once", () => {
  it("says two of a kind apart, and three as one line", () => {
    const two = ["A", "B"].map((name) =>
      notice("long", name, { facts: { times: 7 } }),
    );
    expect(linesFor(two).map((line) => [line.key, line.args.name])).toEqual([
      ["notice-long-one", "A"],
      ["notice-long-one", "B"],
    ]);
    const [line, ...rest] = linesFor([...two, notice("long", "C")]);
    expect(rest).toEqual([]);
    expect(line).toMatchObject({ key: "notice-long-many", args: { count: 3 } });
    expect(line!.of.map((one) => one.name)).toEqual(["A", "B", "C"]);
  });

  it("keeps one order of kinds, and says none it does not know", () => {
    const mixed = [
      notice("notStarted", "N"),
      notice("waits", "W"),
      notice("drive" as NoticeKind, "D"),
    ];
    expect(linesFor(mixed).map((line) => line.kind)).toEqual([
      "waits",
      "notStarted",
    ]);
    expect(new Set(KINDS.map((one) => one.kind)).size).toBe(KINDS.length);
  });

  it("puts the newest question first, and leaves out one with no sentence", () => {
    const at = (day: number, question?: string) =>
      notice("question", `day ${day}`, {
        at: `2026-12-${day}T10:00:00Z`,
        facts: { question },
      });
    expect(
      questionsOf([at(28, "Old?"), at(31, "New?"), at(30)]).map(
        (one) => one.name,
      ),
    ).toEqual(["day 31", "day 28"]);
  });

  it("does not say beside Needs you what stands under it already", () => {
    const all = [
      notice("waits", "A"),
      notice("question", "B"),
      notice("stoppedTwice", "C"),
      notice("stoppedTwice", "D"),
      notice("long", "C"),
    ];
    expect(besideNeeds(all, ["C"]).map((one) => one.key)).toEqual([
      "stoppedTwice D",
      "long C",
    ]);
  });
});

describe("the family of sessions", () => {
  const leaf = (id: string, parent: string | null, more = {}): Leaf => ({
    id,
    name: id,
    doing: "off",
    runs: false,
    began: null,
    last: null,
    parent,
    across: null,
    folder: null,
    ...more,
  });

  it("hangs each from the one it came from, and loses none", () => {
    const stems = stemsOf([
      leaf("a", null),
      leaf("b", "a"),
      leaf("c", "b"),
      leaf("lost", "gone"),
      leaf("itself", "itself"),
    ]);
    expect(stems.map((stem) => stem.leaf.id)).toEqual(["a", "lost", "itself"]);
    expect(stems[0]!.children[0]!.children[0]!.leaf.id).toBe("c");
  });

  it("counts what came from another, one of another design too", () => {
    const branch = {
      project: "lamp",
      title: "The lamp",
      runs: 0,
      last: null,
      leaves: [
        leaf("a", null),
        leaf("b", "a"),
        leaf("c", null, { across: "The well" }),
      ],
    };
    expect(cameFrom({ days: 7, alone: 1, branches: [branch] })).toBe(2);
  });
});
