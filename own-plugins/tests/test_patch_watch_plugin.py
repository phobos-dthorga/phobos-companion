"""D'thorga Patch Watch against the tool kit's made-up RimWorld install: looking, and Home."""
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

PLUGIN = ROOT / "own-plugins" / "patch-watch"
spec = importlib.util.spec_from_file_location("watch", PLUGIN / "tools" / "watch.py")
watch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(watch)


def one(**more):
    row = {"id": "market-flag", "game": "rimworld", "mod": "example.market", "name": "Market", "ours": "src/Guard.cs",
           "waitsFor": "A flag to keep ours out", "checked": "2999-01-01", "signs": [{"kind": "text", "contains": "keepOut"}]}
    row.update(more)
    return row


class PatchWatchPluginTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        self.game = FakeRimWorld(root, ["Ludeon.RimWorld", "example.market"])
        patcher = mock.patch.dict("os.environ", self.game.environ(folder.name))
        patcher.start()
        self.addCleanup(patcher.stop)
        self.repo = root / "mods-repo"
        (self.repo / "config").mkdir(parents=True)
        self.told = {"repositories": [{"name": "mods-repo", "path": str(self.repo)},
                                      {"name": "empty", "path": str(root / "empty")}]}

    def write(self, *watches):
        (self.repo / "config" / "patch-watch.json").write_text(json.dumps({"schemaVersion": 1, "watches": list(watches)}),
                                                              encoding="utf-8")

    def test_look_lists_each_repositorys_watches(self):
        self.write(one())
        _, data = watch.look(self.told, None)
        self.assertEqual([r["name"] for r in data["repositories"]], ["mods-repo", "empty"])
        self.assertEqual(data["repositories"][0]["watches"][0]["state"], "waiting")
        self.assertEqual(data["repositories"][1]["watches"], [])

    def test_home_says_when_a_sign_appeared(self):
        self.write(one())
        self.assertEqual(watch.home(self.told, None)[1]["home"], [])
        defs = self.game.workshop / "1000000001" / "Defs"
        defs.mkdir(exist_ok=True)
        (defs / "Flags.xml").write_text("<Defs><keepOut /></Defs>", encoding="utf-8")
        notes = watch.home(self.told, None)[1]["home"]
        self.assertEqual(len(notes), 1)
        self.assertIn("may now do", notes[0]["title"])

    def test_mark_as_read_plans_one_file_and_the_watch_waits_again(self):
        self.write(one(checked="2000-01-01"))
        defs = self.game.workshop / "1000000001" / "Defs"
        defs.mkdir(exist_ok=True)
        (defs / "Flags.xml").write_text("<Defs><keepOut /></Defs>", encoding="utf-8")
        _, data = watch.plan_mark(self.told, {"repository": "mods-repo", "id": "market-flag"})
        plan = data["plan"]
        self.assertEqual(plan["files"], [{"repository": "mods-repo", "path": "config/patch-watch.json"}])
        with tempfile.TemporaryDirectory() as out:
            watch.do_mark(self.told, {"plan": plan, "out": out})
            written = Path(out, "mods-repo", "config", "patch-watch.json").read_text(encoding="utf-8")
        (self.repo / "config" / "patch-watch.json").write_text(written, encoding="utf-8")
        self.assertEqual(watch.look(self.told, None)[1]["repositories"][0]["watches"][0]["state"], "waiting")
        for asked in ({"repository": "nowhere", "id": "market-flag"}, {"repository": "mods-repo", "id": "nobody"}):
            with self.subTest(asked=asked), self.assertRaises(watch.Stop):
                watch.plan_mark(self.told, asked)

    def test_a_bad_list_is_said_and_the_others_still_read(self):
        (self.repo / "config" / "patch-watch.json").write_text("{not json", encoding="utf-8")
        _, data = watch.look(self.told, None)
        self.assertIn("can't be read", data["repositories"][0]["wrong"])


if __name__ == "__main__":
    unittest.main()
