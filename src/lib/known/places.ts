import { t } from "../i18n/runtime";
import { place, samePlace, type Place } from "../navigation/place";
import type { Kind, Lead, Statement, Thing } from "./types";

/** The pages whose address can name a thing something is known about, and the kind of thing each names. */
const PAGES: Partial<Record<Place["page"], Kind>> = {
  tests: "rows",
  changes: "versions",
  mods: "versions",
  logs: "faults",
  modlist: "mods",
};

export const kindOn = (page: Place["page"]): Kind | null => PAGES[page] ?? null;

/** A mod's key in the list as its package ID: a second copy's `_steam` ending is the list's own. */
export const packageOf = (key: string) =>
  key.toLowerCase().replace(/_steam$/, "");

/** The one thing a place names, or null. Never what the keyboard only passes over: that is not in the address. */
export function thingAt(where: Place): Thing | null {
  const { repository, changelog, version, row, signature, mod, tab } =
    where.focus;
  switch (where.page) {
    case "tests":
      return repository && row ? { kind: "rows", repository, id: row } : null;
    case "changes":
    case "mods":
      return repository && changelog && version
        ? { kind: "versions", repository, changelog, version }
        : null;
    case "logs":
      return signature ? { kind: "faults", id: signature } : null;
    case "modlist":
      return mod && tab !== "settings"
        ? { kind: "mods", id: packageOf(mod) }
        : null;
    default:
      return null;
  }
}

/** What a thing's account is kept by. */
export const nameOf = (game: string, thing: Thing) =>
  [
    game,
    thing.kind,
    thing.repository,
    thing.id,
    thing.changelog,
    thing.version,
  ].join("|");

/** A thing in a few words, before its own title is read. */
export function thingWords(thing: Thing): string {
  switch (thing.kind) {
    case "rows":
      return t("about-thing-row", { id: thing.id ?? "" });
    case "versions":
      return t("about-thing-version", { version: thing.version ?? "" });
    case "faults":
      return t("about-thing-fault");
    case "mods":
      return t("about-thing-mod", { id: thing.id ?? "" });
  }
}

const SIGNATURE = /^[0-9a-f]{8}$/;

/** Where one of a statement's leads opens, or null where the window has nowhere for it. `own` is the thing's own repository. */
export function leadPlace(
  lead: Lead,
  where: Place,
  own: string | null,
  statement: Pick<Statement, "values">,
): Place | null {
  const { game } = where;
  const repository = lead.repository ?? own;
  const id = lead.id ?? "";
  switch (lead.kind) {
    case "version":
      if (!repository || !lead.version) return null;
      return place("changes", game, {
        repository,
        ...(lead.changelog
          ? { changelog: lead.changelog }
          : { product: lead.product ?? "" }),
        version: lead.version,
      });
    case "row":
      return repository ? place("tests", game, { repository, row: id }) : null;
    case "code":
      return repository
        ? place("codemap", game, { repository, node: id })
        : null;
    case "commit":
      return repository
        ? {
            ...where,
            dialog: {
              kind: "code",
              request: commitRequest(repository, id, statement),
            },
          }
        : null;
    case "signature":
      return SIGNATURE.test(id) ? place("logs", game, { signature: id }) : null;
    case "mod":
      if (repository && lead.folder)
        return place("mods", game, {
          tab: "installed",
          repository,
          mod: lead.folder,
        });
      return lead.package
        ? place("modlist", game, { tab: "edit", mod: lead.package })
        : null;
    case "recording":
      return place("performance", game, { recording: id });
    case "design":
      return repository
        ? place("designs", game, { slice: `${repository}/${id}` })
        : null;
    case "publish":
      return repository
        ? place("publish", game, { repository, mod: id })
        : null;
    case "patched":
      return repository
        ? place("codemap", game, { repository, their: id })
        : null;
    case "log":
      return place("logs", game);
    default:
      return null;
  }
}

/** The code viewer's request for a commit by itself, under the words the statement gives for it. */
function commitRequest(
  repository: string,
  commit: string,
  statement: Pick<Statement, "values">,
) {
  const words = String(statement.values.subject || commit);
  return {
    repository,
    changelog: "",
    product: "",
    entry: { version: "", section: "", text: words, lead: words },
    commit,
  };
}

const LEAD_WORDS: Record<string, string> = {
  version: "known-to-version",
  row: "known-to-row",
  code: "known-to-code",
  commit: "known-to-commit",
  signature: "known-to-signature",
  mod: "known-to-mod",
  recording: "known-to-recording",
  design: "known-to-design",
  publish: "known-to-publish",
  patched: "known-to-patched",
  log: "known-to-log",
};

/** A statement's buttons: each lead the window has a place for, other than the place the person is at. */
export function leadsOf(
  statement: Statement,
  where: Place,
  home: string | null,
): { words: string; place: Place }[] {
  return statement.to.flatMap((lead) => {
    const to = leadPlace(lead, where, home, statement);
    const key = LEAD_WORDS[lead.kind];
    // The thing's own mod, on the page that lists it, is where the person is.
    const own = lead.kind === "mod" && to?.page === where.page;
    if (!to || !key || own || samePlace(to, where)) return [];
    const words = t(key, {
      id: lead.id ?? "",
      name: lead.product
        ? `${lead.product} ${lead.version ?? ""}`.trim()
        : // A method by its type and its own name: the whole of it would fill the panel.
          (lead.id ?? "").split(".").slice(-2).join("."),
    });
    return [{ words, place: to }];
  });
}
