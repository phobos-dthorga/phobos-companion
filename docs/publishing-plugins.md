# Publishing our own plugins to the public list

Written for the owner on 8 Dec 2026, at their request, after finding that none of our plugins could be reached in the Companion.

## The answer first

- **None of our six plugins is on the public list yet**, so Settings → Plugins says "Nothing is on the list yet".
- **All six pass `plugins check`** (What If since 10 Dec 2026). Only signing is missing, and **signing is the owner's alone**: it uses House
  D'thorga's key. Agents, tests and CI never sign (the tool kit's `docs/plugins.md`).
- **Even once published, a Companion can trust the list only after a release carries the public key.** Settings → Plugins says
  "This version of the Companion has no key to check signatures with yet" (0.165.0). Until then, install from a file (below).

## The plugins

| Plugin | Folder | Version | Its page |
| --- | --- | --- | --- |
| D'thorga Patch Watch | `own-plugins/patch-watch` | 1.1.0 | Patch watch |
| Art and Sound | `own-plugins/art-and-sound` | 1.0.0 | Art and sound |
| Game Runs | `own-plugins/game-runs` | 1.0.0 | Game runs |
| Mod Review | `own-plugins/mod-review` | 1.1.0 | Mod review |
| VehicleRaid Lists | `own-plugins/vehicleraid-lists` | 1.0.1 | VehicleRaid lists |
| D'thorga What If | `own-plugins/what-if` | 1.0.0 | What if |

## Use one now, without signing

1. From `phobos-modkit/python`: `python -m phobos_modkit plugins pack ../../phobos-companion/own-plugins/patch-watch --out <folder>`
2. In the Companion: **Settings → Plugins (Alt+W) → Look at a plugin file…**, pick the `.dthorgaplugin`, read what it asks for,
   and allow it. Its page appears among the others.

## Publish (the owner's steps, then an agent's)

1. **Install Tauri's signer once:** `npm install -g @tauri-apps/cli` (Node.js is already installed).
2. **Sign each plugin (owner):** `python -m phobos_modkit plugins pack <plugin folder> --sign <key file>`. The signer asks for the
   key's password; nothing else sees or keeps it.
3. **Put each signed file on the list (agent or owner):**
   `python -m phobos_modkit plugins publish <signed file> --into ../../phobos-companion/plugins`. This writes `plugins/list.json`
   and `plugins/files/`, and sends nothing.
4. **Run the gate, commit and push** phobos-companion. Pushing is what makes the list public.
5. **For Companions to trust it:** a Companion release must carry the public key that checks the signatures. Until one does,
   the file route above is the way in.

A new version of a plugin repeats steps 2 to 4; `publish` replaces the older version on the list.
