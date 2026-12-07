# D'thorga Mod Review

A plugin for D'thorga Companion (dthorga): **see which mods are new, switched on or off, or updated since you last looked, and whether
each one is safe to switch on.** It works with any game whose mods the tool kit reads (RimWorld and Project Zomboid today).

| You | It |
| --- | --- |
| Open **Mod review** | Shows each mod new, switched or updated since your last review, with what it would add to your list's problems |
| Press **Ask Steam** | Asks Steam's public Workshop API whether each mod still exists, and when it was updated |
| Press **Accept the review** | Remembers these mods as reviewed, so the next review starts from now |

## What to know first

- **It only reads your game.** It never changes your mod list, subscribes or switches a mod.
- **Each mod is judged as if it were switched on**: what it needs, where it must load, what it clashes with, and the known problems
  the tool kit's feeds name. Only what that mod adds is shown.
- **On RimWorld it reads each mod's Harmony patches too**, switched-off mods included, and names every method it patches that one of
  yours patches too. A patch that **may skip the original** is the one to read first. The first look needs the .NET SDK.
- **Until your first Accept**, the mods first seen in the last 7 days count as new, and it cannot tell what you switched on or off.
- **Accept is a job**, shown whole before your yes. It changes only the tool kit's record of your last review.
- **Home says when mods wait for review**, if you let it run by itself (off at first).
- **Your own mods are listed apart** when a repository's `config/mod-review.json` names their package-ID prefixes (`ourPrefixes`).
- **Needs D'thorga Companion 0.161.0 or newer**, whose tool kit (1.216.0) has the review.

The tool kit's page says how the review works: [mod-review](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/mod-review.md).
