# Handoff, 8 Dec 2026: "Send several at once" stalls, and three other screen notes

Written for the session that takes this up. The owner asked for the problems and the recommendations to be written down first
(8 Dec 2026), then gave the go.

**Where it stands:** A, B, C and D's kit half are built (phobos-modkit 1.221.0, Companion 0.165.1). E and D's Companion half
("Open run logs") are built in 0.165.2, along with the Setup note's fix (below). **F (a Stop button) and the Publish layout are
left**: the layout goes to ChatGPT first as a design brief, `docs/history/brief-2026-12-08-publish-layout.md`.

## The owner's report

Screen note `20261208-101439` ("something's off"), Publish (RimWorld), Companion 0.165.0, 2026-12-07T23:14:47Z:
**"It keeps stalling here :/"**. It is a repeating fault, not a one-off.

The note's picture shows:

- **Send several at once** stuck on "Sending PhobosFramework 0.548.0 (1 of 2)", with the bar just past the start of "1 of 3".
- The batch plan says PhobosFramework 0.548.0 and PhobosVehicles 0.147.0 **"Goes up"**, and PhobosRadioFramework 0.336.0 is
  **"Left out"** because its work is not committed (correct).
- The Framework card says at the same time **"Not ready to send: generated release notes are stale; write them again"**.

Afterwards, `config/workshop-publishing.json` in phobos-rimworld still records Framework as `0.545.0` and Vehicles as
`0.146.0`, so **nothing reached Steam**. Companion kept no log of the run.

## What the code does (observed, by reading the code)

The batch is the kit's `steam-publish batch-run` (`phobos-modkit/python/phobos_modkit/steam/publish/batch.py`, `run()`),
started by Companion's `publish_page.rs` `batch_run`. For each mod it does four things in order:

1. **Build**, with `upload.build()`. The rimworld build command (`config/workshop-publishing.json`, `layout.build`) is
   `python scripts/deploy.py --build-only` **with no mod named**, so `deploy.py` force-rebuilds **every project under `src/`
   (37 csproj)**. The command runs once per batch (the `built` set), not once per mod.
2. **Write the release notes** (`notes.run(..., write=True)`). This is why the batch rightly ignores the card's "stale
   notes" warning.
3. **Prepare** (`stage.prepare`).
4. **Upload** (`upload.upload`, through `senders.py` and the Steam client in `steam/client.py`).

## The problems

| # | Problem | Evidence |
| --- | --- | --- |
| P1 | **The build is silent.** During step 1 the progress label stays on "Sending X (1 of N)". The build's output goes to stderr and never reaches the screen, so a long build looks frozen. | `batch.py` sets the label before the build. `upload.build()` sends output to `build_output()`. |
| P2 | **The build is far bigger than needed**: all 37 projects, forced, even for a batch of two mods. | `deploy.py` `--build-only` with no mods means `build(mods=None, force=True)`. |
| P3 | **Nothing limits how long it can wait.** The build has no timeout, so a hung `dotnet build` (for example on a file another session's build has locked) hangs the batch. The Steam upload may wait up to an hour (`UPLOAD_SECONDS = 3600`), with nothing shown before the first progress tick. | `upload.build()` calls `subprocess.run` with no timeout. `client.py` line 76. |
| P4 | **The page contradicts itself.** The Framework card says "Not ready to send: release notes are stale", while the batch says "Goes up" (because it writes the notes itself). | The screen-note picture. |
| P5 | **No record survives a stall.** When the window or the app is closed mid-run, its lines are lost. So this time the exact step it stopped at can't be confirmed. | Nothing under `%LOCALAPPDATA%\org.phobosdthorga.companion` names the run. |

**Most likely cause (the agent's reading, not confirmed):** a long build, or one blocked by another session building at the
same time (common on this machine), shown as a frozen bar (P1, P2, P3).

**Supporting evidence, seen the same day (8 Dec 2026, while this record's own commit was being checked):** the gate waited
**473 s** for another process to release the shared build lock. Then `dotnet build` hit MSB3026, "Could not copy …
PhobosFramework.Vehicles.dll … being used by another process", because the file was locked by `PhobosModKit.Assemblies`. The
batch's build runs into exactly these waits, with nothing on screen and no time limit.

## Recommendations

| # | Fix | Where | Gain |
| --- | --- | --- | --- |
| **A** | **Build only the batch's mods.** Pass the mods' names to `deploy.py --build-only`, which already takes them and builds what they reference. The kit fills `{mod}` into the build command, so the rimworld layout can name it. Better still, the batch can build once with all its mods named. | kit `batch.py`/`upload.py` + rimworld `config/workshop-publishing.json` | A handful of projects instead of 37. Probably the biggest single win. |
| **B** | **Show the build on screen**: a "Building…" stage with its live lines, and a separate "Waiting for Steam" stage before the upload's byte count starts. | kit (progress) + Companion (panel) | A slow step no longer looks like a frozen one. |
| **C** | **Time limits with a clear message**: about 10 minutes for the build (an agent default, for the owner to revise), and a short limit on Steam's start, separate from the hour allowed for the upload itself. When one runs out, that mod fails with the reason, and the batch carries on as it already does after other failures. | kit | Nothing can hang forever. |
| **D** | **Write each batch run to a log file** that survives closing the app, and show it on the Uploads tab. | kit + Companion | The next fault can be read, not guessed. |
| **E** | **Make the card match the batch**: "Release notes need writing; the batch or Prepare writes them" instead of "Not ready to send". | Companion | Removes the false alarm. |
| **F** (optional) | **A Stop button** for a running batch, which ends the current step cleanly and records it. | Companion + kit | A way out of a stall without killing the app. |

**Agent's lean:** A, B, C and D as one change (they share the build step), then E, then F. A shortens a clash with another
session's build but cannot prevent one; C makes sure such a clash fails with a reason instead of hanging.

**Until it is fixed (for the owner):** press **Build first** on the Framework card and let it finish, then **Send these 2**.
The batch still builds, but from a built tree, so it is quick. It also helps to send while no other session is building.

## The owner's other open screen notes (not yet looked into)

| Note | Page | The owner's words | Kind |
| --- | --- | --- | --- |
| `20261208-094401` | Settings (RimWorld) | "Where are the Plugins?" | question: Settings has a Plugins tab (Alt + W) |
| `20261208-032535` | Publish (RimWorld) | "It looks as if we could improve this page and its layout, visually, by quite a fair margin?" | question: brief for ChatGPT |
| `20261207-114054` | Settings (RimWorld) | "An error that needs to be looked at?" | **fixed in 0.165.2**: Setup asked the kit for `status` without `programs` |

Read each with `python -m phobos_modkit screen-notes show ID` (from `phobos-modkit/python`) and its `picture.png`. The
Publish layout note fits naturally with B, E and F above. Resolve each with `screen-notes resolve ID --how "..."` once dealt
with; the stall note is `20261208-101439`.
