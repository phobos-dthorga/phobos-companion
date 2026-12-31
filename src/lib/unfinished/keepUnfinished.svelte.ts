import { untrack } from "svelte";
import { t } from "../i18n/runtime";
import { thisPage } from "../shell/thisPage.svelte";
import type { Kept } from "./types";
import { keptUnder, standsFor, tellUnfinished } from "./unfinished.svelte";
import { keptAddress } from "./where";

/**
 * Keeps what a part of a page holds half written, so a close, a crash or a power cut loses none of it (0.248.0; phobos-rimworld's
 * slice sp-s9). **Every part that takes typed words uses it, or is listed with its reason in `neverKept.test.ts`**, which holds that. A box
 * for a secret never does.
 *
 * - `scope` names the part and what it is about ("chat/rimworld"): null until the part is ready for its words, and again while it
 *   changes to another thing. Under a scope each thing has an id.
 * - `read` gives what is half written now. A thing left out is finished: it is let go.
 * - `bring` puts one back, before the part is first drawn; with null it empties it, on **Let go** in Settings.
 * - `whole` says whether what was kept, perhaps by an older version, is something `bring` can take.
 *
 * A part that goes away lets nothing go: what it held waits for its return. One that closes because its work is done calls the
 * function this returns, with the id.
 */
export function keepEach<T>(of: Of<T>): (id: string) => void {
  return keeps(of, false);
}

type Of<T> = {
  scope: () => string | null;
  read: () => Record<string, T>;
  about: (id: string, held: T) => string;
  words: (held: T) => string;
  bring: (id: string, held: T | null) => void;
  whole: (held: unknown) => held is T;
  /** The focus that leads to one thing on its page, beside where the page is now. */
  focus?: (id: string) => Record<string, string>;
};

/** `alone`: the scope is one thing's own key, and what is kept under a longer one is another part's. */
function keeps<T>(of: Of<T>, alone: boolean): (id: string) => void {
  const { here } = thisPage();
  let at: string | null = null;
  let told = new Set<string>();
  const keyOf = (scope: string, id: string) =>
    id === "" ? scope : `${scope}/${id}`;
  const idOf = (scope: string, key: string) => key.slice(scope.length + 1);

  function take(scope: string, kept: Kept) {
    if (alone && kept.key !== scope) return;
    if (!of.whole(kept.content.part)) return;
    told.add(kept.key);
    of.bring(idOf(scope, kept.key), kept.content.part);
  }

  $effect.pre(() => {
    const scope = of.scope();
    if (scope !== at) {
      at = scope;
      told = new Set();
      if (scope !== null)
        untrack(() => {
          for (const kept of keptUnder(scope)) take(scope, kept);
        });
    }
    if (scope === null) return;
    // Read as text, so every part of what is held is watched, and what is kept is a copy.
    const now = Object.entries(of.read()).map(
      ([id, held]) => [id, JSON.stringify(held)] as const,
    );
    untrack(() => {
      const holds = new Set<string>();
      for (const [id, text] of now) {
        const held = JSON.parse(text) as T;
        const key = keyOf(scope, id);
        holds.add(key);
        const where = here();
        tellUnfinished(key, {
          address: keptAddress({
            ...where,
            focus: { ...where.focus, ...of.focus?.(id) },
          }),
          about: of.about(id, held),
          content: { words: of.words(held), part: held },
        });
      }
      for (const key of told) if (!holds.has(key)) tellUnfinished(key, null);
      told = holds;
    });
  });

  $effect.pre(() => {
    const scope = of.scope();
    if (scope === null) return;
    return standsFor(scope, {
      letGo: (key) => of.bring(idOf(scope, key), null),
      late: (kept) => take(scope, kept),
    });
  });

  return (id) => {
    if (at !== null) tellUnfinished(keyOf(at, id), null);
  };
}

