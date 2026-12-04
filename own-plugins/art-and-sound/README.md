# D'thorga Art and Sound

A plugin for D'thorga Companion (dthorga): **have pictures and sounds made for your mods, pick the best, and put it in with a press.** It works
with any game whose repository says how its art is made.

| You | It |
| --- | --- |
| Say what you want, in your own words | Puts your words into the wording your repository's styles keep |
| Read the whole request and the most it can cost, and say yes | Has the Companion ask the service, with your own key |
| Pick one on **Picks** | Puts it in the mod, with its record, when you press |

## What to know first

- **Pictures cost money**, from your own account with OpenAI or fal. The Companion shows the most each job can cost, and asks first. **Sounds cost
  nothing**: your repository's own tools make them on your computer.
- **Each repository needs a `config/art.json` and a small Python program of its own.** [The design](https://github.com/phobos-dthorga/phobos-companion/blob/main/docs/art-and-sound.md)
  says what is in both. You allow each repository's program once, before it ever runs.
- **It never goes online and sees no key.** The Companion asks, and sends only what you read in the plan.
- **It commits nothing.** What it puts in is a change in your repository, and **Put back** undoes it.

Source: [phobos-companion, `own-plugins/art-and-sound`](https://github.com/phobos-dthorga/phobos-companion/tree/main/own-plugins/art-and-sound).
