# Publishing our own plugins to the public list

**The owner signs each plugin; then it is put on the list and pushed.**

## The answer first

- **None of our six plugins is on the public list yet**, so Settings → Plugins says "Nothing is on the list yet".
- **All six pass `plugins check`. What is missing is the key, then the signing, and both are the owner's alone.** House D'thorga's
  plugin key is still to be made ([the steps](plugins.md#the-owners-one-time-setup)): `config/plugin-keys.json` is empty. Agents,
  tests and CI never make it or sign with it.
- **A Companion can trust the list only after a release carries the public key.** Until then Settings → Plugins says "This version of
  the Companion has no key to check signatures with yet": install from a file (below).

## The plugins

| Plugin | Folder | Version | Its page |
| --- | --- | --- | --- |
| D'thorga Patch Watch | `own-plugins/patch-watch` | 1.1.0 | Patch watch |
| Art and Sound | `own-plugins/art-and-sound` | 1.1.0 | Art and sound |
| Game Runs | `own-plugins/game-runs` | 1.0.0 | Game runs |
| Mod Review | `own-plugins/mod-review` | 1.1.0 | Mod review |
| VehicleRaid Lists | `own-plugins/vehicleraid-lists` | 1.0.1 | VehicleRaid lists |
| D'thorga What If | `own-plugins/what-if` | 1.0.0 | What if |

## Use one now, without signing

1. In `external/phobos-modkit/python`: `python -m phobos_modkit plugins pack ..\..\..\own-plugins\patch-watch --out FOLDER`
2. In the Companion: **Settings → Plugins (Alt + 7, or Alt + W in the easier set) → Look at a plugin file…**, pick the `.dthorgaplugin`, read what it asks for,
   and allow it. Its page appears among the others.

## Publish (the owner's steps, then an agent's)

Run the commands in `external/phobos-modkit/python`.

1. **Make the key once (owner)**, and give an agent its public half: [the steps](plugins.md#the-owners-one-time-setup). The gate
   refuses a listed plugin whose key isn't in `config/plugin-keys.json`, so this comes first.
2. **Sign each plugin (owner):** `python -m phobos_modkit plugins pack ..\..\..\own-plugins\patch-watch --out FOLDER --sign
   "$env:USERPROFILE\.tauri\dthorga-plugins.key" --signer ..\..\..\node_modules\@tauri-apps\cli\tauri.js`, on one line. The signer
   asks for the key's password; nothing else sees or keeps it. `npm ci` brings the signer, so nothing more is installed.
3. **Put each signed file on the list (agent or owner):**
   `python -m phobos_modkit plugins publish SIGNED_FILE --into ..\..\..\plugins`. This writes `plugins/list.json` and
   `plugins/files/`, and sends nothing.
4. **Run the gate, commit and push** phobos-companion. Pushing is what makes the list public.
5. **For Companions to trust it:** a Companion release must carry the public key.

A new version of a plugin repeats steps 2 to 4; `publish` replaces the older version on the list.

What a signature covers, authorising an author, and withdrawing a plugin: [plugins.md](plugins.md#signing).
