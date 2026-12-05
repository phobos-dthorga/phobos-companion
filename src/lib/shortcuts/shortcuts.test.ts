import { describe, expect, it } from "vitest";
import { ACTIONS, action, NEAR_KEYS, together } from "./actions";
import {
  actionFor,
  fromFile,
  keysNow,
  NOTHING_SAVED,
  refusal,
  resolve,
  setKey,
  type Saved,
  withDefault,
  withKey,
} from "./bindings";
import { belongsElsewhere, keyOf, keyWords } from "./keys";

const press = (
  key: string,
  held: Partial<{
    ctrlKey: boolean;
    altKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  }> = {},
) => ({
  key,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  ...held,
});

describe("keys", () => {
  it("names a press the same way whatever case or modifiers", () => {
    expect(keyOf(press("A"))).toBe("a");
    expect(keyOf(press("?"))).toBe("?");
    expect(keyOf(press(" "))).toBe("Space");
    expect(keyOf(press("s", { ctrlKey: true }))).toBe("Ctrl+s");
    expect(keyOf(press("Shift"))).toBeNull();
  });

  it("writes a key as people read it", () => {
    expect(keyWords("a")).toBe("A");
    expect(keyWords("Ctrl+s")).toBe("Ctrl + S");
    expect(keyWords("Backspace")).toBe("Backspace");
  });

  it("leaves a press in a text box to the box", () => {
    const inside = (holds: boolean) =>
      ({ closest: () => (holds ? {} : null) }) as unknown as EventTarget;
    expect(belongsElsewhere(inside(true))).toBe(true);
    expect(belongsElsewhere(inside(false))).toBe(false);
    expect(belongsElsewhere(null)).toBe(false);
  });
});

describe("the defaults", () => {
  it("give actions that can work together different keys, none of them kept for moving around", () => {
    for (const a of ACTIONS)
      for (const b of ACTIONS)
        if (a !== b && a.defaultKey && a.defaultKey === b.defaultKey)
          expect(together(a.scope, b.scope), `${a.id} and ${b.id}`).toBe(false);
    expect(
      ACTIONS.every(
        (a) =>
          a.defaultKey === null ||
          refusal(a.id, a.defaultKey, NOTHING_SAVED) === null,
      ),
    ).toBe(true);
  });

  // 0.55.0: once every letter was taken, the owner allowed keys held with Shift, Ctrl or Alt ("just using Shift, Ctrl, Alt"); a
  // single key stays first where one is free, and nothing needs more than one key held besides the one pressed.
  it("hold at most one of Shift, Ctrl or Alt", () => {
    for (const a of ACTIONS) {
      if (!a.defaultKey || a.defaultKey === "+") continue;
      const held = a.defaultKey.split("+").slice(0, -1);
      // A key the system holds while the game is in front (0.98.0) holds two, so the game never loses a key of its own.
      expect(held.length, a.id).toBeLessThanOrEqual(a.system ? 2 : 1);
      expect(["Shift", "Ctrl", "Alt"]).toEqual(expect.arrayContaining(held));
    }
  });
});

