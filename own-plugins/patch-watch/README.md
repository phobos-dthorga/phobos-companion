# D'thorga Patch Watch

A plugin for D'thorga Companion (dthorga): **see which of your patches wait on another mod gaining a feature, and whether an update
brought it.** It works with any game whose mods the tool kit reads.

| You | It |
| --- | --- |
| Open **Patch watch** | Lists each watched patch: the mod it waits on, the feature, and its state |
| Let it run by itself | Home says when a sign appeared, or a watched mod changed since you last checked it |

## What to know first

- **It only reads**: each allowed repository's `config/patch-watch.json`, and the other mod's own files on this PC. Assemblies are
  read through their metadata, never loaded.
- **A sign is a lead to read, never a verdict.** Signs are guesses at what the feature would be called. Read the mod's update before
  taking a patch out.
- **"Updated since last checked"**: the mod changed after the watch's `checked` date with no sign found. Read the update, then move
  `checked` to today in the repository's file.
- **Home tells you**, if you let it run by itself (off at first).
- **Needs D'thorga Companion 0.164.0 or newer**, whose tool kit (1.219.0) has patch-watch.

How to write a watch list: the tool kit's page, [patch-watch](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/patch-watch.md).
