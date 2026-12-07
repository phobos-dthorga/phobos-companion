"""D'thorga VehicleRaid Lists: build a VehicleRaid Framework NaturalRaidPresets file from picks, read one to edit it, export it.

RimWorld only, since VehicleRaid Framework (gabrieel1482.raidvehicleframework) is one game's mod. A next game would need its own list
format as data: a reader and a writer like PRESET below, and the Defs its lists name.

- What it offers comes from the tool kit's Defs index of the active mod list (rimworld-defs in the kit's cache): factions, Vehicle
  Framework vehicles with their PawnKinds, and each vehicle's upgrade tree, its node keys, prerequisites and exclusions. The index
  holds the Defs as their mods wrote them: an XML patch that changes a tree is not seen.
- Prerequisites are added by themselves, before the node that needs them, because VehicleRaid skips a node whose prerequisites are
  missing. Two nodes that exclude each other in one loadout are named as a problem; the file is still written as asked.
- It reads presets from every allowed repository (any NaturalRaidPresets/*.xml) so one can be edited. Elements it does not know are
  kept as they were; comments are not.
- Export is a job, shown whole before the yes: one file, put in place by the Companion. It never writes into the game.
- The page sends a preset and names a repository and a path; the tool finds the repository among those allowed and checks the path.
"""
import argparse
import json
import os
import re
import sqlite3
import sys
import xml.etree.ElementTree as ET
from contextlib import closing
from pathlib import Path

from phobos_modkit.cache import folder as cache_folder
from phobos_modkit.games import mod_list_adapter, mod_list_game
from phobos_modkit.report import Report, Table, envelope_text

GAME = "rimworld"
VEHICLE = "Vehicles.VehicleDef"
TREE = "Vehicles.UpgradeTreeDef"
FACTION = "FactionDef"
FOLDER = "NaturalRaidPresets"
MAX_PRESET_FILES = 200
SKIP_FOLDERS = {".git", "node_modules", "external", ".local", "target", "dist"}
PATH_PART = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9._-]*$")
MAX_DEPTH = 15
AIR_TYPES = ("Helicopter", "Airplane")

# The four lists: (the page's name, the tab's title, the entries' tag, the budget's prefix or None).
LISTS = (
    ("raids", "Raids", "vehicleEntries", None),
    ("settlements", "Settlements", "settlementVehicleEntries", "settlement"),
    ("outposts", "Outposts", "outpostVehicleEntries", "outpost"),
    ("ambush", "Ambush", "ambushVehicleEntries", "ambush"),
)
# An entry's fields, in the order VehicleRaid's export writes them: (tag, kind, default). Raids alone fly in.
FIELDS = (
    ("vehicleKindDefName", "text", ""),
    ("enabled", "bool", True),
    ("combatPowerOverride", "number", 0),
    ("minRaidPoints", "number", 0),
    ("maxRaidPoints", "number", 0),
    ("fuelPercent", "number", 100),
)
AIR_FIELDS = (("helicopterMode", "bool", False), ("airVehicleType", "text", "Helicopter"))
PRESET = {"root": "VRF_NaturalRaidPreset", "formatVersion": "2"}


class Stop(Exception):
    """What went wrong, in words for the person."""


# ---- what the game offers ----

def allowed(told):
    """Whether RimWorld is among the games the person allowed."""
    for game in told.get("games") or []:
        row = mod_list_game(game.get("id")) or mod_list_game(game.get("name"))
        if row is not None and row[0] == GAME:
            return row
    raise Stop("RimWorld is not allowed: allow it in the plugin's settings.")


def index(told):
    """The kit's Defs index of the active RimWorld list, built when missing or stale."""
    from phobos_modkit.games.rimworld import defs
    adapter = mod_list_adapter(allowed(told), os.environ)
    if not Path(adapter.config).is_file():
        raise Stop(f"RimWorld's mod list was not found at {adapter.config}.")
    install = defs.Install(adapter.game_folder, adapter.workshop, Path(adapter.config).parent)
    try:
        path, built = defs.ensure(install, cache_folder(defs.CACHE_FOLDER, None, os.environ))
    except defs.DefsError as why:
        raise Stop(str(why)) from None
    return path, built


def _rows(conn, def_type, parents=False):
    """One type's Defs that load; with parents, the abstract ones too (the index marks those as not loading)."""
    return conn.execute(
        "SELECT d.def_name, d.name, d.parent, d.abstract, d.label, d.wins, m.name, m.package_id, m.folder, d.load_folder, d.file, "
        "d.element_index FROM def d JOIN mod m ON m.position = d.mod_position WHERE d.def_type = ? AND (d.loads = 1 OR ?) "
        "ORDER BY d.mod_position", (def_type, int(parents))).fetchall()


