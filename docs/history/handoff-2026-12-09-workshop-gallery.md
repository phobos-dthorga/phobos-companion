# Handoff, 9 Dec 2026: Workshop gallery pictures from the Publish page

**The owner's request:** add and upload game screenshots to a mod's Steam Workshop gallery from Companion's Publish page,
instead of only through Steam's own Gallery feature.

## The owner's choices (question cards, 9 Dec 2026)

| Question | Owner's choice |
| --- | --- |
| How much control over the gallery | **Full gallery**: show what is on the Workshop now; add, remove, reorder; then send |
| When pictures are sent | **Both ways**: with the next version sent, or alone with a "Send pictures only" button |
| A picture too big for Steam | **Shrink, show first**: shrink and re-compress a copy automatically, show the result and its size before sending; never touch the original |
| Where pictures come from | **All four**: Steam's screenshots, the game's own, our GR3 accepted screen pictures, and any file |

## What already exists

- **Finding screenshots**: phobos-modkit `game_files.py` (`game-files screenshots`) already lists Steam's folders
  (`userdata/<id>/760/remote/<appid>/screenshots`) and the game's own; Companion shows them on the Game Files page
  (`src/lib/gamefiles/ShotStrip.svelte`, `ShotThumb.svelte`, `PictureViewer.svelte`). Reuse the picker on the Publish page.
- **Uploading**: phobos-modkit `steam/client.py` already binds Steamworks' flat API (`StartItemUpdate`, `SubmitItemUpdate`,
  `CreateQueryUGCDetailsRequest`, ...) through the running Steam client, with no credentials.
  Companion's `src-tauri/src/publish_page.rs` picks `--via steam` or `--via steamcmd`.

## Work (agent's plan, for the owner to revise)

1. **phobos-modkit** (game-free, every game):
   - Bind `SteamAPI_ISteamUGC_AddItemPreviewFile` (type `k_EItemPreviewType_Image` = 0), `RemoveItemPreview`,
     `SetReturnAdditionalPreviews`, `GetQueryUGCNumAdditionalPreviews`, `GetQueryUGCAdditionalPreview`. Check each against
     isteamugc.h before use.
   - `steam-publish gallery show <mod>`: the gallery as it is now (index, URL or file name, type).
   - Gallery plan per mod in local state: an ordered list of wanted pictures (source path, prepared copy).
   - Sending: apply the plan inside an item update, with a version upload or alone (`steam-publish gallery send <mod>`).
     Reorder = remove the pictures from the first moved one on, then add them again in order (Steam keeps add order).
   - Preparing: a too-big picture is shrunk/re-encoded into a copy (on K: per the local-data rule); report size before and after.
     **Confirm Valve's per-picture size limit** (believed about 1 MB) before choosing the target.
   - **SteamCMD cannot carry gallery pictures** (its VDF only has the single `previewfile`): refuse with plain words when
     `--via steamcmd` and the plan has gallery changes.
2. **Companion Publish page**:
   - A "Gallery" section per mod: what is on the Workshop now, the wanted order (drag and keyboard reorder: the owner prefers
     keyboard), add from the four sources, remove.
   - Each prepared picture shows its sent size; shrunk ones are marked and viewable before sending.
   - "Send pictures only" button, and gallery changes ride along with a normal send.
   - Sending stays the owner's press: agents never run a real upload.
3. GR3 source: read the accepted screen pictures from `game-runs.py` (`screens`) for the game's repository.

## Open, for the owner later

- Videos (YouTube links) and Sketchfab are other Steam preview types; left out unless asked.
