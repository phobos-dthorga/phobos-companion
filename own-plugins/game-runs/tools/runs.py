"""D'thorga Game Runs: what the game found when the tools started it, and pictures of each screen against the accepted ones.

It knows no game. Each repository that keeps `config/game-runs.json` is read through the tool kit's game-runs (its docs/game-runs.md):
each run's last result and findings, and each screen's picture beside the one the person accepted. It starts no game: the night queue
or a session does, on the person's word.

- Accept and Flag are a job, shown whole before the yes. They change only the tool kit's own record of accepted pictures, outside
  every repository.
- Publish is a job that puts accepted pictures at their places in a repository's docs; the Companion puts them in place, and Put back
  undoes it.
- A page names a repository, a kind and a screen; the tool finds the files itself and never takes a path from the page.
"""
import argparse
import base64
import json
import shutil
import sys
from pathlib import Path

from phobos_modkit import game_runs, game_screens
from phobos_modkit.report import Report, Table, envelope_text

CONFIG = Path("config", "game-runs.json")
MAX_PICTURE = 8 * 1024 * 1024
MAX_WORDS = 400
PAGE = "runs"


class Stop(Exception):
    """What went wrong, in words for the person."""


def repositories(told):
    """Each repository that lists game runs, once: (name, folder)."""
    seen = {}
    for one in told.get("repositories") or []:
        if Path(one["path"], CONFIG).is_file():
            seen.setdefault(one["path"], one["name"])
    return [(name, path) for path, name in seen.items()]


def chosen(told, name):
    path = next((path for found, path in repositories(told) if found == name), None)
    if path is None:
        raise Stop(f"{name!r} lists no game runs.")
    return path


def screens_kinds(path):
    return [k["name"] for k in game_runs.load(path)["kinds"] if k.get("screens")]


def runs_of(path):
    """Each run's last result, without its whole findings list's evidence."""
    try:
        rows = game_runs.listing(path)
    except game_runs.GameRunsError as why:
        raise Stop(str(why)) from None
    return [{key: row.get(key) for key in ("kind", "mods", "state", "why", "what", "finished", "findings", "otherErrors", "loaded", "screens")}
            for row in rows]


def screens_of(path, kind):
    try:
        run_kind, result, rows, _ = game_runs.screen_rows(path, kind)
    except game_runs.GameRunsError as why:
        raise Stop(str(why)) from None
    told = (result or {}).get("screens") or {}
    return {"kind": kind, "finished": (result or {}).get("finished"), "save": told.get("save"), "loaded": told.get("loaded"),
            "tolerance": run_kind.get("tolerance") or game_screens.TOLERANCE,
            "screens": [{key: row[key] for key in ("key", "state", "difference", "why", "flag", "acceptedAt", "docs")}
                        | {"title": next((s.get("title") for s in run_kind["screens"] if s["key"] == row["key"]), row["key"]),
                           "hasPicture": bool(row["picture"]), "hasAccepted": bool(row["accepted"])} for row in rows]}


def look(told, _asked):
    """Everything the page starts from: each repository's runs, and each screens kind's screens."""
    data = []
    for name, path in repositories(told):
        one = {"name": name, "wrong": "", "runs": [], "kinds": []}
        data.append(one)
        try:
            one["runs"] = runs_of(path)
            one["kinds"] = [screens_of(path, kind) for kind in screens_kinds(path)]
        except (Stop, game_screens.ScreensError, ValueError) as why:
            one["wrong"] = str(why)
    report = Report("Game runs")
    report.lines.append(f"{len(data)} of your repositories list game runs.")
    return report, {"repositories": data}


def picture_data(path):
    try:
        if Path(path).stat().st_size > MAX_PICTURE:
            return None
        return "data:image/png;base64," + base64.b64encode(Path(path).read_bytes()).decode()
    except OSError:
        return None


def picture(told, asked):
    """One screen's picture: the last run's ("now") or the accepted one."""
    asked = asked or {}
    path = chosen(told, asked.get("repository"))
    try:
        _, _, rows, _ = game_runs.screen_rows(path, str(asked.get("kind")))
    except game_runs.GameRunsError as why:
        raise Stop(str(why)) from None
    row = next((r for r in rows if r["key"] == asked.get("key")), None)
    if row is None:
        raise Stop(f"No screen is named {asked.get('key')!r}.")
    place = row["accepted"] if asked.get("which") == "accepted" else row["picture"]
    return Report("A picture"), {"shown": picture_data(place) if place else None}


