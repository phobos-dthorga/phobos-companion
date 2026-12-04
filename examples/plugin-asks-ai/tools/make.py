"""Names and pictures: an example of a job that asks AI services through D'thorga Companion (docs/plugin-authors.md).

It holds no key and goes nowhere online. Its plan lists what should be asked, word for word. The Companion shows that with a price it
worked out itself, asks once the person has said yes, and starts this again with the answers as files.
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

from phobos_modkit.report import Report, envelope_text

MAKERS = {"banana": "fal/nano-banana-2", "flare": "openai/gpt-image-2.6-flare"}
PICK = "asks-ai-picture"
TRIES = 3


def plan_names(told):
    """Words name no service: whichever the person chose in Settings answers, and a model on their own computer is free."""
    about = told["settings"]["about"]
    return {"does": [f"Ask for ten names for {about}, and show them here."], "minutes": 5, "requests": [{
        "id": "names", "makes": "words", "most_tokens": 4000,
        "instruction": "Answer with ten names, one on each line, and nothing else.",
        "prompt": f"Think of ten short, plain names for {about}."}]}


def plan_pictures(told):
    """Pictures name who makes them. The same request three times gives three to pick from."""
    settings = told["settings"]
    wanted = settings["repository"].strip()
    if wanted not in [one["name"] for one in told["repositories"]]:
        raise SystemExit("say which repository the pictures are for, by its name on your list, in this plugin's settings")
    return {
        "does": [f"Ask for {TRIES} pictures of {settings['about']}.", f"Offer them on the Picks page of {wanted}."],
        "minutes": 5,
        "picks": [{"repository": wanted, "id": PICK, "title": "Which picture is best?"}],
        "requests": [{
            "id": "picture", "makes": "picture", "with": MAKERS[settings["with"]], "width": 1024, "height": 1024, "quality": "low",
            "tries": TRIES, "prompt": f"A simple painted picture of {settings['about']}, in soft evening light. No writing in it."}]}


def do_names(_told, job):
    """One answer may have been cut off at its longest, or not have come at all, which the job is told too."""
    answer = job["answers"][0]
    if "problem" in answer:
        raise SystemExit(answer["problem"])
    names = [re.sub(r"^[\s\d.)*-]+", "", line).strip() for line in answer["text"].splitlines()]
    return {"said": [name[:100] for name in names if name][:10]}


def do_pictures(told, job):
    """Each picture that came is kept in the plugin's own folder, where the pick shows it from."""
    kept = []
    for answer in job["answers"]:
        if "problem" not in answer:
            made = Path(answer["path"])
            own = f"{PICK}/{answer['try']}{made.suffix}"
            place = Path(told["folder"], own)
            place.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(made, place)
            kept.append({"id": str(answer["try"]), "label": f"Picture {answer['try']}", "own": own})
    if not kept:
        raise SystemExit("no picture came")
    pick = job["plan"]["picks"][0]
    return {"said": [f"{len(kept)} of {TRIES} pictures came. They are on the Picks page."],
            "picks": [{"repository": pick["repository"], "id": pick["id"], "kind": "picture", "tries": kept}]}


JOBS = {"names": (plan_names, do_names), "pictures": (plan_pictures, do_pictures)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("job", choices=list(JOBS))
    parser.add_argument("step", choices=["plan", "do"])
    parser.add_argument("--json", action="store_true")
    asked = parser.parse_args()
    told = json.load(sys.stdin)
    plan, do = JOBS[asked.job]
    data = {"plan": plan(told)} if asked.step == "plan" else do(told, told["job"])
    print(envelope_text("make", Report("Names and pictures"), data=data))


if __name__ == "__main__":
    main()
