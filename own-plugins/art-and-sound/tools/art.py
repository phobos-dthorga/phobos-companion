"""D'thorga Art and Sound (docs/art-and-sound.md): pictures and sounds for mods, from an idea to the file in the mod.

It knows no game. Each repository keeps `config/art.json`, which says how its art is made, and names one program of the repository's own
that does what is particular to it. That program is asked one thing at a time, with a question as JSON, and answers in JSON.

- It never goes online. A picture is asked for in a job's plan, and the Companion asks the service once the person has said yes.
- It never writes into a repository. What belongs there is made in the folder a job is given, and the Companion puts it in place.
- A repository's program is run only once the person has allowed that one, and that stays so until its place changes.
"""
import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import threading
from datetime import datetime
from pathlib import Path

from phobos_modkit import picks
from phobos_modkit.progress import is_line
from phobos_modkit.report import Report, Table, envelope_text

CONFIG = Path("config", "art.json")
PROGRAM = re.compile(r"[A-Za-z0-9_-][A-Za-z0-9._-]*(?:/[A-Za-z0-9_-][A-Za-z0-9._-]*){0,7}\.py")
PICTURES = {".png": "png", ".jpg": "jpeg", ".jpeg": "jpeg", ".webp": "webp"}
MAX_PICTURE = 4 * 1024 * 1024
MAX_KEPT = 60
PAGE = "bench"
# What the Companion holds one plan to (src-tauri/core/src/plugin_plan.rs): a queue of 12 with 8 tries each stays within its 100 answers.
MAX_QUEUE = 12
MAX_TRIES = 8
MAX_DOES = 40
MAX_MINUTES = 24 * 60


class Stop(Exception):
    """What went wrong, in words for the person."""


# ---- what is kept in the plugin's own folder ----

def kept(told, name, otherwise):
    try:
        found = json.loads(Path(told["folder"], name).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return otherwise
    return found if isinstance(found, type(otherwise)) else otherwise


def keep(told, name, data):
    place = Path(told["folder"], name)
    place.parent.mkdir(parents=True, exist_ok=True)
    partial = place.with_suffix(".partial")
    partial.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    partial.replace(place)


# ---- repositories ----

def art_of(root):
    """A repository's config/art.json, checked; None when it keeps none."""
    try:
        text = Path(root, CONFIG).read_text(encoding="utf-8")
    except OSError:
        return None
    try:
        found = json.loads(text)
    except ValueError as why:
        raise Stop(f"config/art.json can't be read: {why}") from None
    if not isinstance(found, dict) or found.get("schemaVersion") != 1:
        raise Stop("config/art.json is of a form this plugin doesn't know")
    program = found.get("program")
    if not isinstance(program, str) or not PROGRAM.fullmatch(program) or not Path(root, program).is_file():
        raise Stop("config/art.json names no Python program of the repository's own")
    return found


def repositories(told):
    """Each repository that says how its art is made, once: (name, folder, its art.json or None, what is wrong)."""
    found = []
    for one in {one["path"]: one for one in told["repositories"]}.values():
        try:
            art = art_of(one["path"])
        except Stop as why:
            found.append((one["name"], one["path"], None, str(why)))
            continue
        if art is not None:
            found.append((one["name"], one["path"], art, ""))
    return found


def is_allowed(told, path, art):
    """Whether the person allowed this very program of this repository."""
    return kept(told, "allowed.json", {}).get(os.path.normcase(os.path.abspath(path))) == art["program"]


def chosen(told, name):
    """The repository of this name, when its program may run: only one the plugin was told of is ever reached."""
    for found, path, art, wrong in repositories(told):
        if found == name:
            if art is None:
                raise Stop(f"{name}: {wrong}")
            if not is_allowed(told, path, art):
                raise Stop(f"You haven't allowed {name}'s art program yet.")
            return path, art
    raise Stop(f"There is no repository called {name!r} on your list that says how its art is made.")


def python():
    found = shutil.which("python") or shutil.which("python3") or shutil.which("py")
    if not found:
        raise Stop("Python isn't installed, and the repository's art program needs it.")
    return found


def ask(path, art, verb, question):
    """Asks the repository's own program one thing. How far it is goes on to the Companion; anything else it says is kept for when it fails."""
    said = []

    def hear(stream):
        for raw in stream:
            line = raw.decode("utf-8", "replace").rstrip()
            if is_line(line):
                print(line, file=sys.stderr, flush=True)
            elif line:
                said.append(line)
                del said[:-40]

    with subprocess.Popen([python(), art["program"], verb], cwd=path, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                          env={**os.environ, "PYTHONUTF8": "1"}, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)) as process:
        listener = threading.Thread(target=hear, args=[process.stderr], daemon=True)
        listener.start()
        try:
            process.stdin.write(json.dumps(question, ensure_ascii=False).encode("utf-8"))
            process.stdin.close()
        except OSError:
            pass  # it ended before it was asked; what it said tells why
        answer = process.stdout.read()
        listener.join()
    try:
        found = json.loads(answer.decode("utf-8"))
    except ValueError:
        found = None
    if not isinstance(found, dict):
        raise Stop(f"The repository's art program failed: {said[-1][:400] if said else 'it said nothing'}")
    if found.get("problem"):
        raise Stop(str(found["problem"]))
    return found