def home(told, _asked):
    """What waits for the person: findings of ours, and screens that changed while their code did not."""
    report, rows, notes = Report("What the game found when the tools started it"), [], []
    for name, path in repositories(told):
        try:
            runs = runs_of(path)
            kinds = [screens_of(path, kind) for kind in screens_kinds(path)]
        except (Stop, game_screens.ScreensError, ValueError) as why:
            rows.append([name, f"can't be read: {why}", ""])
            continue
        found = sum(len(run["findings"]) for run in runs)
        odd = [s["title"] for kind in kinds for s in kind["screens"] if s["state"] == game_screens.UNEXPLAINED]
        rows += [[name, f"{run['kind']} ({run['mods']})", f"{len(run['findings'])} found, {run['state']}"] for run in runs]
        if found:
            notes.append({"title": f"The game found {found} problem{'s' if found != 1 else ''} of ours", "text": f"{name}"[:200],
                          "attention": True, "page": PAGE})
        if odd:
            names = ", ".join(odd[:3]) + (f" and {len(odd) - 3} more" if len(odd) > 3 else "")
            notes.append({"title": f"{len(odd)} screen{'s' if len(odd) != 1 else ''} changed with no change to {'their' if len(odd) != 1 else 'its'} code",
                          "text": f"{name}: {names}"[:200], "page": PAGE})
    report.lines.append(f"{len(notes)} thing(s) wait for you." if notes else "Nothing waits.")
    if rows:
        report.section("Runs", Table(["Repository", "Run", "What it found"], rows))
    return report, {"home": notes[:3]}


# ---- jobs ----

def plan_review(told, asked):
    """Accepts some screens' pictures and flags others, in one repository's screens kind."""
    asked = asked or {}
    name, kind = asked.get("repository"), str(asked.get("kind") or "")
    path = chosen(told, name)
    known = {s["key"]: s for s in screens_of(path, kind)["screens"]}
    accept = [key for key in dict.fromkeys(asked.get("accept") or []) if key in known and known[key]["hasPicture"]]
    flags = [{"key": f["key"], "words": str(f.get("words") or "")[:MAX_WORDS]} for f in asked.get("flags") or []
             if isinstance(f, dict) and f.get("key") in known and f["key"] not in accept]
    if not accept and not flags:
        raise Stop("Choose a screen to accept or flag first.")
    does = [f"Accept the new picture of {known[key]['title']}: it is compared against from now on." for key in accept]
    does += [f"Flag {known[f['key']]['title']}" + (f": {f['words']}" if f["words"] else "") + "." for f in flags]
    does.append("Only the tool kit's record of accepted pictures changes; nothing in your repository.")
    return Report("A plan to accept and flag screens"), {"plan": {"does": does[:40], "minutes": 5,
                                                                    "own": {"repository": name, "kind": kind, "accept": accept, "flags": flags}}}


def do_review(told, job):
    own = job["plan"]["own"]
    path = chosen(told, own["repository"])
    run_kind, _, _, place = game_runs.screen_rows(path, own["kind"])
    said = []
    if own["accept"]:
        done = game_screens.accept(path, run_kind, place, own["accept"])
        said.append(f"Accepted {len(done)} picture{'s' if len(done) != 1 else ''}.")
    for flag in own["flags"]:
        game_screens.flag(path, run_kind, flag["key"], flag["words"])
    if own["flags"]:
        said.append(f"Flagged {len(own['flags'])}: a session reads the flag with the screen.")
    return Report("Reviewed"), {"said": said}


def plan_publish(told, asked):
    """Puts each accepted picture with a docs place in the repository, where it differs."""
    asked = asked or {}
    name, kind = asked.get("repository"), str(asked.get("kind") or "")
    path = chosen(told, name)
    try:
        run_kind = game_runs.kind_of(game_runs.load(path), kind)
        planned = [(key, where) for key, what, where in game_screens.publish(path, run_kind) if what == "docs"]
    except (game_runs.GameRunsError, game_screens.ScreensError) as why:
        raise Stop(str(why)) from None
    if not planned:
        raise Stop("Every accepted picture is already in your docs.")
    does = [f"Put the accepted picture of {key} at {where}." for key, where in planned][:39]
    does.append("Commit it with the rest of your work; Put back undoes it.")
    return Report("A plan to put pictures in your docs"), {"plan": {
        "does": does, "minutes": 5, "files": [{"repository": name, "path": where} for _, where in planned],
        "own": {"repository": name, "kind": kind, "pictures": [{"key": key, "path": where} for key, where in planned]}}}


def do_publish(told, job):
    own = job["plan"]["own"]
    path = chosen(told, own["repository"])
    folder = game_screens.accepted_folder(path, own["kind"])
    for one in own["pictures"]:
        target = Path(job["out"], own["repository"], *one["path"].split("/"))
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(folder / f"{one['key']}.png", target)
    return Report("Put in your docs"), {"said": [f"{len(own['pictures'])} picture(s) are in your docs, ready to commit."]}


REPORTS = {"look": look, "picture": picture, "home": home}
JOBS = {"review": (plan_review, do_review), "publish": (plan_publish, do_publish)}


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
    except (Stop, game_runs.GameRunsError, game_screens.ScreensError) as why:
        raise SystemExit(str(why)) from None
    print(envelope_text("runs", report, data=data))


if __name__ == "__main__":
    main()
