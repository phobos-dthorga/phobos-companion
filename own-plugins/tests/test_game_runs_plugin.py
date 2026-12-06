"""D'thorga Game Runs against a small repository with a screens run already taken: looking, pictures, Home, and the two jobs."""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "external" / "phobos-modkit" / "python"))
from phobos_modkit import game_runs, game_screens  # noqa: E402

PLUGIN = ROOT / "own-plugins" / "game-runs"
spec = importlib.util.spec_from_file_location("runs", PLUGIN / "tools" / "runs.py")
runs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runs)

# A one-pixel PNG, red, then blue: enough for the tool kit to compare.
RED = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415478da63f8cfc000000301"
                    "0100c9fe92ef0000000049454e44ae426082")
BLUE = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415478da636060f80f0001"
                     "0301007c8cc2290000000049454e44ae426082")


class FakeGame:
    name, game, processes = "Some Game", "somegame", ()

    def program(self):
        return Path("SomeGame.exe")

    def game_build(self):
        return "1"


def git(root, *arguments):
    subprocess.run(["git", "-C", str(root), "-c", "core.fsmonitor=false", "-c", "user.name=t", "-c", "user.email=t@example.com",
                    *arguments], check=True, capture_output=True)


class GameRunsPluginTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name).resolve()
        self.repository = self.root / "first-mods"
        (self.repository / "config").mkdir(parents=True)
        (self.repository / "src").mkdir()
        (self.repository / "src" / "Mail.cs").write_text("class Mail {}\n", encoding="utf-8")
        config = {"game": "somegame", "argument": "-run={kind}:{folder}", "kinds": [
            {"name": "startup"},
            {"name": "screens", "mods": ["all"], "save": True, "screens": [
                {"key": "mail", "title": "Mail", "open": "Mail", "code": ["src/Mail*.cs"], "docs": "docs/images/mail.png"},
                {"key": "album", "title": "Album", "open": "Album"}]}]}
        (self.repository / "config" / "game-runs.json").write_text(json.dumps(config), encoding="utf-8")
        git(self.repository, "init", "-q")
        git(self.repository, "add", ".")
        git(self.repository, "commit", "-qm", "start")
        patched = mock.patch.dict(os.environ, {"PHOBOS_MODKIT_CACHE": str(self.root / "cache")})
        patched.start()
        self.addCleanup(patched.stop)
        for name, value in (("_adapter", lambda game, environ=None: (FakeGame(), Path("SomeGame.exe"))),
                            ("installed_now", lambda root, environ=None: {})):
            patcher = mock.patch.object(game_runs, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.told = {"repositories": [{"name": "first-mods", "path": str(self.repository)}, {"name": "other", "path": str(self.root)}],
                     "folder": str(self.root / "own")}
        self.run_with(RED)

    def run_with(self, picture):
        """Writes a screens run's result as the tool kit keeps it: the mail screen taken, the album passed over."""
        place = game_runs.folder_of(self.repository, "screens", "all")
        (place / "pictures").mkdir(parents=True, exist_ok=True)
        (place / "pictures" / "mail.png").write_bytes(picture)
        result = {"kind": "screens", "mods": "all", "finished": "2026-12-06T10:00:00+00:00", "findings": [], "otherErrors": 0,
                  "gameBuild": "1", "installed": {}, "screens": {"told": True, "save": "DthorgaRun", "loaded": True, "taken": ["mail"],
                                                                 "passed": [{"key": "album", "why": "nothing on the save matches"}]}}
        (place / "result.json").write_text(json.dumps(result), encoding="utf-8")

    def ask(self, report, said=None):
        return runs.REPORTS[report](self.told, said)[1]

    def job(self, name, said):
        plan_of, do = runs.JOBS[name]
        plan = plan_of(self.told, said)[1]["plan"]
        out = self.root / "out"
        out.mkdir(exist_ok=True)
        return plan, do(self.told, {"plan": plan, "out": str(out)})[1]

    def test_it_looks_only_at_repositories_that_list_game_runs(self):
        found = self.ask("look")["repositories"]
        self.assertEqual([one["name"] for one in found], ["first-mods"])
        screens = {s["key"]: s for s in found[0]["kinds"][0]["screens"]}
        self.assertEqual(screens["mail"]["state"], game_screens.NEW)
        self.assertEqual(screens["album"]["state"], game_screens.PASSED)
        self.assertTrue(self.ask("picture", {"repository": "first-mods", "kind": "screens", "key": "mail"})["shown"].startswith(
            "data:image/png;base64,"))
        self.assertIsNone(self.ask("picture", {"repository": "first-mods", "kind": "screens", "key": "mail", "which": "accepted"})["shown"])
        with self.assertRaises(runs.Stop):
            self.ask("picture", {"repository": "other", "kind": "screens", "key": "mail"})

    def test_accepting_then_a_change_with_no_change_to_its_code_shows_on_home(self):
        plan, said = self.job("review", {"repository": "first-mods", "kind": "screens", "accept": ["mail", "album", "nothing"]})
        self.assertEqual(plan["own"]["accept"], ["mail"])
        self.assertIn("Accepted 1 picture.", said["said"])
        self.assertEqual(self.ask("home")["home"], [])
        self.run_with(BLUE)
        notes = self.ask("home")["home"]
        self.assertEqual(len(notes), 1)
        self.assertIn("no change to its code", notes[0]["title"])

    def test_a_flag_is_kept_and_publishing_puts_accepted_pictures_in_the_docs(self):
        self.job("review", {"repository": "first-mods", "kind": "screens", "flags": [{"key": "mail", "words": "cut off"}]})
        mail = {s["key"]: s for s in self.ask("look")["repositories"][0]["kinds"][0]["screens"]}["mail"]
        self.assertEqual(mail["flag"]["words"], "cut off")
        with self.assertRaisesRegex(runs.Stop, "already in your docs"):
            runs.plan_publish(self.told, {"repository": "first-mods", "kind": "screens"})
        self.job("review", {"repository": "first-mods", "kind": "screens", "accept": ["mail"]})
        plan, _ = self.job("publish", {"repository": "first-mods", "kind": "screens"})
        self.assertEqual(plan["files"], [{"repository": "first-mods", "path": "docs/images/mail.png"}])
        self.assertEqual((self.root / "out" / "first-mods" / "docs" / "images" / "mail.png").read_bytes(), RED)
        self.assertFalse((self.repository / "docs").exists())

    def test_nothing_chosen_is_refused(self):
        with self.assertRaisesRegex(runs.Stop, "Choose a screen"):
            runs.plan_review(self.told, {"repository": "first-mods", "kind": "screens"})


if __name__ == "__main__":
    unittest.main()
