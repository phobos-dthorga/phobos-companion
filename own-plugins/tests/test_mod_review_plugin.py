"""D'thorga Mod Review against the tool kit's made-up RimWorld install: looking, Home, and the Accept job."""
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

PLUGIN = ROOT / "own-plugins" / "mod-review"
spec = importlib.util.spec_from_file_location("review", PLUGIN / "tools" / "review.py")
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)


class ModReviewPluginTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        game = FakeRimWorld(root, ["Ludeon.RimWorld", "example.market", "example.hostel"])
        patcher = mock.patch.dict("os.environ", game.environ(folder.name))
        patcher.start()
        self.addCleanup(patcher.stop)
        repository = root / "mods-repo"
        (repository / "config").mkdir(parents=True)
        (repository / "config" / "mod-review.json").write_text(json.dumps({"ourPrefixes": ["example.local"]}), encoding="utf-8")
        self.told = {"games": [{"id": "rimworld", "name": "RimWorld"}, {"id": "nothing", "name": "Not a game"}],
                     "repositories": [{"name": "mods-repo", "path": str(repository), "game": "rimworld"}]}

    def test_look_reviews_each_readable_game_and_lists_ours_apart(self):
        _, data = review.look(self.told, None)
        self.assertEqual([g["game"] for g in data["games"]], ["rimworld"])
        one = data["games"][0]
        self.assertIn("example.rival", [c["id"] for c in one["changes"]])
        self.assertEqual([o["id"] for o in one["ours"]], ["example.local"])

    def test_look_reads_defs_with_the_repository_that_names_topics(self):
        self.assertIsNone(review.repository(self.told))          # prefixes alone give no tie-in hints
        path = Path(self.told["repositories"][0]["path"], "config", "mod-review.json")
        path.write_text(json.dumps({"ourPrefixes": ["example.local"], "topics": {"aircraft": {"words": ["Lamp"]}}}),
                        encoding="utf-8")
        self.assertEqual(review.repository(self.told), self.told["repositories"][0]["path"])
        _, data = review.look(self.told, None)
        rival = next(c for c in data["games"][0]["changes"] if c["id"] == "example.rival")
        self.assertEqual(rival["defs"]["defs"], 0)
        self.assertEqual(rival["defs"]["topics"], [])

    def test_home_says_how_many_wait(self):
        _, data = review.home(self.told, None)
        self.assertEqual(len(data["home"]), 1)
        self.assertIn("to review since", data["home"][0]["title"])

    def test_accept_is_planned_whole_then_moves_the_baseline(self):
        _, planned = review.plan_accept(self.told, {"game": "RimWorld"})
        self.assertTrue(any("nothing in the game" in line for line in planned["plan"]["does"]))
        _, done = review.do_accept(self.told, {"plan": planned["plan"]})
        self.assertTrue(done["said"])
        _, data = review.look(self.told, {"game": "rimworld"})
        self.assertEqual([c for c in data["games"][0]["changes"] if c["kind"] != "removed"], [])

    def test_a_game_not_allowed_is_refused(self):
        with self.assertRaises(review.Stop):
            review.plan_accept(self.told, {"game": "Kenshi"})


if __name__ == "__main__":
    unittest.main()
