"""Pack a plugin for D'thorga Companion: one folder into one .dthorgaplugin file, signed when asked.

    python scripts/pack_plugin.py FOLDER                    pack it unsigned, to see what is wrong with it
    python scripts/pack_plugin.py FOLDER --sign KEYFILE     pack it and sign it with the owner's plugin key
    python scripts/pack_plugin.py FOLDER --out FOLDER       where the file goes (the folder you are in, unless said)

FOLDER holds plugin.json (docs/plugins.md, "What is in one") without its list of files, which this script makes, and the files
themselves: themes/, guide/, tools/, pages/, and README.md, LICENSE or CHANGELOG.md. Nothing else goes in, and the same folder always
packs to the same bytes, so a version's content can be made again.

Signing runs Tauri's own signer, which asks for the key's password itself, so this script never sees it. **Only the owner signs**:
agents never make, see or hold the key.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SIGNER = ROOT / "node_modules" / "@tauri-apps" / "cli" / "tauri.js"
MANIFEST = "plugin.json"
SIGNATURE = "signature"
EXTENSION = ".dthorgaplugin"
FOLDERS = ("themes", "guide", "tools", "pages")
BESIDE = ("README.md", "LICENSE", "CHANGELOG.md")
LEFT_OUT = ("__pycache__",)
PLAIN = re.compile(r"^(?!\.)[A-Za-z0-9._-]{1,80}(?<!\.)$")
# One moment for every file, so the same content always packs to the same bytes (the earliest a ZIP can hold).
MOMENT = (1980, 1, 1, 0, 0, 0)


class Refused(Exception):
    """Why a folder can't be packed, in words."""


def gathered(folder):
    """Every file that goes in, by its path in the plugin."""
    found = {}
    for name in BESIDE:
        if (folder / name).is_file():
            found[name] = (folder / name).read_bytes()
    for top in FOLDERS:
        for path in sorted((folder / top).rglob("*")):
            within = path.relative_to(folder)
            if not path.is_file() or any(part in LEFT_OUT for part in within.parts):
                continue
            if path.is_symlink() or not all(PLAIN.match(part) for part in within.parts):
                raise Refused(f"{within.as_posix()} can't go in: names are plain letters, digits, dots, dashes and underscores")
            found[within.as_posix()] = path.read_bytes()
    if not found:
        raise Refused(f"{folder} holds nothing to pack: a plugin has themes/, guide/, tools/ or pages/")
    return found


def listed(folder, files):
    """plugin.json with the list of files filled in, as the bytes that are signed."""
    source = folder / MANIFEST
    if not source.is_file():
        raise Refused(f"{folder} has no {MANIFEST}")
    try:
        manifest = json.loads(source.read_text(encoding="utf-8"))
    except ValueError as problem:
        raise Refused(f"{source} can't be read: {problem}") from None
    missing = [key for key in ("format", "id", "name", "author", "version", "summary", "companion") if key not in manifest]
    if missing:
        raise Refused(f"{source} doesn't say its {', '.join(missing)}")
    if "files" in manifest:
        raise Refused(f"{source} lists its files; leave that out, this script makes the list")
    for command in manifest.get("commands", []):
        if command.get("program") not in files:
            raise Refused(f"its command {command.get('name')} names {command.get('program')}, which is not there")
    for page in manifest.get("pages", []):
        if page.get("file") not in files:
            raise Refused(f"its page {page.get('name')} names {page.get('file')}, which is not there")
    manifest["files"] = [{"path": path, "size": len(content), "sha256": hashlib.sha256(content).hexdigest()}
                         for path, content in sorted(files.items())]
    return manifest, (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def signed(content, key):
    """The signature of these bytes, by Tauri's signer, which asks for the key's password on the console."""
    if not SIGNER.is_file():
        raise Refused(f"the signer is missing; run npm ci in {ROOT}")
    with tempfile.TemporaryDirectory() as place:
        file = Path(place) / MANIFEST
        file.write_bytes(content)
        ran = subprocess.run(["node", str(SIGNER), "signer", "sign", "-f", str(key), str(file)], stdout=subprocess.DEVNULL)
        signature = Path(f"{file}.sig")
        if ran.returncode or not signature.is_file():
            raise Refused("it was not signed; the signer says why above")
        return signature.read_bytes()


def archived(members):
    made = io.BytesIO()
    with zipfile.ZipFile(made, "w", zipfile.ZIP_DEFLATED) as archive:
        for path, content in members:
            entry = zipfile.ZipInfo(path, MOMENT)
            entry.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(entry, content)
    return made.getvalue()


def pack(folder, out, key=None):
    files = gathered(folder)
    manifest, content = listed(folder, files)
    members = [(MANIFEST, content)]
    if key:
        members.append((SIGNATURE, signed(content, key)))
    target = out / f"{manifest['id']}-{manifest['version']}{EXTENSION}"
    out.mkdir(parents=True, exist_ok=True)
    target.write_bytes(archived(members + sorted(files.items())))
    return manifest, target


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("folder", type=Path, help="the plugin's folder, with its plugin.json")
    parser.add_argument("--sign", type=Path, metavar="KEYFILE", help="sign it with this key file; the signer asks for its password")
    parser.add_argument("--out", type=Path, default=Path("."), metavar="FOLDER", help="where the file goes")
    asked = parser.parse_args(argv)
    try:
        manifest, target = pack(asked.folder, asked.out, asked.sign)
    except (Refused, OSError) as problem:
        print(f"Not packed: {problem}", file=sys.stderr)
        return 1
    state = "signed" if asked.sign else "NOT signed, so the Companion shows it and won't install it"
    print(f"Packed {manifest['name']} {manifest['version']}, {len(manifest['files'])} files, {state}:\n{target.resolve()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
