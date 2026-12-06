# D'thorga Game Runs

A plugin for D'thorga Companion (dthorga): **see what the game found when the tools started it, and look over a picture of each of your
screens beside the one you accepted.** It works with any game whose repository lists its game runs.

| You | It |
| --- | --- |
| Open **Game runs** | Shows each run, when it last ran and what it found of yours |
| Look at a screen that changed | Shows the last run's picture beside the accepted one, and flicks between them |
| Accept or flag | Keeps your answer for the next comparison |
| Press **Put accepted pictures in the docs** | Puts them in your repository, for you to commit |

## What to know first

- **It starts no game.** The night queue, or a session on your word, runs the checks (the tool kit's `game-runs`).
- **Each repository needs a `config/game-runs.json`**: [the tool kit's page](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/game-runs.md)
  says what is in it. Pictures of screens also need a copy of one of your saves, which a session makes.
- **It runs git**, only to ask whether a screen's code changed since you accepted its picture. You allow that once.
- **It commits nothing.** Put in docs is a change in your repository, and **Put back** undoes it. Accept and Flag change only the tool
  kit's own record, outside every repository.
- **Needs D'thorga Companion 0.150.0 or newer**, whose tool kit reads screens.

Source: [phobos-companion, `own-plugins/game-runs`](https://github.com/phobos-dthorga/phobos-companion/tree/main/own-plugins/game-runs).
