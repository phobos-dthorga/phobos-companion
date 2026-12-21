/**
 * An item moved from one place in a list to another (0.203.0: one copy, for the Publish page's gallery and cards and the Picks page's
 * ranked choices, which each kept their own); the same list when either end is outside it.
 */
export function moved<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || from >= items.length || to >= items.length)
    return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
