# D'thorga What If

A plugin for D'thorga Companion (dthorga): **change a rule's figures and see what your save's whole past would have been**, beside
what it was at the figures in use now, then keep the ones you like. It works for any repository that offers a replay of its own rule
(`config/replays.json`, the tool kit's [replay](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/replay.md)); the first is
phobos-rimworld's living economy.

| You | It |
| --- | --- |
| Open **What if** and choose a replay | Shows the rule's figures as sliders that stop at round values, with the rule's own and yours |
| Press **Read the newest save** | Reads the save's whole past through the repository's own program, and keeps it in the plugin's folder |
| Move sliders, press **Run with these figures** | Runs the rule twice over that past, in use and changed: charts, and each period's places in each state and which turned |
| Press **Keep these figures as mine** | Writes them into the file the repository names for your figures, once you approve the plan |

## What to know first

- **Nothing in your game changes until you keep a figure**, and then only at your next install. For phobos-rimworld the file is
  `own/PhobosRadioFramework/Common/Patches/OwnEconomyFigures.xml`, which its install lays over the Radio and which never ships.
- **A slider's ends are the range tried over a save so far.** A figure past them is warned of, on the page and in the plan.
- **A run starts on a press, not on every slider move**: it takes a few seconds.
- **It asks to run programs** (Python and .NET): each repository's own programs read the save and run the rule. It also asks for a
  folder of its own, to keep the past it read, and to change files, for Keep as mine.
- **A repository without a replay never shows**, so this plugin is only for those who tune a rule.
- **Needs D'thorga Companion 0.170.0 or newer**, whose tool kit (1.231.2) has replay's figures, compare and own.
