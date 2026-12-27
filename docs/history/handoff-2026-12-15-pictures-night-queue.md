# Handoff, 15 Dec 2026: the Pictures tab sends tiles with no picture to the night queue

**For the next session.** This is the last slice of step 4 in [the Workshop picture cards plan](handoff-2026-12-14-workshop-picture-cards.md):
"**Send gaps to the night queue** writes a night request, whose picks come back into their tiles." Everything else in that plan is
built. Read the plan first, then this.

## Where things stand (15 Dec 2026)

| Piece | State |
| --- | --- |
| Steps 1-3 (drawer in the kit, stale check, pictures on the release tag) | Built: phobos-modkit 1.241.0-1.243.1 |
| Step 4, slice 1: the Pictures tab (draw beside the current picture, stale flags, Use the new pictures) | Companion 0.177.0, kit 1.249.0 |
| Step 4, slice 2: the card form (Edit the cards) | Companion 0.178.0, kit 1.250.0 |
| Step 4, slice 3: the text under each picture (Write the text, Shift+X) | Companion 0.179.0, kit 1.252.0, **published, latest** |
| **Step 4, slice 4: send tiles with no picture to the night queue** | **Not started: this handoff** |
| Step 5: cards made current in phobos-rimworld | Done by the session "Steam Workshop picture cards" (rimworld 8e44664bd); see below |

## Coordinate first: the other session

- **The session "Steam Workshop picture cards" owns step 5.** It filled 13 empty tiles from shipped textures, added seven cards and
  redrew every page. **27 tiles are still blank**; it wrote them by hand into one night request,
  `phobos-rimworld/assets/phobos-previews/requests/night-31-workshop.json`, for the night of 14-15 Dec.
- It will apply the owner's picks into the tiles, move phobos-rimworld's kit pin to 1.252.0 and let **Use the new pictures** write the
  page text. **Before building, message it** (ListAgents; it may have ended) or read rimworld's log since 8e44664bd to see whether the
  picks went in. **Never apply or settle night-31's picks yourself while it holds that work.**
