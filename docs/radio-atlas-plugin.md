# Radio on the Atlas, as a plugin (designed 10 Dec 2026)

**Status:** designed, nothing built. The owner's word, 9 Dec 2026: "Agreed! But as a plugin"; their answers by card on 10 Dec 2026
are below, with every option offered. Agent choices are labelled for the owner to revise.

## Read this first (gotchas)

- **It is a plugin**, not part of the Companion's own Atlas code: an own plugin in `own-plugins/`, for RimWorld only, using the
  Atlas surface plugins already have (slice 7, 0.140.0): up to **2,000 places and 200 lines** a report, drawn while its button over
  the map is pressed ([plugin-authors.md, Home and the Atlas](plugin-authors.md#home-and-the-atlas)).
- **200 lines may be too few** for a large backbone plus radar rings. If it is, raising the limit is a Companion change, made
  first and on its own.
- **The live file is game-side work** in phobos-rimworld's radio framework, whose first rule is performance (its `AGENTS.md`). It
  must write rarely (on a change, or at most every in-game hour or so) and never on a hot path. The saves-only part comes first and
  works without it.
- **Radio data in a save is the mod's own** (`Phobos.Radio.*` world and game components). The plugin reads it through the kit's
  save index (`rimworld-save components`, `sql`); what each component holds is read from the save, not guessed from code.

## The owner's answers (10 Dec 2026, by card)

| Question | Options offered | Answer |
| --- | --- | --- |
| What should the first layer draw? (several allowed) | Backbone and relays (agent's lean); Towns on the radio; Radar and air watch; Sky: satellites and orbit | **All four** |
| Where should it read from? | Saves only (agent's lean); Saves, plus a live file | **Saves, plus a live file** |
| Notes on Home too? | Yes, a few (agent's lean); Atlas only | **Yes, a few**: up to three, only for things waiting on the owner |
| Step through older saves? | Newest save first (agent's lean); Step through saves now | **Newest save first**; stepping later, with the Atlas's own planned save-stepping |

## What it draws

| Layer | From the save (as of PG19) | On the globe | Home note when |
| --- | --- | --- | --- |
| Backbone and relays | `GameComponent_PhobosBackbone`, `WorldComponent_PhobosBackboneView`, relay and mast buildings | Links as lines between places, up or down; relays as places | A link is down |
| Towns on the radio | `GameComponent_PhobosTownRadios`, `PhobosRadioDiplomacy`, `PhobosTownGoods`, `PhobosTraderCalls` | Each town reached, its role by how warm the link is, last contact in its detail | A town not heard from in a long while |
| Radar and air watch | `GameComponent_PhobosRadarWarnings`, `WorldComponent_PhobosRadarSiteView`, OTH radar sites | Sites as places, coverage as rings (lines) | A warning not answered |
| Sky | `GameComponent_PhobosSatelliteMail`, `PhobosOrbitWatch`, `PhobosTelescopes`, `WorldComponent_PhobosSatellitePlans` | Ground stations as places; passes listed in details more than drawn | None at first |

**Agent choices, owner to revise:** one plugin with four buttons (one report per layer) rather than one crowded layer; roles from
the theme (`success` link up, `risk` down, `observed` heard from, `neutral` long silent); "a long while" for a town as 30 in-game
days, a setting of the plugin.

## Order of building

1. **The plugin, from saves**: the four reports, each read from the newest save's index, and its Home notes. Check every
   component's saved fields in PG19 before writing a reader.
2. **The live file** (phobos-rimworld, radio framework): a small JSON written beside the save folder on a change, with a setting to
   switch it off; the plugin prefers it when it is newer than the newest save. Measured with `perf.py` before it ships.
3. **Stepping through saves**, with the Atlas's own (`later.md`, "Atlas: stepping through saves").

**What a next game needs:** its own plugin; the Atlas surface is already game-free.