def _element(row):
    from phobos_modkit.games.rimworld.defs import element_xml
    try:
        text = element_xml(row[8], row[9], row[10], row[11])
        return ET.fromstring(text) if text else None
    except (OSError, ET.ParseError):
        return None


def _items(element, tag):
    found = element.find(tag) if element is not None else None
    return [li.text.strip() for li in found.findall("li") if li.text and li.text.strip()] if found is not None else []


def _tree(element):
    """One upgrade tree's nodes: key, label, needs (prerequisites) and excludes, in the tree's order."""
    nodes = []
    for li in (element.find("nodes") if element is not None and element.find("nodes") is not None else []):
        key = (li.findtext("key") or "").strip()
        if not key:
            continue
        excludes = _items(li, "disableIfUpgradeNodesEnabled")
        one = (li.findtext("disableIfUpgradeNodeEnabled") or "").strip()
        if one and one not in excludes:
            excludes.append(one)
        nodes.append({"key": key, "label": (li.findtext("label") or key).strip(), "needs": _items(li, "prerequisiteNodes"),
                      "excludes": excludes})
    return nodes


def _inherited(element, parents, getter):
    """The first value getter finds on a Def or up its ParentName chain."""
    seen = set()
    while element is not None:
        found = getter(element)
        if found:
            return found
        parent = element.get("ParentName")
        if not parent or parent in seen:
            return None
        seen.add(parent)
        element = parents.get(parent)
    return None


def _tree_def(element):
    comps = element.find("comps")
    for li in comps.findall("li") if comps is not None else []:
        if (li.get("Class") or "").endswith("CompProperties_UpgradeTree"):
            return (li.findtext("def") or "").strip() or None
    return None


def catalogue(told, vehicles=None):
    """Factions, vehicles and their upgrade trees, from the Defs index. vehicles: only these PawnKinds' trees are read."""
    path, built = index(told)
    notes = [f"The Defs of {built.mods} mods were read afresh ({built.seconds:.0f} s)."] if built else []
    with closing(sqlite3.connect(f"file:{path}?mode=ro", uri=True)) as conn:
        factions = []
        for row in _rows(conn, FACTION):
            if row[3] or not row[5] or not row[0]:
                continue
            element = _element(row)
            if element is not None and (element.findtext("isPlayer") or "").strip().lower() == "true":
                continue
            factions.append({"def": row[0], "label": row[4] or row[0], "mod": row[6]})
        vehicle_rows = _rows(conn, VEHICLE)
        parents = {}
        for row in _rows(conn, VEHICLE, parents=True):
            if row[1]:
                element = _element(row)
                if element is not None:
                    parents[row[1]] = element
        trees = {row[0]: row for row in _rows(conn, TREE) if row[0] and row[5]}
        found, read = [], {}
        for row in vehicle_rows:
            if row[3] or not row[5] or not row[0]:
                continue
            element = _element(row)
            if element is None:
                continue
            kind = _inherited(element, parents, lambda e: (e.findtext("kindDef") or "").strip()) or f"{row[0]}_PawnKind"
            tree = _inherited(element, parents, _tree_def)
            one = {"def": row[0], "label": row[4] or row[0], "kind": kind, "mod": row[6], "tree": tree, "nodes": []}
            if tree and tree in trees and (vehicles is None or kind in vehicles):
                if tree not in read:
                    read[tree] = _tree(_element(trees[tree]))
                one["nodes"] = read[tree]
            found.append(one)
    factions.sort(key=lambda f: f["label"].lower())
    found.sort(key=lambda v: v["label"].lower())
    return {"factions": factions, "vehicles": found, "notes": notes}


# ---- loadouts ----

def settle(nodes, keys):
    """A loadout with every prerequisite before the node that needs it: (keys, added, problems)."""
    by_key = {n["key"]: n for n in nodes}
    out, added, problems, visiting = [], [], [], set()

    def put(key, asked):
        if key in out:
            return
        if key not in by_key:
            problems.append(f"{key} is not a node of this vehicle's upgrade tree.")
            out.append(key)
            return
        if key in visiting:
            problems.append(f"{key} needs itself, through its prerequisites.")
            return
        visiting.add(key)
        for need in by_key[key]["needs"]:
            put(need, False)
        visiting.discard(key)
        out.append(key)
        if not asked:
            added.append(key)

    for key in keys:
        put(key, True)
    for key in out:
        for other in (by_key.get(key) or {}).get("excludes", []):
            if other in out and other != key:
                first, second = sorted((key, other))
                problems.append(f"{first} and {second} can't both be fitted: one switches the other off.")
    return out, added, sorted(set(problems))