- **night-31 is the worked example of what this slice should write.** Each entry has `name` (`n31-<tile>`), `engine`, `prompt`,
  `subject`, `references` (shipped textures from the mod, for style), `width`/`height`, `seeds`, `lora`, and an `art_plan` whose
  `for` names the card list and the tile, `how_it_ships` says where the pick is exported (128 px into
  `workshop/<Mod>/pictures/<tile>.png`, named as the tile's icon, then the page redrawn) and `why`.

## The owner's rules that bind this slice

- **Shipped textures first** (owner's card, 14 Dec 2026): only a tile with no shipped texture that reads at tile size goes to a night run.
  The tab already offers shipped textures through the card form's picker; the send button is for what is left.
- **No GPU work while the owner is gaming; a night run waits for their "go"** (memories `no-gpu-work-while-gaming`,
  `small-icon-batches-in-the-moment`). The button **writes a request**, it never starts a run.
- **The owner picks on the Picks page** (kit `picks`, `config/picks.json`); an agent or art tool applies a pick and settles it in the
  same commit. Read `phobos-rimworld/assets/AGENTS.md` before writing any art request: prompts, the house LoRA, references and plain
  shapes are ruled there, and the RimWorld request format is RimWorld's (a next game has its own pipeline).
- **Build for every game** (shared rule): the kit gets a game-free `workshop-cards` verb; what makes a request in one game's art style is
  data or that game's adapter, as the fleet tiles' adapter is for drawing. Say in the changelog what a next game would need.
- **The window presents, the host decides**; words in `locales/en-AU.json`; a new shortcut in `src/lib/shortcuts/actions.ts`
  (**Shift+W is taken** by `page.publish`, **Shift+X** by Write the text).

## A shape to start from (agent's lean, for the owner to revise)

1. **phobos-modkit**: `workshop-cards gaps --root REPO --list LIST [--json]` lists the tiles with no picture (the check's
   no-picture findings, already counted there); `workshop-cards request --root REPO --list LIST --night N [--tile T ...]` writes
   or adds to a night request through the game's adapter, never overwriting an entry a person wrote, and offers nothing to the
   Picks page until the run has made tries. A tile already in a waiting request is shown as **waiting**, not as a gap, so nothing is
   asked twice (night-31's `art_plan.for` already names its tiles; match on that).
2. **Companion**: on the Pictures tab, a "**Send the tiles with no picture to the night queue**" button, with a confirm that lists the
   tiles and says the run waits for the owner's go, and a **Waiting for a night run** chip on those tiles; when the pick is in, the
   tile shows it and **Use the new pictures** redraws as now.
3. **Open questions for the owner's Decisions page** (`config/decisions.json` in the repository that builds it): which night number
   to write into (next free, or one per mod); and whether the tab should also show each tile's tries once made.
4. Find out before building, **don't assume**: how a night request file is run and turned into picks (phobos-rimworld `scripts/art/`,
   `art_picks.py`, `background_ai_worker.py`, and the art-and-sound plugin `own-plugins/art-and-sound`), and whether a request is
   picked up just by sitting in `requests/`.

## How the previous slices were shipped (repeat this)

- **phobos-modkit**: gate `cd python && python -m phobos_modkit gate --root ..`; unit tests from `tests/` with
  `python -m unittest test_workshop_cards_text` etc. (no pytest). A version bump touches `python/phobos_modkit/__init__.py`,
  `Cargo.toml`, `editors/vscode/package.json`, `editors/vscode/package-lock.json` (two places), then
  `CARGO_TARGET_DIR="$LOCALAPPDATA/phobos-modkit/target" cargo update --offline --workspace` and
  `python -m phobos_modkit command-docs --write`. Annotated tag `vX.Y.Z`, push main and the tag.
- **phobos-companion**: gate `python scripts/check-all.py` (9-13 minutes; run it in the background). Fast checks: `npx vitest run
  src/lib/publish src/lib/i18n src/lib/shortcuts`, `npx svelte-check --threshold error`, `cd src-tauri &&
  CARGO_TARGET_DIR="$LOCALAPPDATA/phobos-companion/target" cargo test --quiet publish_page`; **run `cargo fmt` and `npx prettier
  --write` before the gate.** A version bump touches `package.json`, `package-lock.json` (two places), `src-tauri/Cargo.toml`,
  `src-tauri/tauri.conf.json`, `src-tauri/Cargo.lock` and `CHANGELOG.md`; move the kit submodule with `cd external/phobos-modkit &&
  git fetch --tags && git checkout vX`. Update `guide/task-publish-pictures.md`, `docs/publishing.md` (its "Next slice" line) and
  the AGENTS.md Publish rule.
- **Releasing**: tag, push the tag, wait for both GitHub checks (`gh run list --commit <full sha> --json name,status,conclusion`:
  Release and Verify), check the draft has the installer, its `.sig`, `latest.json` and the tools zip (`gh release view vX --json
  isDraft,assets`), then `gh release edit vX --draft=false --latest`. Agents publish these themselves.
- **Claims**: from `phobos-rimworld/external/phobos-modkit/python`, `python -m phobos_modkit claims take "phobos-companion 0.180.0"
  --by "<session name>"`, and the kit version too; release once committed.

## Mistakes not to repeat

- **Tag only after checking the commit happened.** On 14 Dec a gate chain ending in `; tail` reported success after a Rust format
  failure, and `v0.179.0` was tagged on the 0.178.0 commit and pushed; the tag was deleted and its Release run cancelled before any
  draft. Chain the tag on `test -z "$(git status --short)"` and on the commit's subject, never on a pipe's exit code.
- **Never run `python -`** (the owner's guard blocks a script from stdin): write scratch scripts to a file, run `python file.py
  </dev/null`.
- **`config/workshop-publishing.json` in phobos-rimworld has the owner's uncommitted upload records.** Leave it alone.
- The kit's text module reuses `workshop_cards.figure_of` and `files.atomic_write`; look for an existing helper before writing one.

## Report to the owner when done

What the button writes and where, that the run waits for their go, the shortcut if one is added, that no settings changed (or which
did, by the rule), the version that is out, and that it is ready for them in Companion.
