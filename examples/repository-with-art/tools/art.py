"""The smallest art program for D'thorga Art and Sound (docs/art-and-sound.md): look, plan, made, sounds, ready and put.

It is asked with JSON on standard input and answers with JSON on standard output. It never writes into the repository: what belongs
there goes under the folder it is given, and the Companion puts it in place. Here a picture goes in as it came; a real one would cut
it out and make it the game's size, both for the tries it shows and for the file it puts in.
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "config" / "art.json").read_text(encoding="utf-8"))
MAKERS = [{"id": "openai/gpt-image-2.6-sunburst", "title": "OpenAI, GPT Image 2.6 Sunburst"}]


class Refused(Exception):
    """Why it can't be done, in words for the person."""


def requests():
    """Every request there is, by its name: those left waiting, and those asked for before."""
    files = [ROOT / path for path in CONFIG["waiting"]] + sorted((ROOT / "art" / "made").glob("*/request.json"))
    return {file: json.loads(file.read_text(encoding="utf-8")) for file in files if file.is_file()}


def look(_):
    waiting = []
    for file, one in requests().items():
        if file.parent.name == "waiting" and not (ROOT / "art" / "made" / one["name"]).is_dir():
            waiting.append({"key": file.relative_to(ROOT).as_posix(), "name": one["name"], "title": one["title"], "why": one["why"], "kind": "picture",
                            "with": one["with"], "quality": one["quality"], "prompt": one["prompt"], "tries": one["tries"], "seconds": None, "go_by": [],
                            "goes": one["goes"], "replaces": (ROOT / one["goes"]).is_file(), "why_not": ""})
    places = [{"kind": "picture", "id": path, "path": path, "title": file.stem, "width": 1024, "height": 1024}
              for file in sorted((ROOT / "mods").rglob("*.png")) for path in [file.relative_to(ROOT).as_posix()]]
    return {"waiting": waiting, "places": places, "makers": MAKERS}


def plan(said):
    """What would be made, and every file it would add. It changes nothing."""
    ask = said["ask"]
    if ask["kind"] != "picture":
        raise Refused("This repository makes no sounds yet.")
    known = {one["name"]: one for one in requests().values()}
    before = next((one for file, one in requests().items() if ask.get("key") == file.relative_to(ROOT).as_posix()), known.get(ask.get("again")))
    name = before["name"] if before else re.sub(r"[^a-z0-9]+", "-", ask["title"].lower()).strip("-")
    if not name or (name in known and not before):
        raise Refused("Give it another name: there is one of that name already.")
    home = next((one["textures"] for one in CONFIG["sets"] if one["id"] == ask.get("set")), None)
    goes = before["goes"] if before else ask.get("place") or f"{home}/{name}.png"
    request = {"name": name, "title": ask["title"], "why": "", "goes": goes, "tries": ask["tries"], "width": 1024, "height": 1024,
               **{key: ask[key] for key in ("with", "quality", "prompt")}}
    folder = ROOT / "art" / "made" / name
    first = len(list(folder.glob("*.png"))) + 1
    numbers = list(range(first, first + ask["tries"]))
    files = [f"art/made/{name}/{number}.png" for number in numbers] + [f"art/made/{name}/request.json"]
    return {"does": [f"Have {len(numbers)} pictures made for {goes}."], "minutes": 10, "files": files, "tries": numbers, "pick": {"id": name, "title": ask["title"]},
            "ask": {"with": ask["with"], "quality": ask["quality"], "prompt": ask["prompt"], "width": 1024, "height": 1024,
                    "go_by": [one["path"] for one in ask.get("go_by", [])]},
            "own": {"request": request, "numbers": numbers}}


def made(said):
    """Keeps what came, and shows each try as it would be in the game."""
    request, numbers = said["plan"]["request"], said["plan"]["numbers"]
    folder, show, tries = Path(said["out"], "art", "made", request["name"]), Path(said["show"]), []
    folder.mkdir(parents=True, exist_ok=True)
    for answer in said["answers"]:
        if "path" in answer:
            number = numbers[answer["try"] - 1]
            shutil.copyfile(answer["path"], folder / f"{number}.png")
            shutil.copyfile(answer["path"], show / f"{number}.png")
            tries.append({"id": str(number), "label": f"Try {number}", "file": f"{number}.png"})
    if not tries:
        raise Refused("No picture came.")
    (folder / "request.json").write_text(json.dumps(request, indent=2), encoding="utf-8")
    return {"said": [f"{len(tries)} came."], "tries": tries, "slot": request["goes"], "context": request["title"],
            "inUse": request["goes"] if (ROOT / request["goes"]).is_file() else None}


def ready_one(pick):
    original = ROOT / "art" / "made" / pick["id"] / f"{pick['try']}.png"
    if not original.is_file():
        return {"id": pick["id"], "can": False, "why_not": "Its original isn't here.", "files": [], "goes": ""}
    goes = json.loads((original.parent / "request.json").read_text(encoding="utf-8"))["goes"]
    return {"id": pick["id"], "can": True, "why_not": "", "files": [goes], "goes": goes}


def ready(said):
    return {"picks": [ready_one(pick) for pick in said["picks"]]}


def put(said):
    """The files the picks become, each at its own place under the folder it is given."""
    for pick in said["picks"]:
        state = ready_one(pick)
        if not state["can"]:
            raise Refused(state["why_not"])
        target = Path(said["out"], state["goes"])
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / "art" / "made" / pick["id"] / f"{pick['try']}.png", target)
    return {"said": [f"{len(said['picks'])} put in."]}


def sounds(_):
    raise Refused("This repository makes no sounds yet.")


if __name__ == "__main__":
    VERBS = {"look": look, "plan": plan, "made": made, "sounds": sounds, "ready": ready, "put": put}
    try:
        answer = VERBS[sys.argv[1]](json.loads(sys.stdin.buffer.read() or b"{}"))
    except Refused as why:
        answer = {"problem": str(why)}
    sys.stdout.buffer.write(json.dumps(answer).encode("utf-8"))
