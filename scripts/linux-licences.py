"""The licence texts of the Linux build (0.255.0): the kit's `licence-texts`, told what the AppImage carries where the Windows installer
carries something else. `config/licence-texts-linux.json` holds only those parts, each in the place of the one it names; the rest, and
the texts, come from `config/licence-texts.json`.

    python scripts/linux-licences.py check|make [the options of licence-texts]

Run from the kit's folder, by the gate and by scripts/installer.mjs."""

import json
import os
import sys
from pathlib import Path

sys.path.insert(0, os.getcwd())
from phobos_modkit import licence_texts  # noqa: E402

OWN = "config/licence-texts-linux.json"


def merged(said, own):
    """The config with the named parts replaced. A name that stands for no part is a mistake, never passed over."""
    parts = []
    places = dict(own["instead"])
    for part in said["parts"]:
        key = f"{part['name']}: {part['kind']}"
        parts += places.pop(key, [part])
    if places:
        raise ValueError(f"{OWN}: no such part: {', '.join(places)}")
    return {**said, "parts": parts, "texts": {**said.get("texts", {}), **own.get("texts", {})}}


if __name__ == "__main__":
    read = licence_texts.read_config
    licence_texts.read_config = lambda root: merged(read(root), json.loads((Path(root) / OWN).read_text(encoding="utf-8")))
    sys.exit(licence_texts.main(sys.argv[1:]))
