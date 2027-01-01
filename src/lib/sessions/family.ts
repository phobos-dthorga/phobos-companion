import type { Doing } from "./types";

/** Which session came from which, as the kit's `sessions family` gives it (0.251.0; kit 1.392.0; `docs/what-next.md`, CC81 to CC83). */
export interface Leaf {
  id: string;
  name: string | null;
  doing: Doing;
  runs: boolean;
  began: string | null;
  last: string | null;
  /** The session it came from, where that one is on the same branch. */
  parent: string | null;
  /** That one's name, where it was for another design. */
  across: string | null;
  folder: string | null;
}

export interface Branch {
  project: string | null;
  title: string | null;
  /** How many of its sessions run now. */
  runs: number;
  last: string | null;
  leaves: Leaf[];
}

export interface Family {
  days: number;
  branches: Branch[];
  /** How many began by themselves, and nothing came from them. */
  alone: number;
}

export const DAYS = [1, 7, 30] as const;
export type Days = (typeof DAYS)[number];

export interface Stem {
  leaf: Leaf;
  children: Stem[];
}

/** A branch's leaves as they hang from each other. One whose parent is not there hangs from the branch itself, so none is ever lost. */
export function stemsOf(leaves: readonly Leaf[]): Stem[] {
  const stems = new Map(
    leaves.map((leaf) => [leaf.id, { leaf, children: [] as Stem[] }]),
  );
  const first: Stem[] = [];
  for (const stem of stems.values()) {
    const parent = stem.leaf.parent ? stems.get(stem.leaf.parent) : undefined;
    (parent && parent !== stem ? parent.children : first).push(stem);
  }
  return first;
}

/** How many of them came from another session. */
export const cameFrom = (family: Family): number =>
  family.branches.reduce(
    (sum, branch) =>
      sum +
      branch.leaves.filter((leaf) => leaf.parent !== null || leaf.across)
        .length,
    0,
  );
