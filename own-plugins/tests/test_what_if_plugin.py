"""D'thorga What If against a made-up repository whose replay programs are small Python stand-ins: which repositories are offered,
the figures, reading the past, two runs side by side, and keeping a figure."""
import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "external" / "phobos-modkit" / "python"))

PLUGIN = ROOT / "own-plugins" / "what-if"
spec = importlib.util.spec_from_file_location("whatif", PLUGIN / "tools" / "whatif.py")
whatif = importlib.util.module_from_spec(spec)
spec.loader.exec_module(whatif)

INPUTS = """import json
print(json.dumps({"facts": [["Save", "Made up"]], "periods": ["Jan", "Feb", "Mar"],
                  "places": [{"key": "a", "name": "Attic lamp", "group": "Attic", "measures": {}},
                             {"key": "b", "name": "Hall lamp", "group": "Hall", "measures": {}}]}))
"""
# Lamp b is Dim in February once dim is at least 2.
RUNNER = """import json, sys
asked = json.load(sys.stdin)
dim = asked["figures"].get("dim", 1)
n = len(asked["inputs"]["periods"])
def place(key, states):
    return {"key": key, "values": [10] * n, "trends": [10] * n, "states": states}
places = [place("a", [0] * n), place("b", [0, 2 if dim >= 2 else 0, 0][:n])] if n else []
print(json.dumps({"states": ["Lit", "Bright", "Dim"], "figures": {"dim": dim}, "defaults": {"dim": 1}, "places": places,
                  "groups": [], "whole": {"values": [20] * n, "trends": [20] * n, "states": [0] * n}}))
"""
OWN = """import json, sys
from pathlib import Path
asked = json.load(sys.stdin)
path = Path("own/lamps.json")
figures = json.loads(path.read_text()) if path.is_file() else {}
figures.update(asked["figures"])
for name in asked["remove"]:
    figures.pop(name, None)
print(json.dumps({"path": "own/lamps.json", "figures": figures, "text": json.dumps(figures)}))
"""


class WhatIfPluginTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        base = Path(folder.name)
        self.repo = base / "lamps-repo"
        (self.repo / "config").mkdir(parents=True)
        for name, text in (("inputs.py", INPUTS), ("runner.py", RUNNER), ("own.py", OWN)):
            (self.repo / name).write_text(text, encoding="utf-8")
        (self.repo / "config" / "replays.json").write_text(json.dumps({"replays": [{
            "name": "lamps", "title": "lamps over a year", "inputs": ["{python}", "inputs.py"], "runner": ["{python}", "runner.py"],
            "own": ["{python}", "own.py"], "place": "lamp", "period": "month",
            "figures": [{"name": "dim", "label": "Dimness", "about": "How dim.", "steps": [1, 2, 3]}]}]}), encoding="utf-8")
        plain = base / "plain-repo"
        plain.mkdir()
        self.mine = base / "own-folder"
        self.told = {"folder": str(self.mine), "repositories": [{"name": "lamps-repo", "path": str(self.repo)},
                                                                {"name": "plain-repo", "path": str(plain)}]}
        self.asked = {"repository": "lamps-repo", "replay": "lamps"}

    def test_only_a_repository_offering_a_replay_is_shown(self):
        _, data = whatif.look(self.told, None)
        self.assertEqual([r["name"] for r in data["repositories"]], ["lamps-repo"])
        replay = data["repositories"][0]["replays"][0]
        self.assertEqual((replay["name"], replay["offered"], replay["keeps"], replay["history"]), ("lamps", 1, True, None))

    def test_figures_come_with_their_steps_and_the_rule_s_own(self):
        _, data = whatif.figures(self.told, self.asked)
        row = data["figures"][0]
        self.assertEqual((row["name"], row["default"], row["own"], row["steps"]), ("dim", 1.0, None, [1.0, 2.0, 3.0]))

    def test_the_past_is_read_once_then_two_runs_are_compared(self):
        with self.assertRaises(whatif.Stop):
            whatif.compare(self.told, {**self.asked, "set": {"dim": 2}})
        _, read = whatif.read(self.told, self.asked)
        self.assertEqual((read["history"]["places"], read["history"]["periods"]), (2, 3))
        self.assertEqual(whatif.look(self.told, None)[1]["repositories"][0]["replays"][0]["history"]["first"], "Jan")
        _, data = whatif.compare(self.told, {**self.asked, "set": {"dim": 2}})
        self.assertEqual(data["turnedPlaces"], 1)
        self.assertEqual(data["periods"][1]["turned"][0]["name"], "Hall lamp")
        self.assertEqual((data["periods"][1]["kept"], data["periods"][1]["changed"]), ([2, 0, 0], [1, 0, 1]))
        self.assertEqual(data["words"]["place"], "lamp")
        self.assertEqual(len(data["wholeKept"]["values"]), 3)

    def test_keeping_a_figure_plans_the_repository_s_own_file_and_warns_past_the_range(self):
        _, data = whatif.plan_keep(self.told, {**self.asked, "set": {"dim": 5}})
        plan = data["plan"]
        self.assertEqual(plan["files"], [{"repository": "lamps-repo", "path": "own/lamps.json"}])
        self.assertTrue(any("outside the range" in line for line in plan["does"]))
        out = Path(self.mine) / "out"
        whatif.do_keep(self.told, {"plan": plan, "out": str(out)})
        self.assertEqual(json.loads((out / "lamps-repo" / "own" / "lamps.json").read_text(encoding="utf-8")), {"dim": 5.0})
        self.assertFalse((self.repo / "own").exists())

    def test_what_the_page_sends_is_checked(self):
        for wrong in ({**self.asked, "repository": "elsewhere"}, {**self.asked, "replay": "none"}):
            with self.assertRaises(whatif.Stop):
                whatif.figures(self.told, wrong)
        for figures in ({"a/b": 1}, {"dim": "x"}, {"dim": True}):
            with self.assertRaises(whatif.Stop):
                whatif.plan_keep(self.told, {**self.asked, "set": figures})
        with self.assertRaises(whatif.Stop):
            whatif.plan_keep(self.told, {**self.asked, "set": {"nope": 1}})
        with self.assertRaises(whatif.Stop):
            whatif.plan_keep(self.told, self.asked)


if __name__ == "__main__":
    unittest.main()
