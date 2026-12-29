# Handoff: the new-mods review tool (8 Dec 2026)

For the session that builds it. **Nothing below is built.** The design is phobos-rimworld's
[`docs/development/mod-review-tool.md`](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/archive/mod-review-tool.md)
(7 Dec 2026); its test is that repository's `docs/development/new-mods-review-2026-12-07.md`. This file says where each piece goes,
what tripped sessions up on 7 Dec, and the order. Once built, it moves to `docs/history/` whole.

**The owner's word** (8 Dec 2026, card `new-mods-fixes-who`): "Aircraft faults first, tool by the Companion session". The aircraft
faults (package A of phobos-rimworld's `.local/handoff/2026-12-08-new-mods-fixes.md`) go to another session first. **Start this on the
owner's go**, and ask them if package A is not pushed yet.

## Read this first (gotchas)

- **Read the design whole before anything else**, then package C of the handoff above (five lines). The design's seven steps, its
  config and its plugin shape are the agent's proposals, for the owner to revise: keep them unless something here says otherwise.
- **It only reads the game.** Never write the owner's `ModsConfig.xml`, never subscribe or switch a mod, never touch their saves. Step 3's
  "scratch `ModsConfig.xml`" is a copy in the kit's cache, handed to the defs index with its own `--cache` and `--dump`, never the
  game's own. Workshop comments are paced, about 8 s each, as `workshop-research.py` does.
- **A plugin changes something only as a job, and every job waits for its own yes** (this repository's `AGENTS.md`, Plugins). So the
  design's **Accept** button, which moves the baseline, is a **job** with a plan shown whole, not a plain press. What the plugin does by
  itself (the design's "runs after a mod-list change") **only reads, starts switched off**, and goes only through `plugin_itself.rs`.
- **The kit's gate checks command docs**: a new command needs its entry in `config/command-docs.json` (regenerate as the kit's
  `AGENTS.md` says) **before anyone gates**. On 7 Dec a missing entry for `search` failed the gate for every session sharing the tree.
- **Other sessions share every tree.** Run `python -m phobos_modkit claims list` (from phobos-modkit's `python` folder) and **claim
  each version first** (kit, Companion, phobos-rimworld rows), pull/rebase before committing, commit named paths only, never
  force-push. The kit's commit guard (`gate --verify-staged`) wants a passing run that saw the staged files exactly.
- **Version places**: the kit's five files (its `AGENTS.md`); the Companion's `package.json`, `src-tauri/Cargo.toml`,
  **`src-tauri/tauri.conf.json`** (missed once on 7 Dec; the gate catches it) and `Cargo.lock`. The plugin has its own version in
  `plugin.json` and its own `CHANGELOG.md`.
- **Gates take time**: the kit about 4 minutes; the Companion 15 to 30 minutes, so run it in the background and read its own text (a
  `; echo` after it hides a failure). Once on 7 Dec the "own plugins" step hung; its tests passed alone in 4 s, and the next full run passed.
- **Releasing the Companion**: tag `vX.Y.Z` and push the tag; once GitHub's **Release** and **Verify** both pass and the draft holds
  the installer, its `.sig`, `latest.json` and the game's tools, publish with `gh release edit vX.Y.Z --draft=false --latest` **as a
  command on its own** (the owner allowed that command on 7 Dec; chained with others it is judged as a whole and refused), then check
  `latest.json` names it (`docs/releases.md`, "Publishing a version"). Build the installer with `npm run installer` and give its path.
- **phobos-rimworld's kit pin is at 1.209.0** (the kit is at 1.214.0 or later). Moving it there is its own commit, chained on
  `python scripts/check-all.py`.
- **A new setting is told to the owner** (phobos-rimworld's rule): the design's cache path in `config/settings.json` is one: its label
  as the Settings page shows it, what it does, its default and where.
- **Never write "untested"** anywhere, and never claim the owner tested anything (shared rule, 7 Dec 2026). A hook refuses `python -`
  (a script on standard input): write scripts to files.

## Where things go

| Piece | Where |
| --- | --- |
| The command, game-free (baseline, diff, record skeleton, Workshop part) | phobos-modkit `python/phobos_modkit/`, a new module and CLI, listed in `commands.py` with a `MANIFEST`; every report through `report.py` |
| RimWorld's adapter (About rules, known problems, Defs, patches) | phobos-modkit `games/rimworld/`, built from the readers the design names: `mod_list.py` (`remember`, `known_problems`), `patches`, `defs.py`, `patched_defs.py`, `workshop_cli`, `archive_cli.tied_mods` |
| The baseline file | the kit's cache, one per game, through `phobos_modkit.cache` (`file_stamp`, `write_meta`, `is_current`, `one_builder`) |
| The patch-checker gap (NF5) | phobos-modkit's patch reader behind `query-patches`: flag a skipping prefix applied by hand with `harmony.Patch`. The case to test is [LTS]Furnishing's `Source/Harmony/Harmony.cs` (its freezer prefix) |
| The thin script, its data, its setting | phobos-rimworld `scripts/mod-review.py`, `config/mod-review.json` (topic tags), the cache path in `config/settings.json`; a row in the tool table of its root `AGENTS.md` and of `scripts/AGENTS.md` |
| The Companion plugin | `own-plugins/mod-review`, laid out as `own-plugins/game-runs` is: `plugin.json`, `tools/`, `pages/`, `guide/`, `README.md`, `CHANGELOG.md`, `LICENSE`; its tests in `own-plugins/tests` (the gate's "own plugins" step) |
| What a plugin may hold and ask | [plugins.md](../plugins.md), [plugin-abilities.md](../plugin-abilities.md), [plugin-authors.md](../plugin-authors.md) |

## The order

1. **Kit, steps 1 to 3** (baseline, diff, health for mods both on and off), with the NF5 gap. Tests with made-up mod lists. One kit
   release, tagged.
2. **The test**: run it on the owner's RimWorld setup and compare with the first review's tables (its Sources list the commands that
   made them). Say in the changelog what matched and what did not, and why.
3. **Check on a second game** (this repository's rule): Project Zomboid or Ostranauts, where only the diff and comments apply; what it
   lacks is said in words.
4. **phobos-rimworld**: the script, the config, the setting, the pin moved.
5. **The Companion plugin**: Home's note ("N new mods to review since <date>"), the review page, Accept as a job. One Companion
   version with the pin moved, published as above.
6. **Kit steps 4 to 6** (patched Defs by mod, tie-in hints, our by-name readers), each a kit release; the plugin's page shows them.

## Who chose what

**Owner:** the tool itself (7 Dec 2026: a script, possibly a Companion plugin); who builds it and when (8 Dec 2026, above).
**Agent (this handoff):** the table of places, the order's test-and-second-game steps, Accept as a job.
