/** The kit's works report's figures (phobos-modkit 1.347.0, `docs/works.md`): what is built in stages in the save, and refits due. */
export type WorksCounts = {
  underWay: number;
  finished: number;
  refitsDue: number;
  looks: number;
};

/** What the page reads from the report's data; the report itself is drawn as the kit wrote it. */
export type WorksData = {
  counts?: WorksCounts;
  snapshot?: { wear?: unknown[] };
};
