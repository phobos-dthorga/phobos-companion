import { againIn } from "./presentation";
import type { TextsData } from "./types";

/** One repository's texts that want another look: those somebody doubted, and those changed since they were answered. */
export type Again = { repository: string; doubted: number; changed: number };

/**
 * The texts that want another look, by game (0.253.0; docs/texts.md, slice 2), for Home's note and the number beside the page. The page
 * list's scan puts them here, and the Texts page as it reads. **Texts nobody answered yet are never counted**: there are thousands, and
 * the page is never for reaching the end.
 */
export const again = $state<{ found: Record<string, Again[]> }>({ found: {} });

/** Keeps what one reading said of a repository, and gives how many of its texts want another look. */
export function hearAgain(
  game: string,
  repository: string,
  data: TextsData,
): number {
  const { doubted, changed } = againIn(data);
  const others = (again.found[game] ?? []).filter(
    (one) => one.repository !== repository,
  );
  again.found[game] = [...others, { repository, doubted, changed }];
  return doubted + changed;
}
