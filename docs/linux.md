# The Companion on Linux: what works, and what does not yet

**Status (1 Jan 2027, 0.255.0): a preview.** Each release since 0.255.0 brings one file for Linux, an AppImage, beside the installer for Windows. The
owner's choice, by card, 1 Jan 2027: "As a preview", with a list of what does not work yet. This page is that list.
The released file was started in Ubuntu 24.04 and Debian 12, on a screen nobody saw; **no person has worked with it on a Linux desktop so far**. Tell us what goes wrong:
[open an issue](https://github.com/phobos-dthorga/phobos-companion/issues).

## Get it

1. Download `DthorgaCompanion_x86_64.AppImage` from the [latest release](https://github.com/phobos-dthorga/phobos-companion/releases/latest) and put it
   where it can stay, such as a folder **Apps** in your home.
2. **Allow it to run**: right-click it, **Properties**, **Executable as Program**; or `chmod +x DthorgaCompanion_x86_64.AppImage`.
3. Double-click it. The first start copies its own Python and tools into your home folder, so it takes a few seconds longer.

**It needs git**, from your distribution, and no administrator. A few pages about code also need the .NET 10 runtime: Settings, **Setup** says which, and
fetches it. It brings everything else.

- **For**: Ubuntu 22.04, Debian 12, and newer systems like them, on a 64-bit Intel or AMD processor.
- **"Cannot mount AppImage, please check your FUSE setup"**: install your distribution's `fuse3`, or start it with `--appimage-extract-and-run`.
- **Nothing opens, and a terminal says "Couldn't open libGLESv2.so.2"**: install `libgles2` (on Debian and Ubuntu). Every desktop that Debian's installer
  offers brings it; a system put together by hand may not.
- **To remove it**: delete the file. What it kept is in `~/.local/share`, in the two folders whose names begin with `org.phobosdthorga.companion`.

## What works

| Part | On Linux |
| --- | --- |
| Agent sessions, claims, the line for heavy work, landings, the night's story | The same as on Windows |
| Your projects: changes, code, records, decisions, tests | The same |
| Updates | The file is replaced by the new version where it lies, under the same name. That needs a folder you may write in; anywhere else it says it can't |
| By the clock | A click on its icon shows a menu, with **Open D’thorga Companion** and **Quit**. Needs a desktop that shows such icons. **GNOME shows them only with an extension**, which Ubuntu comes with and Debian does not. Without the icon, start the Companion again to open its window |
| **Start when you log in** | One small file in your autostart folder, which your desktop's own settings show too |
| Keys for AI services, and a mail password | In your desktop's keyring. With none, an AI service's key can come from an environment variable; a mail password has nowhere to be |
| A game's own tools | Fetched when you switch its plugin on, in a build for Linux |

## What does not yet

| What | Why |
| --- | --- |
| Setting up your sessions with one command | The page doesn't offer it. Copy the lines instead, which do the same |
| Measuring a running game, its memory and its crash dumps | Those tools read Windows' own records |
| Knowing that you are away from the keyboard | Read on GNOME, or with `xprintidle`. Elsewhere it says it can't tell |
| Fetching Steam and ilspycmd for you | It shows their pages |
| Visual Studio's add-on | Visual Studio is on Windows only |
| A plugin's page that never stops working | It holds up the whole window until you close it. On Windows only the page itself stops. **Add only plugins you trust** |
| Ending what it started when it crashes | Closing it does end them; a crash can leave a reading at work |
| Packages (deb, rpm, Flatpak), and ARM processors | Not made. Only an AppImage can update itself |

## How the window is kept off the network

[privacy.md](privacy.md) promises that what draws the window has no network at all. On Windows one of the engine's own start words holds that.
WebKitGTK, which draws it on Linux, has no such word, so two things stand in its place, beside the page's own rules:

- **Every connection of the window's engine is sent to an address on this computer where nothing listens** (`by_the_clock::offline`).
- **A second way in is closed.** WebKitGTK gives each frame, a plugin's too, a channel to the program, where only a secret key would stand in the way.
  The Companion never uses it, so it is taken away (`by_the_clock::close_side_door`).

**Proved by attacking it**: `src-tauri/tests/frame_trial.rs` runs a hostile page in the real engine three times. With no locks it gets out, which shows that
the attacks work; with the network lock alone nothing reaches the network; with every lock, none of its 59 attempts gets out. GitHub runs it for each commit.

## How it is built

| Part | How |
| --- | --- |
| The build | `npm run installer` on Linux makes the AppImage; each system builds only its own. Build output goes to `CARGO_TARGET_DIR` |
| The system it is built on | **The oldest that GitHub still offers** (`ubuntu-22.04`), since an AppImage runs on systems as new as the one it was made on, or newer |
| Python | [python-build-standalone](https://github.com/astral-sh/python-build-standalone), pinned by its checksum, with what the kit never uses left out |
| Where its tools stay | An AppImage opens at a new place each time. So `carried.rs` copies its Python and kit once per version to a folder beside the data folder, always the same one, since what people copy into Claude Code names it |
| What it starts | An AppImage sets words meant for its own libraries, and git or an editor started with them can fail. `process::hide_console` takes them away from every program it starts |
| Settings of its own | `src-tauri/tauri.linux.conf.json`; a test holds its page rules equal to those for Windows |
| Licences | `scripts/linux-licences.py` lists what the AppImage carries where the installer carries something else. The system's libraries bring theirs in `usr/share/doc` |
| The release | `.github/workflows/release.yml` builds both, and a third job puts them into one draft. **The update key is in no step that makes the AppImage**, only in the one that signs it after: making one runs programs fetched from their makers' newest build. **With either missing there is no draft** |
| The checks | The `linux` job of `.github/workflows/verify.yml`: lints, the host's tests, and the trials in the real engine |

**When GitHub takes `ubuntu-22.04` away**: build inside a `debian:12` container on the newest Ubuntu. Never move to a newer Ubuntu without saying here which
systems are left behind.

## Agent choices, owner to revise

- **An AppImage first**, since the updater can replace nothing else on Linux.
- Its name on the release has no version, as an update puts the new one under the old name.
- It adds itself to no menu of programs; tools such as Gear Lever do that.
- No workaround is shipped for the blank window some NVIDIA cards show with this engine, until somebody sees one. If you do, try
  `WEBKIT_DISABLE_DMABUF_RENDERER=1` before its name, and tell us.
