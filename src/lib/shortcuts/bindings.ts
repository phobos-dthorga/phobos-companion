import { ACTIONS, action, together, type KeySet } from "./actions";
import { RESERVED } from "./keys";

/** What the owner saved: only what differs from the set's keys, which set is in use, and whether shortcuts are on at all. */
export type Saved = {
  format: 1;
  enabled: boolean;
  /** The set of keys in use (0.148.0): the usual one unless the person chose the easier one in Settings. */
  set: KeySet;
  /** An action's key, or null when the owner turned it off. Actions not named keep their set's key. */
  keys: Record<string, string | null>;
};

export const NOTHING_SAVED: Saved = {
  format: 1,
  enabled: true,
  set: "usual",
  keys: {},
};

/** An action's key in a set, before the person's own changes: the easier key where the set gives one, else the usual key. */
export function setKey(id: string, set: KeySet): string | null {
  const found = action(id);
  if (!found) return null;
  return set === "easier" && found.easierKey !== undefined
    ? found.easierKey
    : found.defaultKey;
}

/**
 * Whether two actions may never share a key: their scopes work at the same moment (0.55.0), or one is a key the system holds
 * (0.122.1, widened in 0.148.0). The system takes such a key from every program while it is held, the Companion's own window
 * included, so it shares a key with nothing.
 */
function apart(id: string, other: string): boolean {
  const a = action(id);
  const b = action(other);
  if (!a || !b) return false;
  return together(a.scope, b.scope) || Boolean(a.system || b.system);
}

/**
 * Every action's key now, and the set's keys that gave way. The person's own change always wins (0.148.0): when switching sets
 * gives an action the very key the person chose for another that works beside it, the set's key gives way and that action has none
 * until the person gives it one.
 */
export function resolve(saved: Saved): {
  keys: Map<string, string | null>;
  gaveWay: { id: string; to: string }[];
} {
  const own = Object.entries(saved.keys);
  const gaveWay: { id: string; to: string }[] = [];
  const keys = new Map(
    ACTIONS.map((a) => {
      if (a.id in saved.keys) return [a.id, saved.keys[a.id]];
      const key = setKey(a.id, saved.set);
      const to = own.find(
        ([other, bound]) => key && bound === key && apart(a.id, other),
      );
      if (to) {
        gaveWay.push({ id: a.id, to: to[0] });
        return [a.id, null];
      }
      return [a.id, key];
    }),
  );
  return { keys, gaveWay };
}

/** Every action's key now: its set's key, unless the owner changed it. */
export function keysNow(saved: Saved): Map<string, string | null> {
  return resolve(saved).keys;
}

/** The action a key does in the scopes that are working; none when shortcuts are off or the key does nothing there. */
export function actionFor(
  key: string,
  saved: Saved,
  scopes: Set<string>,
): string | null {
  if (!saved.enabled) return null;
  for (const [id, bound] of keysNow(saved)) {
    if (bound === key && scopes.has(action(id)!.scope)) return id;
  }
  return null;
}

/**
 * Why a key cannot be given to an action, or null when it can. A key is checked against every action whose scope can work at the
 * same moment as this one's (0.55.0: a key may repeat in places never on screen together); a page's actions and the connections
 * view's work at the same time, so they never share one.
 */
export function refusal(
  id: string,
  key: string,
  saved: Saved,
): { reason: "reserved" } | { reason: "taken"; by: string } | null {
  if (RESERVED.has(key)) return { reason: "reserved" };
  if (!action(id)) return null;
  for (const [other, bound] of keysNow(saved)) {
    if (other === id || bound !== key) continue;
    if (apart(id, other)) return { reason: "taken", by: other };
  }
  return null;
}

/** The saved set with one action's key changed; a key equal to its set's key is not stored. */
export function withKey(saved: Saved, id: string, key: string | null): Saved {
  const keys = { ...saved.keys };
  if (key === setKey(id, saved.set)) delete keys[id];
  else keys[id] = key;
  return { ...saved, keys };
}

/** The saved set with one action back to its set's key. */
export function withDefault(saved: Saved, id: string): Saved {
  const keys = { ...saved.keys };
  delete keys[id];
  return { ...saved, keys };
}

/** Whatever came back from the file, made safe to use: an unknown action is dropped, a malformed file is no change. */
export function fromFile(value: unknown): Saved {
  if (!value || typeof value !== "object") return NOTHING_SAVED;
  const raw = value as Partial<Saved>;
  const keys: Record<string, string | null> = {};
  for (const [id, key] of Object.entries(raw.keys ?? {})) {
    if (action(id) && (key === null || typeof key === "string")) keys[id] = key;
  }
  return {
    format: 1,
    enabled: raw.enabled !== false,
    set: raw.set === "easier" ? "easier" : "usual",
    keys,
  };
}