def check(preset, offered):
    """The preset with prerequisites added, and what looks wrong in it, in words."""
    factions = {f["def"] for f in offered["factions"]}
    vehicles = {v["kind"]: v for v in offered["vehicles"]}
    problems, added = [], []
    for faction in preset["factions"]:
        if faction["faction"] not in factions:
            problems.append(f"{faction['faction']}: no such faction in your mod list.")
        for name, title, _, _ in LISTS:
            for entry in faction["lists"].get(name, []):
                where = f"{faction['faction']}, {title}, {entry['vehicleKindDefName']}"
                vehicle = vehicles.get(entry["vehicleKindDefName"])
                if vehicle is None:
                    problems.append(f"{where}: no vehicle in your mod list has this PawnKind.")
                    continue
                settled = []
                for number, keys in enumerate(entry["loadouts"], 1):
                    keys, more, wrong = settle(vehicle["nodes"], keys)
                    settled.append(keys)
                    added += [f"{where}, loadout {number}: {k} added, as a prerequisite." for k in more]
                    problems += [f"{where}, loadout {number}: {w}" for w in wrong]
                entry["loadouts"] = settled
    return preset, added, problems


# ---- the file ----

def _value(kind, text, default):
    text = (text or "").strip()
    if kind == "bool":
        return text.lower() == "true" if text else default
    if kind == "number":
        try:
            return int(float(text))
        except ValueError:
            return default
    return text or default


def _write_value(kind, value):
    return ("true" if value else "false") if kind == "bool" else str(value)


def read_preset(text):
    """A NaturalRaidPresets file as the page's preset. Raises Stop when it is not one."""
    try:
        root = ET.fromstring(text)
    except ET.ParseError as why:
        raise Stop(f"Not readable XML: {why}") from None
    if root.tag != PRESET["root"]:
        raise Stop(f"Not a VehicleRaid preset: its root is <{root.tag}>.")
    settings = root.find("Settings")
    configs = settings.find("factionConfigs") if settings is not None else None
    preset = {"factions": [], "extra": [ET.tostring(e, encoding="unicode") for e in (settings if settings is not None else [])
                                         if e.tag != "factionConfigs"]}
    known_faction = {"factionDefName"} | {t for _, _, t, _ in LISTS}
    known_faction |= {f"{p}{s}" for _, _, _, p in LISTS if p for s in ("Budget", "UseManualBudget")}
    known_entry = {f[0] for f in FIELDS + AIR_FIELDS} | {"upgradeLoadouts"}
    for li in configs.findall("li") if configs is not None else []:
        faction = {"faction": (li.findtext("factionDefName") or "").strip(), "lists": {}, "budgets": {},
                   "extra": [ET.tostring(e, encoding="unicode") for e in li if e.tag not in known_faction]}
        for name, _, tag, prefix in LISTS:
            if prefix and li.find(f"{prefix}Budget") is not None:
                faction["budgets"][name] = {"points": _value("number", li.findtext(f"{prefix}Budget"), 0),
                                            "manual": _value("bool", li.findtext(f"{prefix}UseManualBudget"), False)}
            entries = []
            holder = li.find(tag)
            for e in holder.findall("li") if holder is not None else []:
                entry = {f: _value(k, e.findtext(f), d) for f, k, d in FIELDS}
                if name == "raids":
                    entry.update({f: _value(k, e.findtext(f), d) for f, k, d in AIR_FIELDS})
                loadouts = e.find("upgradeLoadouts")
                entry["loadouts"] = [_items(lo, "nodeKeys") for lo in (loadouts.findall("li") if loadouts is not None else [])]
                entry["extra"] = [ET.tostring(x, encoding="unicode") for x in e if x.tag not in known_entry]
                entries.append(entry)
            if entries:
                faction["lists"][name] = entries
        preset["factions"].append(faction)
    return preset


