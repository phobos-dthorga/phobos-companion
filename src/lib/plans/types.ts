/** The kit's plans report's figures (phobos-modkit 1.290.0, `docs/plans.md`): how many plans and facts the save holds. */
export type PlansCounts = {
  plans: number;
  afoot: number;
  struck: number;
  ended: number;
  facts: number;
  looks: number;
};

/** What the page reads from the report's data; the report itself is drawn as the kit wrote it. */
export type PlansData = {
  counts?: PlansCounts;
};
