import type { About, Carried } from "./types";

/**
 * Where the running program stands against its repository (0.25.0): a newer version is there to install, the repository has
 * changes not yet in a version, or the two are the same.
 */
export type Standing =
  | { kind: "newer"; version: string; installer: string | null }
  | { kind: "changes"; commits: number }
  | { kind: "current" }
  | { kind: "unknown" };

export function standing(about: About): Standing {
  if (about.newer.length > 0)
    return {
      kind: "newer",
      version: about.repository_version ?? about.newer[0].version,
      installer: about.installer,
    };
  if (about.commits_since === null) return { kind: "unknown" };
  if (about.commits_since > 0)
    return { kind: "changes", commits: about.commits_since };
  return { kind: "current" };
}

/** The entry on the owner's list that holds the program's own repository, for a link to its changelog. */
export function listedWith(
  games: { id: string; repositories?: string[] }[],
  repository: string,
): string | null {
  return games.find((g) => g.repositories?.includes(repository))?.id ?? null;
}

export type CarriedPart = {
  name: string;
  /** Each with its place in the whole list, which is how its texts are asked for. */
  rows: { at: number; one: Carried }[];
};

/** What is carried, by the part of the program that carries it, in the file's order; only names holding `wanted`. */
export function carriedParts(
  components: Carried[],
  wanted: string,
): CarriedPart[] {
  const word = wanted.trim().toLowerCase();
  const parts = new Map<string, CarriedPart>();
  components.forEach((one, at) => {
    if (word && !`${one.name} ${one.licence}`.toLowerCase().includes(word))
      return;
    const part = parts.get(one.part) ?? { name: one.part, rows: [] };
    part.rows.push({ at, one });
    parts.set(one.part, part);
  });
  return [...parts.values()];
}
