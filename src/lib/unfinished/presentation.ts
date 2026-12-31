import { placeOf, type Place } from "../navigation/place";
import { keyOf } from "../shell/keep";
import type { Kept } from "./types";

/** Each page with something half written: the newest thing's place, and how many there are. The newest page first. */
export function byPage(
  items: readonly Kept[],
): { where: Place; count: number }[] {
  const pages = new Map<string, { where: Place; count: number }>();
  for (const item of items) {
    const where = placeOf(item.address);
    if (!where) continue;
    const key = keyOf(where.page, where.game);
    const known = pages.get(key);
    if (known) known.count += 1;
    else pages.set(key, { where, count: 1 });
  }
  return [...pages.values()];
}
