import type { ChangeModel } from "../change";

/** What every picture of a change is given (0.239.0): the same facts and the same asks, so one can stand in for another. */
export type PictureProps = {
  model: ChangeModel;
  /** A name for each of the model's groups of files, in the same order. */
  groupNames: string[];
  /** How many files each group holds and its lines added and removed, in words. */
  groupFacts: string[];
  /** The room there is, in CSS pixels. */
  width: number;
  height: number;
  /** A slim strip over the code, with the file shown lit, instead of the whole picture. */
  folded: boolean;
  /** The path of the file whose code is shown; null while the whole picture is open. */
  chosen: string | null;
  /** The path of the file pointed at, here or in the list. */
  over: string | null;
  /** Opens a file, by its place in the commit's own list. */
  onopen: (index: number) => void;
  onover: (path: string | null) => void;
};
