"""D'thorga Mod Review: which mods are new, switched or updated since you last looked, and whether each is safe.

It knows no game: each game the person allowed is read through the tool kit's mod-review (its docs/mod-review.md), on the game's
mod-list reader. Each repository's `config/mod-review.json` may name the package-ID prefixes of its own mods (`ourPrefixes`), which
are listed apart. It only reads: it never changes a mod list, subscribes or switches a mod.

- Accept is a job, shown whole before the yes. It moves the review's baseline in the tool kit's cache, outside every repository.
- Look reads each mod's Harmony patches too, where the game has a reader for its mods' code (RimWorld's needs the .NET SDK
  the first time), and lists the methods each patches that yours patch too.
- Look reads each mod's Defs as well (1.1.0, kit 1.218.0), from a copy of the list in the tool kit's cache, never the game's own:
  Defs yours define too, XML patches between it and yours, how many of its Defs the game last wrote, and, from the first repository
  whose config/mod-review.json names topic tags or by-name lookups, tie-in hints, the types your code reads by name that it defines,
  and its namesakes. A hint is a lead to read, never a verdict.
- Ask Steam is the one report that goes online: one call to Steam's public Workshop API, without an account.
- A page names a game; the tool finds everything else itself and never takes a path from the page.
"""
import argparse
import json
import os
import sys
from pathlib import Path

from phobos_modkit import mod_review
from phobos_modkit.games import mod_list_adapter, mod_list_game
from phobos_modkit.report import Report, Table, envelope_text

CONFIG = Path("config", "mod-review.json")
PAGE = "review"
MAX_PREFIXES = 20


class Stop(Exception):
    """What went wrong, in words for the person."""


def games(told):
    """Each allowed game whose mods the tool kit can read: (its row, its name)."""
    found = []
    for game in told.get("games") or []:
        row = mod_list_game(game.get("id")) or mod_list_game(game.get("name"))
        if row is not None and all(row[0] != seen[0] for seen, _ in found):
            found.append((row, row[1]))
    return found


def ours(told):
    """The package-ID prefixes of the person's own mods, from every repository's config/mod-review.json."""
    prefixes = []
    for one in told.get("repositories") or []:
        try:
            listed = json.loads(Path(one["path"], CONFIG).read_text(encoding="utf-8")).get("ourPrefixes") or []
        except (OSError, ValueError, KeyError, AttributeError):
            continue
        prefixes += [p for p in listed if isinstance(p, str) and p and p not in prefixes]
    return prefixes[:MAX_PREFIXES]


def repository(told):
    """The first repository whose config/mod-review.json says what the review needs for tie-ins (topics, byName), or None."""
    for one in told.get("repositories") or []:
        try:
            said = json.loads(Path(one["path"], CONFIG).read_text(encoding="utf-8"))
        except (OSError, ValueError, KeyError, TypeError):
            continue
        if isinstance(said, dict) and (said.get("topics") or said.get("byName")):
            return str(Path(one["path"]))
    return None


def chosen(told, name):
    row = next((row for row, found in games(told) if found == name or row[0] == name), None)
    if row is None:
        raise Stop(f"The tools cannot read {name!r}'s mods, or it is not allowed.")
    return row


def survey(told, row, online=False, harmony=False, defs=False):
    adapter = mod_list_adapter(row, os.environ)
    try:
        data, current = mod_review.survey(adapter, os.environ, None, online=online, known=True, ours=ours(told),
                                          harmony=harmony, defs=defs, repo=repository(told) if defs else None)
    except mod_review.ReviewError as why:
        raise Stop(str(why)) from None
    return adapter, data, current


def look(told, asked, online=False):
    """Every allowed game's review, or one game's with Steam asked."""
    asked = asked or {}
    rows = [chosen(told, asked["game"])] if asked.get("game") else [row for row, _ in games(told)]
    data = []
    for row in rows:
        try:
            _, review, _ = survey(told, row, online, harmony=True, defs=True)
            data.append(review)
        except (Stop, OSError, ValueError) as why:
            data.append({"game": row[0], "name": row[1], "wrong": str(why), "changes": [], "counts": {}, "notes": []})
    report = Report("Mod review")
    report.lines.append(f"{len(data)} of your games can be reviewed.")
    return report, {"games": data}


def steam(told, asked):
    if not (asked or {}).get("game"):
        raise Stop("Choose a game first.")
    return look(told, asked, online=True)


def waiting(review):
    return sum(n for kind, n in (review.get("counts") or {}).items() if kind != mod_review.REMOVED)


def home(told, _asked):
    """What waits: mods to review in each game since the last accepted review."""
    report, rows, notes = Report("Mods to review"), [], []
    for row, name in games(told):
        try:
            _, review, _ = survey(told, row)
        except (Stop, OSError, ValueError) as why:
            rows.append([name, f"can't be read: {why}"])
            continue
        count = waiting(review)
        since = (review.get("since") or "")[:10]
        rows.append([name, f"{count} to review since {since}"])
        if count:
            notes.append({"title": f"{count} new mod{'s' if count != 1 else ''} to review since {since}", "text": name,
                          "page": PAGE})
    report.lines.append(f"{len(notes)} game(s) have mods to review." if notes else "Nothing waits.")
    if rows:
        report.section("Games", Table(["Game", "Mods"], rows))
    return report, {"home": notes[:3]}


# ---- the job ----

def plan_accept(told, asked):
    """Moves one game's review baseline to what is on this PC now."""
    asked = asked or {}
    row = chosen(told, asked.get("game"))
    _, review, current = survey(told, row)
    on = sum(1 for e in current["mods"].values() if e["on"])
    does = [f"Mark {waiting(review)} mod(s) in {row[1]} as reviewed: the next review starts from now.",
            f"Remember {len(current['mods'])} mods on this PC, {on} of them switched on.",
            "Only the tool kit's record of the last review changes; nothing in the game or your repositories."]
    return Report("A plan to accept the review"), {"plan": {"does": does, "minutes": 1, "own": {"game": row[0]}}}


def do_accept(told, job):
    row = chosen(told, job["plan"]["own"]["game"])
    adapter, _, current = survey(told, row)
    _, data = mod_review.accept(adapter, current, os.environ, None, apply=True)
    return Report("Accepted"), {"said": [f"Reviewed: {data['mods']} mods in {row[1]}. The next review starts from now."]}


REPORTS = {"look": look, "steam": steam, "home": home}
JOBS = {"accept": (plan_accept, do_accept)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("what", choices=[*REPORTS, *JOBS])
    parser.add_argument("step", nargs="?", choices=["plan", "do"])
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--top", type=int)
    said = parser.parse_args()
    told = json.load(sys.stdin)
    try:
        if said.what in REPORTS:
            report, data = REPORTS[said.what](told, told.get("input"))
        else:
            plan, do = JOBS[said.what]
            report, data = plan(told, told.get("input")) if said.step == "plan" else do(told, told["job"])
    except Stop as why:
        raise SystemExit(str(why)) from None
    print(envelope_text("review", report, data=data))


if __name__ == "__main__":
    main()