def tidy_preset(asked):
    """The page's preset, kept to what this tool writes: names, numbers and node keys only. Raises Stop when it is not one."""
    if not isinstance(asked, dict) or not isinstance(asked.get("factions"), list):
        raise Stop("No preset was given.")
    plain = re.compile(r"^[A-Za-z0-9_.\-]+$")

    def name(value, what):
        value = str(value or "").strip()
        if not plain.match(value):
            raise Stop(f"{what} {value!r} is not a Def name: letters, digits, dots, dashes and underscores only.")
        return value

    def key(value):
        """An upgrade node's key: plain text on one line (1.0.1: a mod's keys may hold spaces, such as "CROWS M2HB")."""
        value = str(value or "").strip()
        if not value or len(value) > 100 or any(ord(c) < 32 for c in value):
            raise Stop(f"Node {value!r} is not an upgrade node's key: one line of text, at most 100 characters.")
        return value

    out ={"factions": [], "extra": [x for x in asked.get("extra") or [] if isinstance(x, str)]}
    for faction in asked["factions"][:100]:
        one = {"faction": name(faction.get("faction"), "Faction"), "lists": {}, "budgets": {},
               "extra": [x for x in faction.get("extra") or [] if isinstance(x, str)]}
        for list_name, title, _, prefix in LISTS:
            budget = (faction.get("budgets") or {}).get(list_name)
            if prefix and isinstance(budget, dict):
                one["budgets"][list_name] = {"points": _value("number", str(budget.get("points", 0)), 0),
                                             "manual": bool(budget.get("manual"))}
            entries = []
            for entry in ((faction.get("lists") or {}).get(list_name) or [])[:100]:
                e = {f: (bool(entry.get(f, d)) if k == "bool" else _value("number", str(entry.get(f, d)), d) if k == "number"
                         else name(entry.get(f), f"{title}: vehicle")) for f, k, d in FIELDS}
                if list_name == "raids":
                    e["helicopterMode"] = bool(entry.get("helicopterMode", False))
                    air = str(entry.get("airVehicleType") or "Helicopter")
                    e["airVehicleType"] = air if air in AIR_TYPES else "Helicopter"
                e["loadouts"] = [[key(k) for k in keys][:60] for keys in (entry.get("loadouts") or [])[:20]
                                 if isinstance(keys, list) and keys]
                e["extra"] = [x for x in entry.get("extra") or [] if isinstance(x, str)]
                entries.append(e)
            if entries:
                one["lists"][list_name] = entries
        out["factions"].append(one)
    return out


def _sub(parent, tag, text=None):
    made = ET.SubElement(parent, tag)
    if text is not None:
        made.text = text
    return made


def _extra(parent, pieces):
    for piece in pieces:
        try:
            parent.append(ET.fromstring(piece))
        except ET.ParseError:
            continue


def write_preset(preset):
    """The preset as the file VehicleRaid reads, the way its own Export as Patch XML lays it out."""
    root = ET.Element(PRESET["root"], {"formatVersion": PRESET["formatVersion"]})
    settings = _sub(root, "Settings")
    configs = _sub(settings, "factionConfigs")
    for faction in preset["factions"]:
        li = _sub(configs, "li")
        _sub(li, "factionDefName", faction["faction"])
        for name, _, tag, prefix in LISTS:
            budget = faction["budgets"].get(name)
            if prefix and budget:
                _sub(li, f"{prefix}Budget", str(budget["points"]))
                _sub(li, f"{prefix}UseManualBudget", _write_value("bool", budget["manual"]))
            entries = faction["lists"].get(name)
            if not entries:
                continue
            holder = _sub(li, tag)
            for entry in entries:
                e = _sub(holder, "li")
                for field, kind, _ in FIELDS + (AIR_FIELDS if name == "raids" else ()):
                    _sub(e, field, _write_value(kind, entry[field]))
                if entry["loadouts"]:
                    loadouts = _sub(e, "upgradeLoadouts")
                    for keys in entry["loadouts"]:
                        keys_at = _sub(_sub(loadouts, "li"), "nodeKeys")
                        for key in keys:
                            _sub(keys_at, "li", key)
                _extra(e, entry.get("extra") or [])
        _extra(li, faction.get("extra") or [])
    _extra(settings, preset.get("extra") or [])
    ET.indent(root)
    head = ('<?xml version="1.0" encoding="utf-8"?>\n<!-- VehicleRaid Framework lists, made with D\'thorga VehicleRaid Lists. They only add: '
            "nothing set in VehicleRaid's window changes. -->\n")
    return head + ET.tostring(root, encoding="unicode") + "\n"


# ---- repositories ----

def repository(told, name):
    for one in told.get("repositories") or []:
        if one.get("name") == name:
            return Path(one["path"])
    raise Stop(f"No repository called {name!r} is allowed.")


def presets_in(told):
    """Every NaturalRaidPresets/*.xml in the allowed repositories, read."""
    found = []
    for one in told.get("repositories") or []:
        root = Path(one.get("path") or "")
        if not root.is_dir():
            continue
        for folder, dirs, files in os.walk(root):
            dirs[:] = [d for d in dirs if d not in SKIP_FOLDERS and not d.startswith(".")]
            if Path(folder).name != FOLDER:
                continue
            for file in sorted(f for f in files if f.lower().endswith(".xml")):
                path = Path(folder, file)
                relative = path.relative_to(root).as_posix()
                try:
                    preset, wrong = read_preset(path.read_text(encoding="utf-8-sig")), None
                except (Stop, OSError, UnicodeDecodeError) as why:
                    preset, wrong = None, str(why)
                found.append({"repository": one["name"], "path": relative, "preset": preset, "wrong": wrong})
                if len(found) >= MAX_PRESET_FILES:
                    return found
    return found


