# D'thorga VehicleRaid Lists

A plugin for D'thorga Companion (dthorga): **build [VehicleRaid Framework](https://steamcommunity.com/sharedfiles/filedetails/?id=3667863988)'s
lists for your own vehicles** (RimWorld), pick by pick, and export the file for your mod.

| You | It |
| --- | --- |
| Open **VehicleRaid lists** | Lists the factions and vehicles in your mod list, each vehicle with its upgrade tree |
| Pick a faction, a list (Raids, Settlements, Outposts, Ambush) and vehicles | Holds each vehicle's points, smallest and largest raid, fuel, flight and loadouts |
| Tick upgrades into a loadout | Adds every prerequisite by itself, first, when you check |
| Choose a file under **Start from** | Opens a `NaturalRaidPresets` file from your repositories, to edit it |
| Press **Check and show the file** | Shows the file, what it added and what looks wrong |
| Press **Export** | Writes the file into your repository, shown whole before your yes |

## What to know first

- **Its lists only add.** VehicleRaid adds an entry that is missing and never changes or removes one the player already has.
- **"Auto-load mod presets on startup"** (VehicleRaid's Settings tab) must be on, or no mod's presets are read.
- **The file must be in a folder called `NaturalRaidPresets`**: the path you give must end `NaturalRaidPresets/<name>.xml`. If your mod
  uses `LoadFolders.xml`, give that folder's parent an `IfModActive="gabrieel1482.raidvehicleframework"` line.
- **A loadout is picked at random** each time the vehicle spawns. A node whose prerequisites are missing would be skipped by
  VehicleRaid, which is why they are added for you. Two nodes that switch each other off are named as a problem.
- **What it offers is your active mod list's Defs as their mods wrote them**, from the tool kit's index: an upgrade node another
  mod adds by an XML patch is not listed. The first look reads every mod's Defs (about a minute on a large list).
- **Opening and exporting a file keeps the elements it does not know**, but not its comments.
- **It only writes the one file, into a repository you allowed.** Never into the game.
- **RimWorld only**, since VehicleRaid is one game's mod. Needs D'thorga Companion 0.163.0 or newer.

How the lists work, and the templates: phobos-rimworld's
[vehicleraid-lists.md](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/modding/vehicleraid-lists.md).

## For a next game

The plugin knows one list format, VehicleRaid's (`LISTS`, `FIELDS` and `PRESET` in `tools/lists.py`). Another game's raid-list mod
would need its own reader and writer as data like those, and the Defs (or the game's own records) its lists name.