describe("the owner's keys", () => {
  it("does an action only in a scope that is working", () => {
    expect(actionFor("8", NOTHING_SAVED, new Set(["everywhere"]))).toBe(
      "page.timeline",
    );
    expect(actionFor("j", NOTHING_SAVED, new Set(["everywhere"]))).toBeNull();
    expect(actionFor("j", NOTHING_SAVED, new Set(["code"]))).toBe(
      "code.next-file",
    );
  });

  it("does nothing when shortcuts are off", () => {
    expect(
      actionFor(
        "7",
        { ...NOTHING_SAVED, enabled: false },
        new Set(["everywhere"]),
      ),
    ).toBeNull();
  });

  it("refuses a key another action has, or one kept for moving around", () => {
    expect(refusal("page.timeline", "1", NOTHING_SAVED)).toEqual({
      reason: "taken",
      by: "page.home",
    });
    expect(refusal("page.timeline", "Tab", NOTHING_SAVED)).toEqual({
      reason: "reserved",
    });
    expect(refusal("page.timeline", "`", NOTHING_SAVED)).toBeNull();
  });

  it("never lets two keys the system holds share a key, whatever their pages (0.122.1)", () => {
    expect(
      refusal("performance.record-in-game", "Ctrl+Alt+m", NOTHING_SAVED),
    ).toEqual({ reason: "taken", by: "memory.mark-in-game" });
    expect(
      refusal("performance.record-in-game", "Ctrl+Alt+r", NOTHING_SAVED),
    ).toBeNull();
  });

  it("stores only what differs from the defaults", () => {
    let saved = withKey(NOTHING_SAVED, "page.timeline", "`");
    expect(saved.keys).toEqual({ "page.timeline": "`" });
    expect(actionFor("`", saved, new Set(["everywhere"]))).toBe(
      "page.timeline",
    );
    expect(actionFor("8", saved, new Set(["everywhere"]))).toBeNull();
    saved = withKey(saved, "page.home", null);
    expect(keysNow(saved).get("page.home")).toBeNull();
    saved = withKey(withDefault(saved, "page.timeline"), "page.home", "1");
    expect(saved.keys).toEqual({});
  });

  it("reads a file safely, dropping what it does not know", () => {
    expect(fromFile(null)).toEqual(NOTHING_SAVED);
    expect(
      fromFile({
        format: 1,
        enabled: false,
        keys: { "page.home": "h", "page.gone": "g", "page.atlas": 5 },
      }),
    ).toEqual({
      format: 1,
      enabled: false,
      set: "usual",
      keys: { "page.home": "h" },
    });
  });
});

describe("keys held together and keys that repeat (0.55.0)", () => {
  it("names Shift before a letter, and leaves a symbol Shift made as it is", () => {
    expect(keyOf(press("J", { shiftKey: true }))).toBe("Shift+j");
    expect(keyOf(press("?", { shiftKey: true }))).toBe("?");
    expect(keyOf(press("Enter", { ctrlKey: true }))).toBe("Ctrl+Enter");
    expect(keyWords("Shift+j")).toBe("Shift + J");
  });

  it("lets a key repeat only where its places are never on screen together", () => {
    expect(refusal("picks.next-try", "j", NOTHING_SAVED)).toBeNull();
    expect(refusal("picks.next-try", "z", NOTHING_SAVED)).toEqual({
      reason: "taken",
      by: "media.flick",
    });
    expect(refusal("code.next-file", "1", NOTHING_SAVED)).toEqual({
      reason: "taken",
      by: "page.home",
    });
  });
});

/**
 * The easier set (0.148.0; the owner's choice by card, 6 Dec 2026, "Alt + a near letter"): no F-key, no Ctrl, never two held
 * keys, and Alt only with a key the left hand reaches with the thumb on it. Every usual key that needs more has its replacement.
 */
