# A repository that says how its art is made

The smallest one that works with [D'thorga Art and Sound](../../own-plugins/art-and-sound), to copy from for a game of your own. **It makes
pictures only, and puts them in as they came**: nothing is cut out and nothing is made smaller.

| File | What it is |
| --- | --- |
| `config/art.json` | Which folders' pictures may be sent, what waits, and the wording of each style |
| `tools/art.py` | The program the plugin asks: six verbs, each a question as JSON and an answer as JSON |
| `art/waiting/kettle.json` | A request somebody left for you to have made. Its form is this repository's own |

Every field and verb is in [the plugin's own page](../../docs/art-and-sound.md#what-a-repository-keeps-configartjson). A bigger one, with sounds, is
[phobos-rimworld's](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/scripts/art/bench.py).