# ---- what the page shows ----

def picture_data(path):
    """A picture as an address a page may draw; nothing for one that is missing, too large or no picture."""
    kind = PICTURES.get(Path(path).suffix.lower())
    try:
        if kind is None or Path(path).stat().st_size > MAX_PICTURE:
            return None
        return f"data:image/{kind};base64,{base64.b64encode(Path(path).read_bytes()).decode()}"
    except OSError:
        return None


def answered(path):
    """The picks the person answered with one of the tries, as the repository's program is asked about them."""
    found = []
    for pick in picks.listed(path)[1]:
        given = pick["answer"]
        chosen_try = next((one for one in pick["tries"] if given and one["id"] == given["pick"]), None)
        if chosen_try and chosen_try["there"] and not pick["inGame"]:
            found.append({"id": pick["id"], "kind": pick["kind"], "title": pick["title"], "try": chosen_try["id"], "path": chosen_try["path"],
                          "slot": pick.get("slot") or "", "from": pick["from"], "label": chosen_try["label"], "words": given.get("words") or ""})
    return found


def ready(path, art):
    """Every answered pick, with whether it can go in now, and as which files."""
    asked = answered(path)
    if not asked:
        return []
    told_of = {one["id"]: one for one in ask(path, art, "ready", {"picks": asked})["picks"]}
    return [{**pick, "can": bool(told_of.get(pick["id"], {}).get("can")), "why_not": told_of.get(pick["id"], {}).get("why_not", ""),
             "files": told_of.get(pick["id"], {}).get("files", []), "goes": told_of.get(pick["id"], {}).get("goes", "")} for pick in asked]


def bench(told, _asked):
    """Everything the page starts from."""
    data = []
    for name, path, art, wrong in repositories(told):
        one = {"name": name, "wrong": wrong, "allowed": False, "program": art["program"] if art else ""}
        data.append(one)
        if art is None or not is_allowed(told, path, art):
            continue
        one["allowed"] = True
        try:
            looked = ask(path, art, "look", {})
            found = ready(path, art)
        except (Stop, picks.PickError) as why:
            one["wrong"] = str(why)
            continue
        one |= {"waiting": looked.get("waiting", []), "places": looked.get("places", []), "makers": looked.get("makers", []), "styles": art.get("styles", []),
                "sets": [{"id": mod["id"], "title": mod["title"]} for mod in art.get("sets", [])],
                "ready": [{key: pick[key] for key in ("id", "kind", "title", "label", "words", "can", "why_not", "goes", "files")}
                          | {"shown": picture_data(pick["path"])} for pick in found]}
    names = {one["name"] for one in data}
    made = [one for one in kept(told, "made.json", []) if one.get("repository") in names]
    report = Report("Art and sound")
    report.lines.append(f"{len(data)} of your repositories say how their art is made.")
    return report, {"repositories": data, "made": made, "drafts": kept(told, "drafts.json", []), "queue": kept(told, "queue.json", [])}