describe("the easier keys", () => {
  const EASIER: Saved = { ...NOTHING_SAVED, set: "easier" };

  /** Whether a key is hard for the hand the easier set is for: an F-key, Ctrl, two held keys, or Alt with a far key. */
  const hard = (key: string) => {
    const parts = key === "+" ? ["+"] : key.split("+");
    const held = parts.slice(0, -1);
    const last = parts.at(-1)!;
    return (
      /^F\d+$/.test(last) ||
      held.includes("Ctrl") ||
      held.length > 1 ||
      (held.includes("Alt") && !NEAR_KEYS.has(last))
    );
  };

  it("give every usual key that is hard a replacement, and leave the rest as they are", () => {
    for (const a of ACTIONS) {
      if (a.defaultKey && hard(a.defaultKey))
        expect(a.easierKey, `${a.id} (${a.defaultKey})`).toBeDefined();
      else expect(a.easierKey, a.id).toBeUndefined();
    }
  });

  it("are each a single key, or Alt and a key near it on the left", () => {
    for (const a of ACTIONS) {
      if (a.easierKey === undefined) continue;
      expect(hard(a.easierKey), `${a.id}: ${a.easierKey}`).toBe(false);
      const parts = a.easierKey.split("+");
      if (parts.length > 1) {
        expect(parts[0], a.id).toBe("Alt");
        expect(NEAR_KEYS.has(parts[1]), a.id).toBe(true);
      }
    }
  });

  it("need no F-key, no Ctrl and never two held keys, whatever the action", () => {
    for (const [id, key] of keysNow(EASIER))
      if (key) expect(hard(key), `${id}: ${key}`).toBe(false);
  });

  it("never clash: actions that work together, and keys the system holds, each have their own", () => {
    const keys = keysNow(EASIER);
    for (const [id, key] of keys) {
      if (key === null) continue;
      expect(refusal(id, key, EASIER), `${id}: ${key}`).toBeNull();
      // A key the system holds is taken from every program, this window included, so nothing else has it.
      if (action(id)!.system)
        expect(
          [...keys].filter(([, other]) => other === key).map(([o]) => o),
          id,
        ).toEqual([id]);
    }
  });

  it("keep Shift + W for Publish and Shift + E for Open in your editor", () => {
    expect(keysNow(EASIER).get("page.publish")).toBe("Shift+w");
    expect(keysNow(EASIER).get("editor.open")).toBe("Shift+e");
  });

  it("open the Guide with Alt + G instead of F1", () => {
    expect(actionFor("Alt+g", EASIER, new Set(["everywhere"]))).toBe(
      "guide.here",
    );
    expect(actionFor("F1", EASIER, new Set(["everywhere"]))).toBeNull();
    expect(actionFor("F1", NOTHING_SAVED, new Set(["everywhere"]))).toBe(
      "guide.here",
    );
    expect(setKey("guide.here", "easier")).toBe("Alt+g");
    expect(setKey("page.home", "easier")).toBe("1");
  });

  it("let the person's own changes win over either set, turning a key off included", () => {
    const own = withKey(EASIER, "guide.here", "`");
    expect(keysNow(own).get("guide.here")).toBe("`");
    expect(keysNow({ ...own, set: "usual" }).get("guide.here")).toBe("`");
    const off = withKey(EASIER, "filter", null);
    expect(keysNow(off).get("filter")).toBeNull();
    expect(keysNow({ ...off, set: "usual" }).get("filter")).toBeNull();
    // A key equal to the set's own is not stored, so switching sets moves it with the set.
    expect(withKey(EASIER, "guide.here", "Alt+g").keys).toEqual({});
  });

  it("give way to the person's own key when switching sets would give it to two, and say which", () => {
    // Chosen under the usual set, where Alt + G is free; the easier set's Guide key then gives way.
    const own = withKey(NOTHING_SAVED, "page.timeline", "Alt+g");
    expect(refusal("page.timeline", "Alt+g", NOTHING_SAVED)).toBeNull();
    const switched = { ...own, set: "easier" as const };
    expect(keysNow(switched).get("page.timeline")).toBe("Alt+g");
    expect(keysNow(switched).get("guide.here")).toBeNull();
    expect(resolve(switched).gaveWay).toEqual([
      { id: "guide.here", to: "page.timeline" },
    ]);
    expect(actionFor("Alt+g", switched, new Set(["everywhere"]))).toBe(
      "page.timeline",
    );
    expect(resolve(own).gaveWay).toEqual([]);
  });

  it("is read from the file, and the usual set when the file names none or one it does not know", () => {
    expect(
      fromFile({ format: 1, enabled: true, set: "easier", keys: {} }).set,
    ).toBe("easier");
    expect(fromFile({ format: 1, enabled: true, keys: {} }).set).toBe("usual");
    expect(
      fromFile({ format: 1, enabled: true, set: "odd", keys: {} }).set,
    ).toBe("usual");
  });
});
