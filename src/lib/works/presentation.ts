import type { WorksCounts, WorksData } from "./types";

/** The figures the report gave, or none when it gave none: an older kit, or a report that was refused. */
export function counts(data: WorksData | null | undefined): WorksCounts | null {
  const found = data?.counts;
  if (!found) return null;
  const whole = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0
      ? Math.floor(value)
      : 0;
  return {
    underWay: whole(found.underWay),
    finished: whole(found.finished),
    refitsDue: whole(found.refitsDue),
    looks: whole(found.looks),
  };
}

/** Whether the save holds nothing for the page to show: nothing built in stages, and nothing that wears. */
export function empty(data: WorksData | null | undefined): boolean {
  const found = counts(data);
  return (
    found !== null &&
    found.underWay === 0 &&
    found.finished === 0 &&
    found.looks === 0 &&
    (data?.snapshot?.wear?.length ?? 0) === 0
  );
}
