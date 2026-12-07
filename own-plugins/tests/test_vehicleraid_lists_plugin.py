"""D'thorga VehicleRaid Lists against the tool kit's made-up RimWorld install, with a faction, vehicles and an upgrade tree added."""
import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "external" / "phobos-modkit"
sys.path.insert(0, str(KIT / "python"))
sys.path.insert(0, str(KIT / "tests"))
from test_mod_list import FakeRimWorld  # noqa: E402  (the kit's own made-up install)

PLUGIN = ROOT / "own-plugins" / "vehicleraid-lists"
spec = importlib.util.spec_from_file_location("lists", PLUGIN / "tools" / "lists.py")
lists = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lists)

DEFS = """<?xml version="1.0" encoding="utf-8"?>
<Defs>
  <FactionDef><defName>Pirate</defName><label>pirate gang</label></FactionDef>
  <FactionDef><defName>PlayerColony</defName><label>colony</label><isPlayer>true</isPlayer></FactionDef>
  <Vehicles.VehicleDef Name="TruckBase" Abstract="True">
    <comps><li Class="Vehicles.CompProperties_UpgradeTree"><def>Truck_Tree</def></li></comps>
  </Vehicles.VehicleDef>
  <Vehicles.VehicleDef ParentName="TruckBase"><defName>Truck</defName><label>truck</label></Vehicles.VehicleDef>
  <Vehicles.VehicleDef><defName>Buggy</defName><label>buggy</label><kindDef>Buggy_Kind</kindDef></Vehicles.VehicleDef>
  <Vehicles.UpgradeTreeDef>
    <defName>Truck_Tree</defName>
    <nodes>
      <li><key>Ring</key><label>gun ring</label></li>
      <li><key>RingGun</key><label>ring gun</label><prerequisiteNodes><li>Ring</li></prerequisiteNodes></li>
      <li><key>Station</key><label>weapon station</label><disableIfUpgradeNodesEnabled><li>Ring</li></disableIfUpgradeNodesEnabled></li>
    </nodes>
  </Vehicles.UpgradeTreeDef>
</Defs>
"""


def entry(kind, loadouts, **more):
    return {"vehicleKindDefName": kind, "enabled": True, "combatPowerOverride": 250, "minRaidPoints": 800, "maxRaidPoints": 0,
            "fuelPercent": 60, "loadouts": loadouts, **more}


class VehicleRaidListsTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        game = FakeRimWorld(root, ["Ludeon.RimWorld", "example.market", "example.hostel"])
        defs = game.workshop / "1000000001" / "Defs"
        defs.mkdir(parents=True)
        (defs / "Trucks.xml").write_text(DEFS, encoding="utf-8")
        patcher = mock.patch.dict("os.environ", game.environ(folder.name))
        patcher.start()
        self.addCleanup(patcher.stop)
        self.repo = root / "mods-repo"
        self.told = {"games": [{"id": "rimworld", "name": "RimWorld"}],
                     "repositories": [{"name": "mods-repo", "path": str(self.repo), "game": "rimworld"}]}

    def preset(self):
        return {"factions": [{"faction": "Pirate", "budgets": {"settlements": {"points": 600, "manual": True}},
                              "lists": {"raids": [entry("Truck_PawnKind", [["RingGun"], ["Station"]], helicopterMode=False,
                                                        airVehicleType="Helicopter")],
                                        "settlements": [entry("Buggy_Kind", [])]}}]}

    def test_look_offers_factions_vehicles_and_trees(self):
        _, data = lists.look(self.told, None)
        self.assertEqual([f["def"] for f in data["factions"]], ["Pirate"])     # the player's own is left out
        vehicles = {v["def"]: v for v in data["vehicles"]}
        self.assertEqual(vehicles["Truck"]["kind"], "Truck_PawnKind")
        self.assertEqual(vehicles["Buggy"]["kind"], "Buggy_Kind")
        self.assertEqual([n["key"] for n in vehicles["Truck"]["nodes"]], ["Ring", "RingGun", "Station"])   # through its parent
        self.assertEqual(vehicles["Truck"]["nodes"][1]["needs"], ["Ring"])

    def test_preview_adds_prerequisites_first_and_names_clashes(self):
        preset = self.preset()
        preset["factions"][0]["lists"]["raids"][0]["loadouts"].append(["Station", "RingGun"])
        _, data = lists.preview(self.told, {"preset": preset})
        loadouts = data["preset"]["factions"][0]["lists"]["raids"][0]["loadouts"]
        self.assertEqual(loadouts[0], ["Ring", "RingGun"])
        self.assertTrue(any("Ring added" in line for line in data["added"]))
        self.assertTrue(any("Ring and Station can't both" in p for p in data["problems"]))
        self.assertIn("<settlementBudget>600</settlementBudget>", data["xml"])

    def test_unknown_names_are_problems_and_bad_names_are_refused(self):
        preset = self.preset()
        preset["factions"][0]["faction"] = "Nobody"
        _, data = lists.preview(self.told, {"preset": preset})
        self.assertTrue(any("no such faction" in p for p in data["problems"]))
        preset["factions"][0]["faction"] = "<script>"
        with self.assertRaises(lists.Stop):
            lists.preview(self.told, {"preset": preset})

    def test_a_written_file_reads_back_the_same_keeping_what_it_does_not_know(self):
        _, data = lists.preview(self.told, {"preset": self.preset()})
        text = data["xml"].replace("<fuelPercent>60</fuelPercent>", "<fuelPercent>60</fuelPercent><someLaterField>3</someLaterField>", 1)
        again = lists.read_preset(text)
        self.assertEqual(again["factions"][0]["lists"]["raids"][0]["loadouts"], [["Ring", "RingGun"], ["Station"]])
        self.assertEqual(again["factions"][0]["budgets"]["settlements"], {"points": 600, "manual": True})
        self.assertIn("someLaterField", lists.write_preset(again))

    def test_node_keys_may_hold_spaces(self):
        preset = self.preset()
        preset["factions"][0]["lists"]["raids"][0]["loadouts"] = [["CROWS M2HB"]]
        _, data = lists.preview(self.told, {"preset": preset})
        self.assertIn("<li>CROWS M2HB</li>", data["xml"])
        preset["factions"][0]["lists"]["raids"][0]["loadouts"] = [["two\nlines"]]
        with self.assertRaises(lists.Stop):
            lists.preview(self.told, {"preset": preset})

    def test_export_is_planned_whole_then_writes_only_into_out(self):
        path = "Mine/NaturalRaidPresets/Pirates.xml"
        _, planned = lists.plan_export(self.told, {"repository": "mods-repo", "path": path, "preset": self.preset()})
        self.assertEqual(planned["plan"]["files"], [{"repository": "mods-repo", "path": path}])
        out = Path(self.repo.parent, "out")
        _, done = lists.do_export(self.told, {"plan": planned["plan"], "out": str(out)})
        written = out / "mods-repo" / path
        self.assertTrue(written.is_file() and done["said"])
        self.assertFalse((self.repo / path).exists())
        (self.repo / path).parent.mkdir(parents=True)
        (self.repo / path).write_text(written.read_text(encoding="utf-8"), encoding="utf-8")
        _, data = lists.look(self.told, None)
        self.assertEqual([(p["repository"], p["path"]) for p in data["presets"]], [("mods-repo", path)])
        _, read = lists.read(self.told, {"repository": "mods-repo", "path": path})
        self.assertEqual(read["preset"]["factions"][0]["faction"], "Pirate")

    def test_paths_outside_a_presets_folder_and_other_repositories_are_refused(self):
        for path in ("Mine/Pirates.xml", "../x/NaturalRaidPresets/a.xml", "a b/NaturalRaidPresets/a.xml", ".git/NaturalRaidPresets/a.xml"):
            with self.assertRaises(lists.Stop):
                lists.checked_path(path)
        with self.assertRaises(lists.Stop):
            lists.plan_export(self.told, {"repository": "elsewhere", "path": "NaturalRaidPresets/a.xml", "preset": self.preset()})

    def test_without_rimworld_allowed_it_says_so(self):
        with self.assertRaises(lists.Stop):
            lists.look({"games": [], "repositories": []}, None)


if __name__ == "__main__":
    unittest.main()
