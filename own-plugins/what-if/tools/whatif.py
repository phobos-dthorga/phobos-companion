"""D'thorga What If: a repository's own rule run over a save's whole past, with figures changed, beside the run at the figures in use.

It knows no game. A repository offers a replay in its `config/replays.json` (the tool kit's docs/replay.md); this reads each allowed
repository's, and only those that offer one are shown, so a repository without one never sees the page's controls. Everything goes
through the tool kit's `replay`: `figures` for the sliders, the repository's own programs to read the past and run the rule, and its
`own` program for the owner's kept figures. The past read from a save is kept in the plugin's own folder, so a change of figures runs
in seconds without reading the save again. Its one job writes the owner's figures file, as the repository's own program words it.
"""
import argparse
from datetime import datetime, timezone
import json
import re
import sys
from pathlib import Path

from phobos_modkit import replay as kit
from phobos_modkit.report import Fact, Report, envelope_text

TOOL = "whatif"
HISTORY_FORMAT = 1


class Stop(Exception):
    """What can't be done, in words."""


def _safe(name):
    return re.sub(r"[^A-Za-z0-9_.-]+", "-", str(name)).strip("-.") or "replay"


def _replays(one):
    try:
        return kit.load(one["path"]), None
    except (kit.ReplayError, OSError, ValueError) as why:
        return [], str(why)


def history_file(told, repository, name):
    folder = told.get("folder")
    if not folder:
        raise Stop("The plugin has no folder of its own to keep the past it read in.")
    return Path(folder) / f"{_safe(repository)}--{_safe(name)}.json"


def kept_history(told, repository, name):
    """The past kept for a replay: {read, facts, periods, places, inputs}, or None."""
    path = history_file(told, repository, name)
    try:
        kept = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(kept, dict) or kept.get("format") != HISTORY_FORMAT or not isinstance(kept.get("inputs"), dict):
        return None
    return kept


def _about(kept):
    if not kept:
        return None
    inputs = kept["inputs"]
    return {"read": kept.get("read"), "facts": inputs.get("facts", []), "notes": inputs.get("notes", []),
            "periods": len(inputs.get("periods", [])), "places": len(inputs.get("places", [])),
            "first": (inputs.get("periods") or [None])[0], "last": (inputs.get("periods") or [None])[-1]}


def chosen(told, asked):
    """(repository as told, replay) for what the page asked; only a repository the person allowed, by name."""
    asked = asked or {}
    one = next((r for r in told.get("repositories") or [] if r.get("name") == asked.get("repository")), None)
    if one is None:
        raise Stop("That repository is not one you allowed.")
    replays, wrong = _replays(one)
    if wrong:
        raise Stop(wrong)
    found = next((r for r in replays if r["name"] == asked.get("replay")), None)
    if found is None:
        raise Stop(f"{one['name']} offers no replay named {asked.get('replay')}.")
    return one, found


def figures_asked(asked, key="set"):
    """{name: number} from the page, checked: names of letters and digits, values numbers."""
    found = {}
    for name, value in ((asked or {}).get(key) or {}).items():
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", str(name)) or isinstance(value, bool) or not isinstance(value, (int, float)):
            raise Stop(f"{name!r} = {value!r} is not a figure the page can change.")
        found[str(name)] = float(value)
    return found


# ---- Reports ----

def look(told, _asked):
    """Each allowed repository that offers a replay, with the past kept for each."""
    found = []
    for one in told.get("repositories") or []:
        replays, wrong = _replays(one)
        if not replays and not wrong:
            continue
        found.append({"name": one["name"], "wrong": wrong, "replays": [
            {"name": r["name"], "title": r["title"], "place": r["place"], "period": r["period"], "group": r["group"],
             "whole": r["whole"], "offered": len(r["figures"]), "keeps": bool(r["own"]),
             "history": _about(kept_history(told, one["name"], r["name"]) if told.get("folder") else None)} for r in replays]})
    report = Report("What if")
    count = sum(len(r["replays"]) for r in found)
    report.lines.append(f"{count} replay(s) in {len(found)} repository(ies)." if count else
                        "No repository you allowed offers a replay.")
    return report, {"repositories": found}


def figures(told, asked):
    one, found = chosen(told, asked)
    try:
        kit.build(found, one["path"])
        owned = kit.own(found, one["path"])
        rows = kit.figure_rows(found, kit.rule_figures(found, one["path"]), owned["figures"] if owned else {})
    except kit.ReplayError as why:
        raise Stop(str(why)) from None
    report = kit.report_figures(found, rows, owned if owned and owned["figures"] else None)
    return report, {"figures": rows, "keeps": bool(found["own"]), "own": owned and owned["path"]}


