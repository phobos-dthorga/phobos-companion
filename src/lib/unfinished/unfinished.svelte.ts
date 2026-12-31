import { here, openAt } from "../navigation/navigation.svelte";
import { placeOf, type Place } from "../navigation/place";
import {
  takeWhatWasLeft,
  tellItem,
  tellPlace,
  tellSettled,
} from "./desktopClient";
import { makeTelling } from "./telling";
import type { Choice, Content, Item, Kept, Opened } from "./types";
import { keptAddress } from "./where";

/**
 * What the window knows of the last one (0.248.0; phobos-rimworld's slice sp-s9; the owner's cards of 31 Dec 2026): where it was,
 * whether it ended suddenly, and everything half written, before this window and in it. The host keeps it all on disk
 * (`companion_core::unfinished`); a part of a page keeps what it holds through `keepUnfinished.svelte.ts`.
 */
export const left = $state<{
  choice: Choice;
  /** The page the last window was still opening when it ended. */
  held: Place | null;
  suddenly: boolean;
  unread: number;
  /** The things that were there as the window opened, by key. */
  before: string[];
  /** Said **Got it**. */
  gotIt: boolean;
  /** Why what is typed is not being kept, by what it is about; empty when all is well. */
  problems: Record<string, string>;
}>({
  choice: { place: true, words: true },
  held: null,
  suddenly: false,
  unread: 0,
  before: [],
  gotIt: false,
  problems: {},
});

let items = $state.raw<ReadonlyMap<string, Kept>>(new Map());

/** Everything half written that is kept, the newest first. */
export function unfinishedItems(): Kept[] {
  return [...items.values()].sort((a, b) => b.at - a.at);
}

/** What is kept under a key, or under any that begins with it and a slash. */
export function keptUnder(scope: string): Kept[] {
  return [...items.values()].filter(
    ({ key }) => key === scope || key.startsWith(`${scope}/`),
  );
}

function put(key: string, item: Kept | null) {
  const next = new Map(items);
  if (item) next.set(key, item);
  else next.delete(key);
  items = next;
}

/** The host says why its last writing failed, or null: about everything. A refusal of one thing is that thing's alone. */
function said(key: string, problem: string | null) {
  const { [key]: _, ...rest } = left.problems;
  void _;
  left.problems = problem === null ? rest : { ...rest, [key]: problem };
}

const tellHost = makeTelling<Item | null>(async (key, item) =>
  said(key, (await tellItem(key, item)).problem),
);
const tellWhere = makeTelling<string>(async (key, address) =>
  said(key, (await tellPlace(address)).problem),
);

/** The key the place goes by among the problems: nothing half written has it. */
const PLACE = "place";
let lastPlace: string | null = null;

/** The person is here now. */
export function placeIs(where: Place) {
  if (!left.choice.place) return;
  const address = keptAddress(where);
  if (address === lastPlace) return;
  lastPlace = address;
  tellWhere(PLACE, address);
}

/** The page is on screen and the window answers. */
export const settled = tellSettled;

const same = (a: Content, b: Content) =>
  a.words === b.words && JSON.stringify(a.part) === JSON.stringify(b.part);

/** Keeps one thing as it stands now, or lets it go with null: finished, sent, or emptied. */
export function tellUnfinished(
  key: string,
  item: Omit<Item, "begins"> | null,
  now = Date.now(),
) {
  const known = items.get(key);
  if (!item) {
    if (!known && !(key in left.problems)) return;
    put(key, null);
    said(key, null);
    tellHost(key, null);
    return;
  }
  if (!left.choice.words || (known && same(known.content, item.content)))
    return;
  const whole: Item = {
    ...item,
    about: beginningOf(item.about),
    begins: beginningOf(item.content.words),
  };
  put(key, { ...whole, key, at: Math.floor(now / 1000) });
  tellHost(key, whole);
}

const BEGINS = 120;

export function beginningOf(words: string): string {
  const line = words.replace(/[\s\p{Cc}]+/gu, " ").trim();
  const letters = [...line];
  return letters.length <= BEGINS
    ? line
    : `${letters.slice(0, BEGINS - 1).join("")}…`;
}

/** The parts on screen or in memory that hold something, by scope: told when what they hold is let go from elsewhere. */
type Live = { letGo: (key: string) => void; late: (kept: Kept) => void };
const live = new Map<string, Live>();

export function standsFor(scope: string, part: Live): () => void {
  live.set(scope, part);
  return () => {
    if (live.get(scope) === part) live.delete(scope);
  };
}

function partFor(key: string): Live | null {
  for (const [scope, part] of live)
    if (key === scope || key.startsWith(`${scope}/`)) return part;
  return null;
}

/** **Let go** in Settings: gone from the disk, and from the box it stands in. */
export function letGo(key: string) {
  partFor(key)?.letGo(key);
  tellUnfinished(key, null);
}

/** Settings changed what is kept: from now on. */
export function choiceIs(choice: Choice) {
  left.choice = choice;
  lastPlace = null;
  placeIs(here());
}

/** How long the window waits for what the last one left before it opens on Home. */
const PATIENCE_MS = 3000;

function takeIn(opened: Opened, late: boolean) {
  left.choice = opened.choice;
  left.suddenly = opened.suddenly;
  left.unread = opened.unread;
  left.held = opened.held === null ? null : placeOf(opened.held);
  // What was typed meanwhile, in a window that opened without waiting any longer, is newer.
  const fresh = opened.items.filter(({ key }) => !items.has(key));
  items = new Map([...fresh.map((one) => [one.key, one] as const), ...items]);
  left.before = fresh.map(({ key }) => key);
  if (late) {
    for (const one of fresh) partFor(one.key)?.late(one);
    return;
  }
  const place = opened.place === null ? null : placeOf(opened.place);
  if (place) openAt(place);
}

/**
 * Takes what the last window left, before anything is drawn: the first page is then the one that was left, and its boxes are filled as
 * they are drawn. Whatever goes wrong, the window opens.
 */
export async function takeUp(patienceMs = PATIENCE_MS): Promise<void> {
  let late = false;
  const taken = takeWhatWasLeft().then((answer) => {
    if (!answer) return;
    if ("state" in answer) said(PLACE, answer.failure.detail);
    else takeIn(answer, late);
  });
  await Promise.race([
    taken.catch(() => {}),
    new Promise<void>((done) =>
      setTimeout(() => {
        late = true;
        done();
      }, patienceMs),
    ),
  ]);
}
