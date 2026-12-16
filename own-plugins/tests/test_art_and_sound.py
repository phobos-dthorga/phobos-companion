"""D'thorga Art and Sound against the smallest repository that says how its art is made: from asking to the file in the mod, and again."""
import importlib.util
import os
import shutil
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "external" / "phobos-modkit" / "python"))
from phobos_modkit import picks  # noqa: E402
from phobos_modkit.plugins import cli  # noqa: E402

PLUGIN = ROOT / "own-plugins" / "art-and-sound"
EXAMPLE = ROOT / "examples" / "repository-with-art"
spec = importlib.util.spec_from_file_location("art", PLUGIN / "tools" / "art.py")
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)


class ArtAndSoundTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name).resolve()
        self.repository = self.root / "first-mods"
        shutil.copytree(EXAMPLE, self.repository, ignore=shutil.ignore_patterns("__pycache__"))
        patched = mock.patch.dict(os.environ, {"PHOBOS_PICKS": str(self.root / "answers"), "PHOBOS_SETTINGS": str(self.root / "settings.json")})
        patched.start()
        self.addCleanup(patched.stop)
        self.told = {"repositories": [{"name": "first-mods", "path": str(self.repository)}, {"name": "other", "path": str(self.root)}],
                     "folder": str(self.root / "own")}
        self.now = datetime(2026, 12, 4, 12, tzinfo=timezone.utc)

    def later(self):
        self.now += timedelta(minutes=1)
        return self.now

    def pick(self, chosen, words):
        picks.answer(self.repository, "kettle", chosen, words, now=self.later())

    def ask(self, report, said=None):
        return art.REPORTS[report](self.told, said)[1]

    def allowed(self):
        self.ask("allow", {"repository": "first-mods", "program": "tools/art.py"})
        return self.ask("bench")["repositories"][0]

    def plan(self, job, said):
        return art.JOBS[job][0](self.told, said)[1]["plan"]

    def do(self, job, plan, answers=()):
        """Does what the Companion would: the planned files that were made go in their places, and the picks are offered."""
        out = Path(tempfile.mkdtemp(dir=self.root))
        done = art.JOBS[job][1](self.told, {"plan": plan, "out": str(out), "answers": list(answers)})[1]
        made = {file.relative_to(out / "first-mods").as_posix(): file for file in out.rglob("*") if file.is_file()}
        self.assertEqual(sorted(made), sorted(file["path"] for file in plan["files"]), "what was planned, no more and no less")
        for path, file in made.items():
            target = self.repository / path
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(file, target)
        for pick in done.get("picks", []):
            title = next(one["title"] for one in plan["picks"] if one["id"] == pick["id"])
            own = [{**one, "path": str(Path(self.told["folder"], one["own"]))} for one in pick["tries"]]
            tries = [{key: value for key, value in one.items() if key not in ("own", "also")} for one in own]
            picks.offer(self.repository, {**{key: value for key, value in pick.items() if key != "repository"}, "title": title, "tries": tries}, now=self.later())
        return done

    def drawn(self, count, start=0):
        files = [self.root / f"answer-{start + number}.png" for number in range(count)]
        for file in files:
            file.write_bytes(file.name.encode())
        return [{"id": "picture", "try": number, "path": str(file)} for number, file in enumerate(files, 1)]

    def waiting(self):
        one = self.allowed()["waiting"][0]
        return {key: one[key] for key in ("key", "title", "kind", "with", "prompt", "quality", "go_by", "tries", "seconds")}

    def test_a_repositorys_program_runs_only_once_that_one_is_allowed(self):
        one = self.ask("bench")["repositories"]
        self.assertEqual([(found["name"], found["allowed"]) for found in one], [("first-mods", False)])
        with self.assertRaises(art.Stop):
            self.plan("make", {"repository": "first-mods", "ask": {"kind": "picture"}})
        with self.assertRaises(art.Stop):
            self.ask("allow", {"repository": "first-mods", "program": "tools/other.py"})
        one = self.allowed()
        self.assertEqual((one["allowed"], one["wrong"], [found["title"] for found in one["waiting"]]), (True, "", ["The kettle"]))
        # Another program in its place is another question.
        shutil.copyfile(self.repository / "tools/art.py", self.repository / "tools/other.py")
        config = self.repository / "config/art.json"
        config.write_text(config.read_text(encoding="utf-8").replace("tools/art.py", "tools/other.py"), encoding="utf-8")
        self.assertFalse(self.ask("bench")["repositories"][0]["allowed"])

    def test_one_left_waiting_is_made_picked_and_put_in(self):
        plan = self.plan("make", {"repository": "first-mods", "ask": self.waiting()})
        request = plan["requests"][0]
        self.assertEqual((request["with"], request["tries"], request["go_by"]), ("openai/gpt-image-2.6-sunburst", 2, []))
        self.assertIn("copper kettle", request["prompt"])
        self.do("make", plan, self.drawn(2))
        one = self.ask("bench")
        self.assertEqual((one["repositories"][0]["waiting"], [made["title"] for made in one["made"]]), ([], ["The kettle"]))
        self.assertEqual(self.ask("ready")["home"], [], "nothing is picked yet")

        self.pick("2", "The rounder one.")
        ready = self.ask("bench")["repositories"][0]["ready"]
        self.assertEqual([(found["title"], found["can"], found["goes"], found["words"]) for found in ready],
                         [("The kettle", True, "mods/kettle/textures/Kettle.png", "The rounder one.")])
        note = self.ask("ready")["home"][0]
        self.assertEqual((note["page"], note["text"]), ("bench", "first-mods: The kettle"))

        plan = self.plan("put-in", {"repository": "first-mods", "ids": ["kettle"]})
        self.assertIn("Add mods/kettle/textures/Kettle.png", plan["does"][0])
        self.do("put-in", plan)
        self.assertEqual((self.repository / "mods/kettle/textures/Kettle.png").read_bytes(), b"answer-1.png")
        self.assertEqual(picks.listed(self.repository)[1], [], "it waits no longer")
        with self.assertRaises(art.Stop):
            self.plan("put-in", None)

    def test_asking_again_adds_to_the_tries_and_waits_for_a_new_answer(self):
        ask = self.waiting()
        self.do("make", self.plan("make", {"repository": "first-mods", "ask": ask}), self.drawn(2))
        again = {**{key: value for key, value in ask.items() if key != "key"}, "again": self.ask("bench")["made"][0]["pick"], "tries": 1}
        self.do("make", self.plan("make", {"repository": "first-mods", "ask": again}), self.drawn(1, 2))
        self.assertEqual([one["id"] for one in picks.listed(self.repository)[1][0]["tries"]], ["1", "2", "3"])
        self.pick("none", "The spout is hidden.")
        self.assertEqual(self.ask("bench")["repositories"][0]["ready"], [], "none of these goes nowhere")
        self.do("make", self.plan("make", {"repository": "first-mods", "ask": again}), self.drawn(1, 3))
        found = picks.listed(self.repository)[1][0]
        self.assertEqual(([one["id"] for one in found["tries"]], found["answer"]), (["4"], None), "only the new ones, and no old answer")
        self.assertEqual([one["round"] for one in self.ask("bench")["made"]], [3, 2, 1])

    def test_a_picture_outside_the_named_folders_is_never_sent_whatever_the_program_says(self):
        (self.repository / "secret.png").write_bytes(b"mine")
        (self.repository / "mods").mkdir(exist_ok=True)  # git keeps no empty folder, so a fresh copy has none
        (self.repository / "mods/pot.png").write_bytes(b"ours")
        ask = self.waiting()
        sent = self.plan("make", {"repository": "first-mods", "ask": {**ask, "go_by": [{"path": "mods/pot.png", "role": "a pot"}]}})
        self.assertEqual(sent["requests"][0]["go_by"], [{"repository": "first-mods", "path": "mods/pot.png"}])
        for path in ("secret.png", "mods/../secret.png", "mods/gone.png", "../answer.png"):
            with self.subTest(path=path), self.assertRaises(art.Stop):
                self.plan("make", {"repository": "first-mods", "ask": {**ask, "go_by": [{"path": path, "role": "x"}]}})
        self.assertIsNone(self.ask("picture", {"repository": "first-mods", "path": "secret.png"})["shown"])
        self.assertTrue(self.ask("picture", {"repository": "first-mods", "path": "mods/pot.png"})["shown"].startswith("data:image/png;base64,"))

    def test_your_own_words_are_kept_for_later_until_they_are_made(self):
        ask = {"title": "A lid", "kind": "picture", "with": "openai/gpt-image-2.6-sunburst", "quality": "low", "prompt": "A lid.", "go_by": [], "tries": 1, "set": "kettle"}
        self.allowed()
        self.assertEqual(len(self.ask("keep", {"draft": {"repository": "first-mods", "ask": ask}})["drafts"]), 1)
        self.do("make", self.plan("make", {"repository": "first-mods", "ask": ask}), self.drawn(1))
        self.assertEqual(self.ask("bench")["drafts"], [])

    def test_a_queue_is_made_one_after_the_other_under_one_plan(self):
        self.allowed()
        lid = {"title": "A lid", "kind": "picture", "with": "openai/gpt-image-2.6-sunburst", "quality": "low", "prompt": "A lid.", "go_by": [], "tries": 3, "set": "kettle"}
        for ask in (self.waiting(), lid):
            self.ask("queue", {"add": {"repository": "first-mods", "ask": ask}})
        queue = self.ask("bench")["queue"]
        self.assertEqual([one["ask"]["title"] for one in queue], ["The kettle", "A lid"])
        self.ask("queue", {"id": queue[0]["id"], "tries": 1})
        queue = self.ask("queue", {"id": queue[1]["id"], "move": -1})["queue"]
        self.assertEqual([(one["ask"]["title"], one["ask"]["tries"]) for one in queue], [("A lid", 3), ("The kettle", 1)])

        plan = self.plan("make", {"repository": "first-mods", "asks": [{**one["ask"], "queued": one["id"]} for one in queue]})
        self.assertEqual([(one["id"], one["tries"]) for one in plan["requests"]], [("picture-1", 3), ("picture-2", 1)])
        self.assertEqual([one["title"] for one in plan["picks"]], ["A lid", "The kettle"])
        self.assertIn("one after the other", plan["does"][0])
        lid_answers = [{**one, "id": "picture-1"} for one in self.drawn(3)]
        kettle_answers = [{**one, "id": "picture-2"} for one in self.drawn(1, 3)]
        done = self.do("make", plan, [*lid_answers, *kettle_answers])
        self.assertEqual([(pick["id"], len(pick["tries"])) for pick in done["picks"]], [("a-lid", 3), ("kettle", 1)])
        self.assertEqual(self.ask("bench")["queue"], [], "each leaves the queue once it is made")

    def test_a_queue_refuses_one_twice_and_one_that_fails_stops_no_other(self):
        self.allowed()
        ask = self.waiting()
        with self.assertRaises(art.Stop) as twice:
            self.plan("make", {"repository": "first-mods", "asks": [ask, ask]})
        self.assertIn("in the queue twice", str(twice.exception))
        lid = {"title": "A lid", "kind": "picture", "with": "openai/gpt-image-2.6-sunburst", "quality": "low", "prompt": "A lid.", "go_by": [], "tries": 1, "set": "kettle"}
        plan = self.plan("make", {"repository": "first-mods", "asks": [ask, lid]})
        # No answer came for the kettle: the lid is still made, and the kettle's trouble is said.
        out = Path(tempfile.mkdtemp(dir=self.root))
        done = art.JOBS["make"][1](self.told, {"plan": plan, "out": str(out), "answers": [{**one, "id": "picture-2"} for one in self.drawn(1)]})[1]
        self.assertEqual([pick["id"] for pick in done["picks"]], ["a-lid"])
        self.assertTrue(done["said"][0].startswith("The kettle: "))

    def test_a_program_that_fails_is_said_and_stops_nothing_else(self):
        self.allowed()
        (self.repository / "tools/art.py").write_text("raise SystemExit('the paint ran out')", encoding="utf-8")
        self.assertIn("the paint ran out", self.ask("bench")["repositories"][0]["wrong"])
        self.assertEqual(self.ask("ready")["home"], [])


class PackageTests(unittest.TestCase):
    def test_every_plugin_of_ours_and_every_example_is_in_order(self):
        folders = [file.parent for where in ("own-plugins", "examples") for file in sorted((ROOT / where).glob("*/plugin.json"))]
        self.assertGreaterEqual(len(folders), 4)
        for folder in folders:
            with self.subTest(folder.name), open(os.devnull, "w", encoding="utf-8") as out:
                self.assertEqual(cli.main(["check", str(folder)], out=out), 0)


if __name__ == "__main__":
    unittest.main()