def read(told, asked):
    """Reads the past again from the newest save, through the repository's own program, and keeps it."""
    one, found = chosen(told, asked)
    try:
        inputs = kit.gather(found, one["path"])
    except kit.ReplayError as why:
        raise Stop(str(why)) from None
    path = history_file(told, one["name"], found["name"])
    path.parent.mkdir(parents=True, exist_ok=True)
    kept = {"format": HISTORY_FORMAT, "read": datetime.now(timezone.utc).isoformat(timespec="seconds"), "inputs": inputs}
    path.write_text(json.dumps(kept), encoding="utf-8")
    about = _about(kept)
    report = Report("What if: the past read")
    report.facts = [Fact(str(label), str(value)) for label, value in about["facts"]]
    report.lines.append(f"{about['places']:,} {found['place']}s over {about['periods']:,} {found['period']}s.")
    return report, {"history": about}


def _whole(result):
    whole = result.get("whole") or {}
    return {"values": whole.get("values", []), "trends": whole.get("trends", []), "states": whole.get("states", [])}


def compare(told, asked):
    """The past kept, run at the figures in use and with the page's changed: what the page draws."""
    one, found = chosen(told, asked)
    kept = kept_history(told, one["name"], found["name"])
    if kept is None:
        raise Stop("No past is kept for this replay yet: read the newest save first.")
    changes = figures_asked(asked)
    inputs = kept["inputs"]
    try:
        kit.build(found, one["path"])
        owned = kit.own(found, one["path"])
        base = owned["figures"] if owned else {}
        unknown = sorted(set(changes) - set(kit.rule_figures(found, one["path"])))
        if unknown:
            raise Stop("The rule has no figure named " + ", ".join(unknown) + ".")
        first = kit.play(found, one["path"], inputs, base)
        second = kit.play(found, one["path"], inputs, {**base, **changes})
    except kit.ReplayError as why:
        raise Stop(str(why)) from None
    data = kit.compare_data(found, inputs, first, second, base, changes)
    data.update({"wholeKept": _whole(first), "wholeChanged": _whole(second), "history": _about(kept),
                 "words": {k: found[k] for k in ("place", "period", "group", "whole")}})
    return kit.report_compare(found, inputs, data), data


# ---- The one job: keep figures as the owner's own ----

def plan_keep(told, asked):
    one, found = chosen(told, asked)
    if not found["own"]:
        raise Stop(f"{one['name']}'s {found['name']} has nowhere to keep your figures: its config names no own program.")
    changes = figures_asked(asked)
    remove = [str(n) for n in (asked or {}).get("remove") or []]
    if not changes and not remove:
        raise Stop("No figure was changed.")
    try:
        kit.build(found, one["path"])
        unknown = sorted(set(changes) - set(kit.rule_figures(found, one["path"])))
        if unknown:
            raise Stop("The rule has no figure named " + ", ".join(unknown) + ".")
        made = kit.own(found, one["path"], changes, remove)
    except kit.ReplayError as why:
        raise Stop(str(why)) from None
    does = [f"In {one['name']}, keep as your own: " + ", ".join(f"{n} {v:g}" for n, v in sorted(changes.items())) + "."
            ] if changes else []
    if remove:
        does.append("Give back to the rule's own: " + ", ".join(sorted(remove)) + ".")
    for name, value, least, most in kit.outside(found, made["figures"]):
        does.append(f"Careful: {name} at {value:g} is outside the range anyone swept ({least:g} to {most:g}), so nobody knows how "
                    "the rule behaves there.")
    does.append(f"It writes {made['path']}, which the repository says its game reads; the Companion keeps what it replaced.")
    plan = {"does": does, "minutes": 2, "files": [{"repository": one["name"], "path": made["path"]}],
            "own": {"repository": one["name"], "path": made["path"], "text": made["text"]}}
    return Report("A plan to keep figures as yours"), {"plan": plan}


def do_keep(_told, job):
    own = job["plan"]["own"]
    target = Path(job["out"], own["repository"], *own["path"].split("/"))
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(own["text"], encoding="utf-8", newline="\n")
    return Report("Kept as yours"), {"said": [f"Your figures are kept in {own['repository']}, {own['path']}."]}


REPORTS = {"look": look, "figures": figures, "read": read, "compare": compare}
JOBS = {"keep": (plan_keep, do_keep)}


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
    print(envelope_text(TOOL, report, data=data))


if __name__ == "__main__":
    main()
