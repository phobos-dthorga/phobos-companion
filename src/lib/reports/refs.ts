import { place, type Place } from "../navigation/place";
import type { Ref } from "./types";

/**
 * Where what a report's row or finding is about opens (0.118.0; phobos-modkit 1.152.0's refs; `docs/performance.md`, X1 to X8):
 * a mod in the Mod list's editor, or one of ours at its changelog (0.119.0, X3), a method on the Code map (another author's code,
 * read or decompiled), a type in the Explorer, a recording on the Performance page, a day on the Timeline, and a log message on
 * the Logs page (0.119.0, B8). Null where the Companion has nowhere for it yet: a thread, or another author's mod whose package ID
 * the recording did not keep. `ours` says whether a mod's name is one of ours.
 */
export function refPlace(
  ref: Ref,
  game: string,
  repository: string | null,
  ours: (name: string) => boolean = () => false,
): Place | null {
  switch (ref.kind) {
    case "mod":
      if (repository && ours(ref.id))
        return place("changes", game, { repository, product: ref.id });
      return ref.package
        ? place("modlist", game, { view: "edit", mod: ref.package })
        : null;
    case "signature":
      return /^[0-9a-f]{8}$/.test(ref.id)
        ? place("logs", game, { signature: ref.id })
        : null;
    case "method":
      return repository
        ? place("codemap", game, { repository, their: ref.id })
        : null;
    case "type":
      return place("explorer", game, { view: "kind", kind: ref.id });
    case "recording":
      return place("performance", game, { recording: ref.id });
    case "day":
      return /^\d{4}-\d{2}-\d{2}$/.test(ref.id)
        ? place("timeline", game, { day: ref.id })
        : null;
    default:
      return null;
  }
}

/** The message key saying where a ref opens, for a link's accessible name. */
export function refWords(ref: Ref, ours = false): string {
  switch (ref.kind) {
    case "mod":
      return ours ? "ref-open-our-mod" : "ref-open-mod";
    case "signature":
      return "ref-open-signature";
    case "method":
      return "ref-open-method";
    case "type":
      return "ref-open-type";
    case "recording":
      return "ref-open-recording";
    case "day":
      return "ref-open-day";
    default:
      return "ref-open";
  }
}

/**
 * The message key saying where a link goes, from where it opens (0.155.0): on the Performance page a method opens Callers and a
 * thread its flame graph; elsewhere, as refWords says.
 */
export function refLinkWords(ref: Ref, where: Place): string {
  if (where.page === "performance") {
    if (ref.kind === "method") return "ref-open-callers";
    if (ref.kind === "thread") return "ref-open-thread-flame";
  }
  return refWords(ref, where.page === "changes");
}

/** A short name for a chip: a mod's name whole; a method or a type by its last two parts. */
export function refName(ref: Ref): string {
  if (ref.kind !== "method" && ref.kind !== "type") return ref.id;
  const plain = ref.id.replace(/`\d+|\[[^\]]*\]/g, "");
  const parts = plain.split(".").filter(Boolean);
  return parts.length > 2 ? parts.slice(-2).join(".") : plain;
}

/** A table row's ref for one column, if it has one. */
export function refAt(
  refs: Ref[][] | undefined,
  row: number,
  column: number,
): Ref | null {
  return refs?.[row]?.find((r) => r.column === column) ?? null;
}
