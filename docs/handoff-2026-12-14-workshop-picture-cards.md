# Handoff, 14 Dec 2026: Workshop picture cards from the Publish page

**The owner's request:** the descriptive pictures in the Workshop descriptions "REALLY need updating"; make drawing them "a functional
part of Companion". This takes up the button left open in phobos-rimworld's `docs/development/workshop-dense-pages.md` ("Next, if
wanted: a Companion button").

**Progress (14 Dec 2026):** steps 1 to 3 are built. phobos-modkit 1.241.0 has `workshop-cards draw` (Pillow allowed kit-wide, the
owner's card), 1.242.0 has `workshop-cards check`, and 1.243.0-1.243.1 freeze each upload's pictures at the tag `<Mod>-v<version>`
(made and pushed at upload; preparing refuses an uncommitted picture; the page budget is measured as sent, and the editor's reading
gives `sentBytes`). phobos-rimworld pins 1.243.1, its old script is gone, and each card list names its mod's changelog. Step 4 (the
Pictures tab) is next, on the owner's word. The kit's page is `external/phobos-modkit/docs/workshop-cards.md`; the Pictures tab
calls `draw --out` to look first and `check --json` for its flags, and should show `sentBytes` against the budget.

## The owner's choices (question cards, 14 Dec 2026)

| Question | Owner's choice |
| --- | --- |
| How much to build | **The full tab**: the drawer moves to phobos-modkit, then a Pictures tab on each mod's Publish card with tile editing, drawing beside the current picture, stale flags and gaps sent to the night queue |
| Where page pictures load from once a mod is public | **The release tag**: each upload points its `[img]` addresses at that version's tag, so the live page changes only when the owner uploads |
| The 35 tiles with no picture | **Shipped textures first**: the agent picks an existing in-game texture where one fits (no GPU); only the rest go to a night run, picked on the Picks page |

## Why they are stale (counted 14 Dec 2026, phobos-rimworld)

- **35 of 115 tiles have no picture** (Patches 8 of 9, Factory Additions 6 of 6, Radio 7, Water Tap 5, Farming 5, Weather 3, Medical 1).
  The night run for the gaps never ran.
- **Every card was drawn on 8 Dec 2026** and none since, while about 200 commits changed the mods' READMEs: wars and client states,
  ships on a chart (AIS), sea forecasts and rocket fuel from distillation are on no card.
- **Facts figures are typed by hand**, so nothing notices when one stops being true.

## What exists

- **The drawer**: phobos-rimworld `scripts/art/workshop_cards.py` (layouts `header`, `section`, `shot`, `grid`, `facts`; 1270 px wide;
  a `.record.md` beside each picture that hashes every texture it used). Card lists: `workshop/<Mod>/cards.json`; pictures:
  `workshop/<Mod>/images/`; pages: `workshop/<Mod>/page.bbcode`, whose text twin under each picture carries its words.
- **The Publish page**: the page editor with its pictures shown (Companion 0.171.0, kit 1.233.0) and the Gallery tab (0.166.0, kit
  1.222.0). The `imageBase` in each game's `config/workshop-publishing.json` names where `[img]` addresses point.
- **Picking**: the Picks page and the art and sound plugin (`own-plugins/art-and-sound`) for night-run tries.
- **The picture picker**: `src/lib/gamefiles/ShotStrip.svelte`, `ShotThumb.svelte`, `PictureViewer.svelte`.

## Work, in order (agent's plan, for the owner to revise)

1. **phobos-modkit, the drawer moves** (game-free): `workshop-cards draw|check` takes a game's `cards.json`. The RimWorld vehicle
   fleet tiles (paint masks, attachment layout) stay in phobos-rimworld as an adapter the kit calls by name; a next game supplies its
   own or uses plain icons. phobos-rimworld's script becomes a thin caller, then goes.
2. **phobos-modkit, stale check** (`workshop-cards check`, a report, never a gate failure): a tile with no picture; a tile whose texture
   hash differs from its record; a card older than the changelog entries since its record's date; a facts figure marked as counted
   (a `count` source such as Defs of a kind, or README rows) that no longer matches. Typed figures stay allowed and are shown as typed.
3. **phobos-modkit, picture addresses on the release tag**: at upload, `steam-publish` rewrites `imageBase` addresses from `main` to the
   tag of the version sent, and refuses when that tag is not pushed. The page file in the repository keeps `main`, so the editor's
   preview still shows pictures not yet pushed.
4. **Companion, the Pictures tab** on each Publish card: the card list as a form (label, line, picture from the mod's shipped
   textures through the existing picker; keyboard reorder); **Draw** into a scratch folder on K: beside the current picture;
   **Accept** writes the picture, its record and the text twin in `page.bbcode`; the stale flags from step 2 on the card; **Send gaps
   to the night queue** writes a night request, whose picks come back into their tiles.
5. **phobos-rimworld, the cards made current**: fill the 35 empty tiles from shipped textures first, add cards for the features since
   8 Dec, then redraw every page. Gaps left over go to one night request for the owner's picks.

## Open, for the owner later

- Whether counted facts figures should also appear in the README's own tables (they would come from the same count).