def allow(told, asked):
    """The person's word that one repository's own program may run."""
    name = (asked or {}).get("repository")
    path, art = next(((path, art) for found, path, art, _ in repositories(told) if found == name and art), (None, None))
    if art is None:
        raise Stop(f"{name!r} names no art program.")
    if art["program"] != asked.get("program"):
        raise Stop("Its program is another one now. Look at it again before you allow it.")
    keep(told, "allowed.json", kept(told, "allowed.json", {}) | {os.path.normcase(os.path.abspath(path)): art["program"]})
    return Report(f"{name}'s art program may run"), {"ok": True}


def inside(path, folders, name):
    """A file of the repository in one of these folders, spelled plainly; nothing else is shown or sent."""
    parts = name.split("/") if isinstance(name, str) else [""]
    plain = all(re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9._-]*", part) for part in parts)
    if not plain or not any(name.startswith(folder.rstrip("/") + "/") for folder in folders):
        return None
    place = Path(path, *parts)
    root = Path(path).resolve()
    return place if place.is_file() and place.resolve().is_relative_to(root) else None


def picture(told, asked):
    """One picture of a repository, from a folder whose pictures may be sent anyway."""
    path, art = chosen(told, (asked or {}).get("repository"))
    place = inside(path, art.get("send", []), asked.get("path"))
    return Report("A picture"), {"shown": picture_data(place) if place else None}


def keep_draft(told, asked):
    """Keeps a half-written request for later, or lets one go."""
    drafts = kept(told, "drafts.json", [])
    draft = (asked or {}).get("draft")
    title = str((draft or {}).get("ask", {}).get("title") or (asked or {}).get("forget") or "")[:200]
    drafts = [one for one in drafts if one["ask"].get("title") != title or one["repository"] != (draft or asked or {}).get("repository")]
    if isinstance(draft, dict) and title and isinstance(draft.get("ask"), dict):
        drafts.insert(0, {"repository": str(draft["repository"]), "ask": draft["ask"], "kept": datetime.now().isoformat(timespec="minutes")})
    keep(told, "drafts.json", drafts[:MAX_KEPT])
    return Report("Kept for later" if draft else "Let go"), {"drafts": drafts[:MAX_KEPT]}


def queued(told, asked):
    """The queue: requests to make one after the other. Adds one, lets one go, moves one, or sets how many tries one has."""
    asked = asked or {}
    queue = [one for one in kept(told, "queue.json", []) if isinstance(one, dict) and isinstance(one.get("ask"), dict)]
    what = asked.get("id")
    if isinstance(asked.get("add"), dict) and isinstance(asked["add"].get("ask"), dict):
        if len([one for one in queue if one.get("repository") == asked["add"].get("repository")]) >= MAX_QUEUE:
            raise Stop(f"The queue holds {MAX_QUEUE} at most. Have those made first.")
        queue.append({"id": datetime.now().strftime("%Y%m%d-%H%M%S-%f"), "repository": str(asked["add"].get("repository")),
                      "ask": asked["add"]["ask"], "added": datetime.now().isoformat(timespec="minutes")})
    elif asked.get("forget"):
        queue = [one for one in queue if one["id"] != asked["forget"]]
    elif what and asked.get("tries") is not None:
        for one in queue:
            if one["id"] == what:
                one["ask"]["tries"] = max(1, min(MAX_TRIES, int(asked["tries"])))
    elif what and asked.get("move") in (-1, 1):
        at = next((n for n, one in enumerate(queue) if one["id"] == what), None)
        # It moves past the next one of the same repository, as the page lists each repository's queue apart.
        others = [n for n, one in enumerate(queue) if at is not None and one["repository"] == queue[at]["repository"]]
        place = others.index(at) + asked["move"] if at is not None else -1
        if 0 <= place < len(others):
            queue[at], queue[others[place]] = queue[others[place]], queue[at]
    keep(told, "queue.json", queue)
    return Report("The queue"), {"queue": queue}


