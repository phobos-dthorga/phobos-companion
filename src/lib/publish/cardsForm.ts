/**
 * The Pictures tab's card form (0.178.0; the owner's word of 14 Dec 2026, "the tile editing form"): a mod's card list as the kit's
 * `workshop-cards` reads it, edited as data. Each change makes a new list and leaves the one it came from as it was, so Undo
 * changes is the list as read. The kit checks the whole list when it is saved; nothing here writes.
 */

/** A grid tile: its words, and one picture or a painted one (painted tiles are edited in the file, not here). */
export type Tile = {
  label: string;
  line?: string;
  icon?: string;
  paint?: unknown;
  [other: string]: unknown;
};

/** A facts card's figure: typed, counted from the repository, or both. */
export type Fact = {
  label: string;
  figure?: string;
  count?: unknown;
  [other: string]: unknown;
};

export type Card = {
  name: string;
  layout: string;
  title?: string;
  headline?: string;
  line?: string;
  tiles?: Tile[];
  facts?: Fact[];
  [other: string]: unknown;
};

export type CardList = { cards: Card[]; [other: string]: unknown };

/** A picture a tile may take, as the host named it: its path in the repository and its whole path, for a thumbnail. */
export type Offered = { path: string; bytes: number; whole: string | null };

/** The words a card's heading field holds: a header's title, every other layout's headline. */
export function headingField(card: Card): "title" | "headline" {
  return card.layout === "header" ? "title" : "headline";
}

/** The list with one card changed by `change`, the rest as they were. */
export function withCard(
  list: CardList,
  index: number,
  change: (card: Card) => Card,
): CardList {
  return {
    ...list,
    cards: list.cards.map((card, i) => (i === index ? change(card) : card)),
  };
}

/** A field set, or taken away when it is left empty, so a saved list never holds an empty line. */
export function withField<T extends Record<string, unknown>>(
  item: T,
  field: string,
  value: string,
): T {
  const next: Record<string, unknown> = { ...item };
  if (value.trim() === "" && field !== "label") delete next[field];
  else next[field] = value;
  return next as T;
}

/** An item moved from one place to another; the same list when either end is outside it. */
export function moved<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length)
    return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** A tile with this picture, or with none: a painted tile is left as it is. */
export function withPicture(tile: Tile, path: string | null): Tile {
  if (tile.paint) return tile;
  const next: Tile = { ...tile };
  if (path) next.icon = path;
  else delete next.icon;
  return next;
}

/** Whether a list differs from the one read: the form's Save waits for a change. */
export function changed(list: CardList, read: CardList): boolean {
  return JSON.stringify(list) !== JSON.stringify(read);
}

/** What stops the list being saved, by card, before the kit is asked: a label or a heading left empty. */
export function gaps(list: CardList): { card: number; field: string }[] {
  const found: { card: number; field: string }[] = [];
  list.cards.forEach((card, i) => {
    const heading = headingField(card);
    if (
      ["header", "section", "grid", "facts"].includes(card.layout) &&
      !String(card[heading] ?? "").trim()
    )
      found.push({ card: i, field: heading });
    for (const tile of card.tiles ?? [])
      if (!tile.label.trim()) found.push({ card: i, field: "label" });
    for (const fact of card.facts ?? []) {
      if (!fact.label.trim()) found.push({ card: i, field: "label" });
      if (!fact.count && !String(fact.figure ?? "").trim())
        found.push({ card: i, field: "figure" });
    }
  });
  return found;
}

/** Pictures whose path holds every word of the filter, in any order and case; all of them with no filter. */
export function filtered(pictures: Offered[], filter: string): Offered[] {
  const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return pictures;
  return pictures.filter((picture) => {
    const path = picture.path.toLowerCase();
    return words.every((word) => path.includes(word));
  });
}

/** A picture's file name, for a label. */
export function fileName(path: string): string {
  return path.split("/").pop() ?? path;
}
