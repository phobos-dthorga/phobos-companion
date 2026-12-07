"""D'thorga Patch Watch: our patches waiting on another mod gaining a feature, and whether an update brought it.

It knows no game: each allowed repository's `config/patch-watch.json` is read through the tool kit's patch-watch (its
docs/patch-watch.md), which reads the other mod's own files on this PC through the game's mod-list reader. It reads, and
its one job marks a watch as read (the kit's patch_watch.mark). A sign found is a lead to read, never a verdict. The page
names nothing: the tool reads every repository it was told of.
"""
import argparse
from datetime import date
import json
import os
import sys
from pathlib import Path

from phobos_modkit import patch_watch
from phobos_modkit.report import Report, Table, envelope_text

PAGE = "watch"


def repositories(told):
    """Each allowed repository's watches, read: [{name, watches, wrong}]."""
    found, adapters = [], {}
    for one in told.get("repositories") or []:
        try:
            rows = patch_watch.look(patch_watch.load(one["path"]), os.environ, None, adapters)
            found.append({"name": one["name"], "watches": rows, "wrong": None})
        except (patch_watch.WatchError, OSError, ValueError) as why:
            found.append({"name": one["name"], "watches": [], "wrong": str(why)})
    return found


def look(told, _asked):
    found = repositories(told)
    rows = [(r["name"], w) for r in found for w in r["watches"]]
    report = Report("Patch watch")
    report.lines.append(f"{len(rows)} patch(es) wait on another mod, in {sum(1 for r in found if r['watches'])} repository(ies).")
    if rows:
        report.section("Watches", Table(["Repository", "Mod", "Waits for", "State"],
                                        [[name, w["name"], w["waitsFor"], patch_watch.SAID[w["state"]]] for name, w in rows]))
    return report, {"repositories": found}


def home(told, _asked):
    """What to read: a sign appeared, or the mod changed since it was last checked."""
    notes = []
    for repo in repositories(told):
        for w in repo["watches"]:
            if w["state"] == patch_watch.FOUND:
                notes.append({"title": f"{w['name']} may now do what a patch of ours waits for", "text": w["waitsFor"], "page": PAGE})
            elif w["state"] == patch_watch.UPDATED:
                notes.append({"title": f"{w['name']} changed since its patch watch was checked", "text": w["waitsFor"], "page": PAGE})
    report = Report("Patch watch")
    report.lines.append(f"{len(notes)} watch(es) to read." if notes else "Nothing to read.")
    return report, {"home": notes[:3]}


class Stop(Exception):
    """A plan that can't be made, in words."""


def plan_mark(told, asked):
    """One watch marked as read today: its checked date moved, and what it saw set aside."""
    asked = asked or {}
    one = next((r for r in told.get("repositories") or [] if r["name"] == asked.get("repository")), None)
    if one is None:
        raise Stop("That repository is not one you allowed.")
    path = Path(one["path"]) / patch_watch.CONFIG
    try:
        watches = patch_watch.load(one["path"])
        row = next((r for r in patch_watch.look(watches, os.environ) if r["id"] == asked.get("id")), None)
        if row is None:
            raise Stop("That watch is not in the repository's list.")
        today = date.today().isoformat()
        text = patch_watch.mark(path.read_text(encoding="utf-8"), row["id"], today, row["signs"])
    except (patch_watch.WatchError, OSError, ValueError) as why:
        raise Stop(str(why)) from None
    seen = sum(len(s["found"]) for s in row["signs"])
    does = [f"In {one['name']}, mark {row['name']}'s watch as read: checked {row['checked']} becomes {today}."]
    if seen:
        does.append(f"Set aside {seen} match(es) it saw, so they no longer count as signs.")
    does.append("The file is rewritten with a two-space indent; the Companion keeps what it replaced.")
    rel = patch_watch.CONFIG.as_posix()
    plan = {"does": does, "minutes": 1, "files": [{"repository": one["name"], "path": rel}],
            "own": {"repository": one["name"], "path": rel, "text": text}}
    return Report("A plan to mark a watch as read"), {"plan": plan}


def do_mark(_told, job):
    own = job["plan"]["own"]
    target = Path(job["out"], own["repository"], *own["path"].split("/"))
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(own["text"], encoding="utf-8", newline="\n")
    return Report("Marked as read"), {"said": [f"Marked as read in {own['repository']}."]}


REPORTS = {"look": look, "home": home}
JOBS = {"mark": (plan_mark, do_mark)}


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
    print(envelope_text("watch", report, data=data))

if __name__ == "__main__":
    main()