def forget_queued(told, repository, question):
    """Once one of the queue is made, it leaves the queue."""
    if question.get("queued"):
        keep(told, "queue.json", [one for one in kept(told, "queue.json", []) if not (one.get("id") == question["queued"] and one.get("repository") == repository)])


def home(told, _asked):
    """What can go in now, for Home and for Reports. A repository that can't be asked is said, never a failure of the rest."""
    report, rows, notes = Report("Picks that can go in your mods now"), [], []
    for name, path, art, wrong in repositories(told):
        if art is None or not is_allowed(told, path, art):
            rows.append([name, wrong or "its art program isn't allowed yet", ""])
            continue
        try:
            found = ready(path, art)
        except (Stop, picks.PickError) as why:
            rows.append([name, f"can't be asked: {why}", ""])
            continue
        rows += [[name, pick["title"], pick["goes"] if pick["can"] else pick["why_not"]] for pick in found]
        can = [pick["title"] for pick in found if pick["can"]]
        if can:
            names = ", ".join(can[:3]) + (f" and {len(can) - 3} more" if len(can) > 3 else "")
            notes.append({"title": "Your pick can go in the mod" if len(can) == 1 else f"{len(can)} of your picks can go in the mods",
                          "text": f"{name}: {names}"[:200], "page": PAGE})
    report.lines.append(f"{sum(1 for _ in notes)} of your repositories have one that can go in by a press." if notes else "None waits.")
    if rows:
        report.section("Your picks", Table(["Repository", "What", "Where it goes, or why it can't yet"], rows))
    return report, {"home": notes[:3]}


# ---- having something made ----

def plan_make(told, asked):
    """The whole of every request, every file they add, and what would be sent. Nothing is asked before the person's yes.

    `ask` is one request; `asks` is a queue, made one after the other in one job, under one plan and one yes."""
    asked = asked or {}
    name = asked.get("repository")
    queue = asked["asks"] if "asks" in asked else [asked.get("ask")]
    if not isinstance(queue, list) or not queue or not all(isinstance(one, dict) for one in queue):
        raise Stop("Open the page Art and sound, and say there what to make.")
    if len(queue) > MAX_QUEUE:
        raise Stop(f"A queue can hold {MAX_QUEUE} at most. Plan these, and the rest after.")
    path, art = chosen(told, name)
    many = len(queue) > 1
    plan = {"does": [f"Make the {len(queue)} in your queue one after the other, in this order."] if many else [], "minutes": 0, "files": [],
            "picks": [], "own": {"repository": name, "queue": []}, "requests": []}
    for number, question in enumerate(queue, 1):
        title = str(question.get("title") or f"Number {number}")[:200]
        try:
            told_of = ask(path, art, "plan", {"ask": question})
        except Stop as why:
            raise Stop(f"{title}: {why}" if many else str(why)) from None
        kind, numbers, sent, pick = "sound" if question.get("kind") == "sound" else "picture", told_of["tries"], told_of["ask"], told_of["pick"]
        if any(one["id"] == pick["id"] for one in plan["picks"]):
            raise Stop(f"{pick['title']} is in the queue twice. Have it made once; Ask again then adds more.")
        plan["does"] += told_of["does"]
        plan["minutes"] += told_of["minutes"]
        # Two requests of one file may both change it: the file is put in once, as the last of them left it.
        plan["files"] += [{"repository": name, "path": file} for file in told_of["files"] if {"repository": name, "path": file} not in plan["files"]]
        plan["picks"].append({"repository": name, "id": pick["id"], "title": pick["title"][:200]})
        item = {"kind": kind, "plan": told_of["own"], "pick": pick, "ask": question}
        if kind == "picture":
            # The program says what to send; this holds it to the folders the repository names, whatever it says.
            for file in sent["go_by"]:
                if inside(path, art.get("send", []), file) is None:
                    raise Stop(f"{file} isn't in a folder whose pictures may be sent.")
            request = {"id": f"picture-{number}" if many else "picture", "makes": "picture", "with": sent["with"], "prompt": sent["prompt"],
                       "width": sent["width"], "height": sent["height"], "tries": len(numbers),
                       "go_by": [{"repository": name, "path": file} for file in sent["go_by"]]}
            if sent.get("quality") and sent["with"].startswith("openai/"):
                request["quality"] = sent["quality"]
            plan["requests"].append(request)
            item["request"] = request["id"]
        plan["own"]["queue"].append(item)
    plan["does"].append(f"Offer {'them' if many or len(numbers) > 1 else 'it'} on the Picks page of {name}.")
    if len(plan["does"]) > MAX_DOES:
        raise Stop("That is more than one plan can say. Plan the first few, and the rest after.")
    plan["minutes"] = min(plan["minutes"], MAX_MINUTES)
    if not plan["requests"]:
        del plan["requests"]
    return Report("A plan to make it" if not many else f"A plan to make {len(queue)}"), {"plan": plan}


