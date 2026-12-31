import { describe, expect, it } from "vitest";
import {
  deafForLines,
  mayTakeBack,
  since,
  type Message,
  type MessageState,
} from "./speaking";
import { longOpen, sharedWords, windowsOf } from "./starting";
import type { Session } from "./types";

/** Handoffs that wait, and messages left (0.244.0). Invented. */
const NOW = new Date("2026-12-31T12:00:00Z");

describe("a handoff that waits", () => {
  it("has a button for its project's window, the one in front, or both", () => {
    expect(windowsOf("project")).toEqual(["own"]);
    expect(windowsOf("front")).toEqual(["front"]);
    expect(windowsOf("both")).toEqual(["own", "front"]);
  });

  it("is said to be waiting long only when it was opened a day ago", () => {
    expect(longOpen({ opened: null }, NOW)).toBe(false);
    expect(longOpen({ opened: { time: "2026-12-31T11:00:00Z" } }, NOW)).toBe(
      false,
    );
    expect(longOpen({ opened: { time: "2026-12-30T11:00:00Z" } }, NOW)).toBe(
      true,
    );
  });

  it("says which way round two of them wait", () => {
    const shared = {
      with: "lamp-s2",
      handoff: "1-lamp-s2",
      taken: null,
      words: "both change a.cs",
    };
    expect(sharedWords({ ...shared, kind: "files" }).key).toBe(
      "handoff-beside-files",
    );
    expect(sharedWords({ ...shared, kind: "after" }).key).toBe(
      "handoff-beside-after",
    );
    expect(sharedWords({ ...shared, kind: "waitsForIt" }).key).toBe(
      "handoff-beside-before",
    );
    const waiting = [{ id: "1-lamp-s2", name: "A coloured lamp" }];
    expect(sharedWords({ ...shared, kind: "files" }).args.with).toBe("lamp-s2");
    expect(sharedWords({ ...shared, kind: "files" }, waiting).args.with).toBe(
      "A coloured lamp",
    );
  });
});

describe("a message", () => {
  const message = (state: MessageState): Message => ({
    id: "20261231-101500",
    from: { kind: "person" },
    to: { id: "a", name: "Boats" },
    kept: "1",
    shown: state === "kept" ? null : "2",
    read: state === "read" ? "3" : null,
    takenBack: state === "takenBack" ? "4" : null,
    state,
  });

  it("says since when it is as it is", () => {
    expect(since(message("kept"))).toBe("1");
    expect(since(message("shown"))).toBe("2");
    expect(since(message("read"))).toBe("3");
    expect(since(message("takenBack"))).toBe("4");
  });

  it("can be taken back until its session has read it", () => {
    expect(mayTakeBack(message("kept"))).toBe(true);
    expect(mayTakeBack(message("shown"))).toBe(true);
    expect(mayTakeBack(message("read"))).toBe(false);
    expect(mayTakeBack(message("takenBack"))).toBe(false);
  });

  it("points to the settings only where they are what is missing", () => {
    const deaf = (why: Session["deaf"]) => ({ deaf: why }) as Session;
    expect(deafForLines([deaf(null), deaf("program"), deaf("id")])).toBe(false);
    expect(deafForLines([deaf(null), deaf("lines")])).toBe(true);
  });
});
