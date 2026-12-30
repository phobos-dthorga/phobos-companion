import { COMMIT_ONLY_CHANGELOG } from "../code/presentation";
import { openDialog } from "../navigation/navigation.svelte";
import { laneOf } from "./presentation";
import type { Fact } from "./types";

/** Opens the changelog a fact names, as it stood then. */
export function readStood(fact: Fact): void {
  openDialog({
    kind: "stood",
    request: {
      repository: fact.repository ?? "",
      changelog: fact.changelog ?? "",
      product: laneOf(fact) ?? "",
      commit: fact.source === "git" ? (fact.commit ?? null) : null,
      when: fact.time,
    },
  });
}

/** Opens the code of the commit a fact came from. */
export function showCode(fact: Fact): void {
  const first = fact.entries?.[0];
  const lead = first?.lead ?? fact.subject ?? "";
  openDialog({
    kind: "code",
    request: {
      repository: fact.repository ?? "",
      changelog: fact.changelog || COMMIT_ONLY_CHANGELOG,
      product: laneOf(fact) ?? "",
      entry: {
        version: fact.version ?? "",
        section: first?.section ?? "",
        text: lead,
        lead,
      },
      commit: fact.commit ?? null,
    },
  });
}