def plain(text):
    return re.sub(r"[^A-Za-z0-9_-]+", "-", text).strip("-")[:60] or "one"


def tries_before(path, pick, folder):
    """This plugin's own earlier tries of a pick nobody has answered yet, so asking again adds to them."""
    try:
        open_one = next((one for one in picks.listed(path)[1] if one["id"] == pick and one["answer"] is None), None)
    except picks.PickError:
        return []
    found = []
    for one in (open_one or {}).get("tries", []):
        files = [Path(one["path"]), *(Path(more["path"]) for more in one.get("also", []))]
        if all(file.is_file() and file.parent == folder for file in files):
            found.append({"id": one["id"], "label": one["label"], "note": one["note"], "file": files[0].name,
                          "also": [{"label": more["label"], "file": Path(more["path"]).name} for more in one.get("also", [])]})
    return found


def do_make(told, job):
    """Once it was said yes to: each of the queue in turn. One that fails is said, and the rest are still made."""
    own = job["plan"]["own"]
    # A plan made before the queue was one request, kept whole under `own`.
    queue = own["queue"] if "queue" in own else [own]
    said, offered, failed = [], [], []
    for item in queue:
        answers = [one for one in job["answers"] if one.get("id") == item.get("request", one.get("id"))]
        try:
            done = make_one(told, own["repository"], item, {**job, "answers": answers})
        except (Stop, picks.PickError) as why:
            if len(queue) == 1:
                raise
            failed.append(f"{item['pick']['title']}: {why}"[:300])
            continue
        said += done["said"]
        offered += done["picks"]
    if not offered:
        raise Stop(" ".join(failed) or "Nothing was made.")
    return Report("Made"), {"said": [*failed, *said][:20], "picks": offered}


def make_one(told, repository, own, job):
    """One request of the queue: the repository's program keeps the originals and prepares each try, which is then offered."""
    own = {**own, "repository": repository}
    path, art = chosen(told, own["repository"])
    below = f"picks/{plain(own['repository'])}/{plain(own['pick']['id'])}"
    show = Path(told["folder"], *below.split("/"))
    show.mkdir(parents=True, exist_ok=True)
    out = Path(job["out"], own["repository"])
    out.mkdir(parents=True, exist_ok=True)
    question = {"plan": own["plan"], "out": str(out), "show": str(show)}
    if own["kind"] == "sound":
        made = ask(path, art, "sounds", question)
    else:
        made = ask(path, art, "made", question | {"answers": [{key: one[key] for key in ("try", "path", "problem") if key in one} for one in job["answers"]]})
    tries = {one["id"]: one for one in [*tries_before(path, own["pick"]["id"], show), *made["tries"]]}
    offered = [{"id": one["id"], "label": one["label"], "note": one.get("note", ""), "own": f"{below}/{one['file']}",
                "also": [{"label": more["label"], "own": f"{below}/{more['file']}"} for more in one.get("also", [])]} for one in tries.values()]
    pick = {"repository": own["repository"], "id": own["pick"]["id"], "kind": own["kind"], "tries": offered[-40:], "context": made.get("context", "")}
    pick |= {key: made[key] for key in ("inUse", "slot") if made.get(key)}
    history = kept(told, "made.json", [])
    again = sum(1 for one in history if one.get("repository") == own["repository"] and one.get("pick") == own["pick"]["id"])
    history.insert(0, {"repository": own["repository"], "pick": own["pick"]["id"], "title": own["pick"]["title"], "kind": own["kind"], "round": again + 1,
                       "when": datetime.now().isoformat(timespec="minutes"), "name": own["plan"]["entry"]["name"] if "entry" in own["plan"] else own["pick"]["id"],
                       "ask": own["ask"], "tries": len(made["tries"])})
    keep(told, "made.json", history[:MAX_KEPT])
    keep_draft(told, {"repository": own["repository"], "forget": own["ask"].get("title")})
    forget_queued(told, own["repository"], own["ask"])
    return {"said": made["said"][:20], "picks": [pick]}