/** One thing alone: `read` gives null while nothing is half written. */
export function keepUnfinished<T>(of: {
  key: () => string | null;
  read: () => T | null;
  about: (held: T) => string;
  words: (held: T) => string;
  bring: (held: T | null) => void;
  whole: (held: unknown) => held is T;
  focus?: () => Record<string, string>;
}): () => void {
  const done = keeps<T>(
    {
      scope: of.key,
      read: () => {
        const held = of.read();
        const all: Record<string, T> = {};
        if (held !== null) all[""] = held;
        return all;
      },
      about: (_, held) => of.about(held),
      words: of.words,
      bring: (_, held) => of.bring(held),
      whole: of.whole,
      focus: of.focus,
    },
    true,
  );
  return () => done("");
}

const isObject = (held: unknown): held is Record<string, unknown> =>
  typeof held === "object" && held !== null && !Array.isArray(held);

/** What most parts hold: a few named texts. */
export function texts<K extends string>(...names: K[]) {
  return (held: unknown): held is Record<K, string> =>
    isObject(held) && names.every((name) => typeof held[name] === "string");
}

export const isText = (held: unknown): held is string =>
  typeof held === "string";

export { isObject };

/** Work set aside because what it changes was itself changed since. */
export type Earlier<T> = { id: string; held: T };

/**
 * Keeps the unsaved changes to a thing that is stored somewhere: a page's file, a list. `base` says what they began from. When that has
 * changed since, they are never put in by themselves, and never written over what is there now: they wait in `earlier`, for the
 * person to put in or let go (`ChangedSince.svelte`), and stay on disk until then.
 */
export function keepEdit<T>(of: {
  key: () => string | null;
  base: () => string;
  /** The changes as they stand; null while there are none. */
  read: () => T | null;
  about: () => string;
  words: (held: T) => string;
  /** Puts the changes in the editor; with null, back to what is stored. */
  put: (held: T | null) => void;
  whole: (held: unknown) => held is T;
  /** Whether what is stored now is just this: then there is nothing left to do. */
  stored: (held: T) => boolean;
  focus?: () => Record<string, string>;
}) {
  type Edit = { from: string; held: T };
  const NOW = "now";
  let earlier = $state.raw<Earlier<T>[]>([]);
  let atKey: string | null = null;

  function setAside(held: T) {
    let number = 1;
    while (earlier.some(({ id }) => id === `before-${number}`)) number += 1;
    earlier = [...earlier, { id: `before-${number}`, held }];
  }
  const without = (id: string) => earlier.filter((one) => one.id !== id);

  const done = keepEach<Edit>({
    scope: () => {
      const key = of.key();
      if (key !== atKey) {
        atKey = key;
        untrack(() => {
          if (earlier.length > 0) earlier = [];
        });
      }
      return key;
    },
    read: () => {
      const held = of.read();
      const from = of.base();
      const all: Record<string, Edit> = Object.fromEntries(
        earlier.map((one) => [one.id, { from: "", held: one.held }]),
      );
      if (held !== null) all[NOW] = { from, held };
      return all;
    },
    about: (id) =>
      id === NOW ? of.about() : t("unfinished-before", { about: of.about() }),
    words: ({ held }) => of.words(held),
    bring: (id, edit) => {
      if (id !== NOW) {
        earlier = edit
          ? [...without(id), { id, held: edit.held }]
          : without(id);
      } else if (!edit) of.put(null);
      else if (of.stored(edit.held)) return;
      else if (edit.from === of.base()) of.put(edit.held);
      else setAside(edit.held);
    },
    whole: (kept): kept is Edit =>
      isObject(kept) && typeof kept.from === "string" && of.whole(kept.held),
    focus: of.focus,
  });

  return {
    /** What was set aside, the first to decide on. */
    get earlier(): Earlier<T> | null {
      return earlier[0] ?? null;
    },
    setAside,
    /** Puts what was set aside in the editor. What stood there unsaved is set aside in its turn, so neither is lost. */
    use() {
      const [first] = earlier;
      if (!first) return;
      const standing = of.read();
      earlier = without(first.id);
      if (standing !== null)
        setAside(JSON.parse(JSON.stringify(standing)) as T);
      of.put(first.held);
    },
    leave() {
      const [first] = earlier;
      if (first) earlier = without(first.id);
    },
    /** The changes were saved, or let go. */
    done: () => done(NOW),
  };
}
