"""D'thorga Patch Watch: our patches waiting on another mod gaining a feature, and whether an update brought it.

It knows no game: each allowed repository's `config/patch-watch.json` is read through the tool kit's patch-watch (its
docs/patch-watch.md), which reads the other mod's own files on this PC through the game's mod-list reader. It only reads.
A sign found is a lead to read, never a verdict. The page names nothing: the tool reads every repository it was told of.
"""
import argparse
import json
import os
import sys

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


REPORTS = {"look": look, "home": home}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("what", choices=[*REPORTS])
    parser.add_argument("--json", action="store_true")
    parser.add_argument("--top", type=int)
    said = parser.parse_args()
    told = json.load(sys.stdin)
    report, data = REPORTS[said.what](told, told.get("input"))
    print(envelope_text("watch", report, data=data))


if __name__ == "__main__":
    main()