def checked_path(path):
    """A repository path the Companion will put a file at, ending in NaturalRaidPresets/<name>.xml. Raises Stop."""
    parts = str(path or "").replace("\\", "/").strip("/").split("/")
    if len(parts) < 2 or len(parts) > MAX_DEPTH or not all(PATH_PART.match(p) for p in parts):
        raise Stop("The path must be plain letters, digits, dots, dashes and underscores, folders split by /, with no spaces.")
    if parts[-2] != FOLDER or not parts[-1].lower().endswith(".xml"):
        raise Stop(f"VehicleRaid only reads files in a folder called {FOLDER}: end the path with {FOLDER}/<name>.xml.")
    return "/".join(parts)


# ---- reports ----

def look(told, _asked):
    """What the page builds from: factions, vehicles with their trees, and the presets in your repositories."""
    offered = catalogue(told)
    presets = presets_in(told)
    report = Report("VehicleRaid lists")
    with_trees = sum(1 for v in offered["vehicles"] if v["nodes"])
    report.lines.append(f"{len(offered['factions'])} factions and {len(offered['vehicles'])} vehicles, {with_trees} with an "
                        f"upgrade tree; {len(presets)} preset file(s) in your repositories.")
    if presets:
        report.section("Preset files", Table(["Repository", "Path"], [[p["repository"], p["path"]] for p in presets]))
    return report, {**offered, "presets": presets,
                    "repositories": [one["name"] for one in told.get("repositories") or []],
                    "lists": [{"name": n, "title": t, "budget": bool(p)} for n, t, _, p in LISTS]}


def preview(told, asked):
    """The file a preset makes, with prerequisites added and what looks wrong named."""
    preset = tidy_preset((asked or {}).get("preset"))
    kinds = {e["vehicleKindDefName"] for f in preset["factions"] for es in f["lists"].values() for e in es}
    preset, added, problems = check(preset, catalogue(told, kinds))
    report = Report("VehicleRaid preset")
    report.lines += problems or ["Nothing looks wrong."]
    return report, {"preset": preset, "xml": write_preset(preset), "added": added, "problems": problems}


def read(told, asked):
    """One preset file of an allowed repository, read to edit it."""
    asked = asked or {}
    root = repository(told, asked.get("repository"))
    path = root / checked_path(asked.get("path"))
    try:
        preset = read_preset(path.read_text(encoding="utf-8-sig"))
    except OSError as why:
        raise Stop(f"Can't read it: {why}") from None
    return Report("Preset read"), {"preset": preset}


# ---- the job ----

def plan_export(told, asked):
    """One file, at the path asked, in the repository asked."""
    asked = asked or {}
    name = asked.get("repository")
    root = repository(told, name)
    path = checked_path(asked.get("path"))
    _, data = preview(told, asked)
    count = sum(len(es) for f in data["preset"]["factions"] for es in f["lists"].values())
    does = [f"Write {path} in {name}: {len(data['preset']['factions'])} faction(s), {count} vehicle entr{'y' if count == 1 else 'ies'}."]
    if (root / path).is_file():
        does.append("It replaces the file there now; the Companion keeps what it replaced. Comments in it are not kept.")
    does += [f"Added: {line}" for line in data["added"][:15]]
    does += [f"Looks wrong (written as asked): {line}" for line in data["problems"][:15]]
    does.append("VehicleRaid reads it at the next start, with \"Auto-load mod presets on startup\" on. Its lists only add.")
    plan = {"does": does[:40], "minutes": 1, "files": [{"repository": name, "path": path}],
            "own": {"repository": name, "path": path, "xml": data["xml"]}}
    return Report("A plan to export the preset"), {"plan": plan}


def do_export(_told, job):
    own = job["plan"]["own"]
    target = Path(job["out"], own["repository"], *checked_path(own["path"]).split("/"))
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(own["xml"], encoding="utf-8", newline="\n")
    return Report("Exported"), {"said": [f"Wrote {own['path']} in {own['repository']}."]}


REPORTS = {"look": look, "preview": preview, "read": read}
JOBS = {"export": (plan_export, do_export)}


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
    print(envelope_text("lists", report, data=data))


if __name__ == "__main__":
    main()