# ---- putting picks in ----

def plan_put(told, asked):
    """Which picks go in, and every file each becomes. With none named, all that can go in, of every repository."""
    asked, plan = asked or {}, {"does": [], "minutes": 30, "files": [], "own": []}
    for name, path, art, _ in repositories(told):
        if art is None or not is_allowed(told, path, art) or asked.get("repository", name) != name:
            continue
        found = [pick for pick in ready(path, art) if "ids" not in asked or pick["id"] in asked["ids"]]
        if "ids" in asked:
            for pick in found:
                if not pick["can"]:
                    raise Stop(f"{pick['title']}: {pick['why_not']}")
        found = [pick for pick in found if pick["can"]]
        if not found:
            continue
        files = dict.fromkeys(file for pick in found for file in pick["files"])
        for pick in found:
            there = Path(path, pick["goes"]).is_file()
            plan["does"].append(f"{'Replace' if there else 'Add'} {pick['goes']} with your pick for {pick['title']} ({pick['label']})."[:300])
        plan["does"].append(f"Take {'them' if len(found) > 1 else 'it'} off the Picks page of {name}. Put back, among what plugins did, undoes all of it.")
        plan["files"] += [{"repository": name, "path": file} for file in [*files, "config/picks.json"]]
        plan["own"].append({"repository": name, "picks": [{key: pick[key] for key in ("id", "kind", "title", "try", "path", "slot", "from")} for pick in found]})
    if not plan["own"]:
        raise Stop("No pick of yours can go in by a press now.")
    return Report("A plan to put picks in"), {"plan": plan}


def do_put(told, job):
    said = []
    for one in job["plan"]["own"]:
        path, art = chosen(told, one["repository"])
        out = Path(job["out"], one["repository"])
        out.mkdir(parents=True, exist_ok=True)
        said += ask(path, art, "put", {"picks": one["picks"], "out": str(out)})["said"]
        # The picks put in leave the list, with the other cards of the same file, which were answered by the same press.
        grounds, listed = picks.read_file(path)
        ids, slots = {pick["id"] for pick in one["picks"]}, {pick["slot"] for pick in one["picks"] if pick["slot"]}
        given = picks.answers_for(path, listed)
        left = [pick for pick in listed if pick["id"] not in ids and not (pick.get("slot") in slots and pick["id"] in given)]
        place = out / "config" / "picks.json"
        place.parent.mkdir(parents=True, exist_ok=True)
        place.write_text(picks.file_text(grounds, left), encoding="utf-8", newline="\n")
    return Report("Put in"), {"said": [*said, "It is in the game after your next build and install. A picture nothing in the mod uses yet shows nowhere until a "
                                       "session uses it."][:20]}


REPORTS = {"bench": bench, "allow": allow, "picture": picture, "keep": keep_draft, "queue": queued, "ready": home}
JOBS = {"make": (plan_make, do_make), "put-in": (plan_put, do_put)}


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
    except (Stop, picks.PickError) as why:
        raise SystemExit(str(why)) from None
    print(envelope_text("art", report, data=data))


if __name__ == "__main__":
    main()
