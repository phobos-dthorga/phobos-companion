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
- **It reads each mod's Defs too**, switched-off mods included, from a copy of your list in the tool kit's cache (never your game's
  own list): the Defs yours define too, the XML patches between it and yours, and how many of its Defs the game last wrote. The first
  look reads every mod's Defs (about a minute on a large list); later looks reuse that.
- **Tie-in hints**, from the first repository whose `config/mod-review.json` names topic tags (`topics`) or where your code's by-name
  lookups are kept (`byName`): the topics a mod touches, the types your code reads by name that it defines (**Already tied**), and its
  **namesakes**, its own copy of a type your code reads from another mod, the way a framework that takes others' mechanics over
  shows. A namesake you have checked goes under `namesakesChecked`, with why. **A hint is a lead to read, never a verdict.**
- **Until your first Accept**, the mods first seen in the last 7 days count as new, and it cannot tell what you switched on or off.
- **Accept is a job**, shown whole before your yes. It changes only the tool kit's record of your last review.
- **Home says when mods wait for review**, if you let it run by itself (off at first).
- **Your own mods are listed apart** when a repository's `config/mod-review.json` names their package-ID prefixes (`ourPrefixes`).
- **Needs D'thorga Companion 0.162.0 or newer**, whose tool kit (1.218.0) has the review with Defs.

The tool kit's page says how the review works: [mod-review](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/mod-review.md).
