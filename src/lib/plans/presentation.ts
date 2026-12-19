import type { PlansCounts, PlansData } from "./types";

/** The figures the report gave, or none when it gave none: an older kit, or a report that was refused. */
export function counts(data: PlansData | null | undefined): PlansCounts | null {
  const found = data?.counts;
  if (!found) return null;
  const whole = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0
      ? Math.floor(value)
      : 0;
  return {
    plans: whole(found.plans),
    afoot: whole(found.afoot),
    struck: whole(found.struck),
    ended: whole(found.ended),
    facts: whole(found.facts),
    looks: whole(found.looks),
  };
}

/** Whether the save holds nothing for the page to show: no plan and no fact. */
export function empty(found: PlansCounts | null): boolean {
  return found !== null && found.plans === 0 && found.facts === 0;
}
