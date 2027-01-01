# Third-party notices

No third-party code is copied into this repository. These packages are downloaded when it is built, at the versions
`package-lock.json` and `src-tauri/Cargo.lock` pin; their licences are as their authors publish them, read from each installed
package on 9 November 2026. Nothing from any game is included.

**The complete inventory, with every licence text, travels with the program** (from 0.216.0): `runtime/licences/THIRD_PARTY_LICENCES.txt`
in its install folder, and About's Built with tab. It is made from the lock files when the installer is built, as
`config/licence-texts.json` says; the gate fails when a package has no text. This page says why each main library is used.
**Releases before 0.216.0 carried this page's names and licences at most, not the texts.**

## In the program

| Package | Licence | Why it is used |
| --- | --- | --- |
| [Tauri](https://tauri.app/) (`tauri`, `tauri-build`, `@tauri-apps/api`) | MIT OR Apache-2.0 | The desktop window and the host |
| [Svelte](https://svelte.dev/) | MIT | The window's interface |
| [Tauri's dialog plugin](https://github.com/tauri-apps/plugins-workspace) (`tauri-plugin-dialog` 2.8.4, with `tauri-plugin-fs` 2.7.1, which it needs) | MIT OR Apache-2.0 | Windows' own folder and file pickers on the Settings page (0.29.0). Only `src-tauri/src/pick.rs` uses it, from the host, so the window is given no permission of its own; it answers with a path and nothing more. Chosen over a picker of our own because the system's dialog is the one people know, with its address bar and keyboard use, and Tauri keeps it working on each Windows |
| [Tauri's global shortcut plugin](https://github.com/tauri-apps/plugins-workspace) (`tauri-plugin-global-shortcut` 2.4.1) | MIT OR Apache-2.0 | A memory mark from the game (0.98.0): one key held with Ctrl or Alt, taken from the system only while a watch runs. Only `src-tauri/src/game_key.rs` uses it, from the host, so the window is given no permission of its own. Chosen over our own calls to each system's hotkey API because it covers Windows, Linux and macOS, and Tauri keeps it working |
| [Tauri's single instance plugin](https://github.com/tauri-apps/plugins-workspace) (`tauri-plugin-single-instance` 2.5.5) | MIT OR Apache-2.0 | Starting the Companion while it is by the clock opens the one that runs (0.246.0). Only `src-tauri/src/lib.rs` names it; what it does then is `by_the_clock.rs` |
| [tray-icon](https://github.com/tauri-apps/tray-icon) (`tray-icon` 0.25.1, with `muda` 0.20.0 for its menu), a part of Tauri switched on | MIT OR Apache-2.0; `muda` Apache-2.0 OR MIT | The icon by the clock and its menu (0.246.0). Only `src-tauri/src/by_the_clock.rs` uses it |
| [Tauri's updater plugin](https://github.com/tauri-apps/plugins-workspace) (`tauri-plugin-updater` 2.14.1) | MIT OR Apache-2.0 | The updater (0.85.0, `docs/releases.md`): reads `latest.json` from the latest published GitHub release, checks a newer installer's signature against the owner's public key, and runs it. Only `src-tauri/src/updates.rs` uses it, from the host, so the window is given no permission of its own. Chosen over an updater of our own because checking a signed update and handing over to Windows' installer is exactly what it is for, and Tauri keeps it working on each Windows |
| [sysinfo](https://github.com/GuillaumeGomez/sysinfo) (`sysinfo` 0.40.1, its `system`, `disk` and `network` parts only) | MIT | The status bar's system activity (0.86.0): the whole computer's CPU, memory, disk and network, and the Companion's own processes', read once a second on a thread of the host's (`companion_core::activity`). Chosen over our own calls to each system because it reads all four on Windows, Linux and macOS alike, and it is widely used |
| [csv](https://github.com/BurntSushi/rust-csv) (`csv` 1, which Phobos Scope's core brings, with `csv-core` and `ryu`) | Unlicense OR MIT; `ryu` Apache-2.0 OR BSL-1.0 | Part of Phobos Scope's core; the Companion writes no CSV with it |
| [windows-rs](https://github.com/microsoft/windows-rs) (`windows` 0.62.2, on Windows only, its foundation, security and job object parts) | MIT OR Apache-2.0 | A reading ends with the Companion even when it crashes (0.205.0): Windows' job objects. Only `src-tauri/core/src/process.rs` uses it. Tauri already carried it |
| [rustix](https://github.com/bytecodealliance/rustix) (`rustix` 1.1.6, on Linux and macOS only) | Apache-2.0 WITH LLVM-exception OR Apache-2.0 OR MIT | Ending a program with all it started (0.255.0). Only `src-tauri/core/src/process.rs` uses it. Chosen over the system's `kill` program, which in Ubuntu 24.04 can end everything a person has running. Tauri already carried it |
| [webkit2gtk](https://github.com/tauri-apps/webkit2gtk-rs) 2.0, `gio` and `cairo-rs` 0.18 ([gtk-rs](https://gtk-rs.org/)), on Linux only | MIT | Keeping the window off the network there, and a picture of it (0.255.0). Tauri already carried them |
| [Fluent](https://projectfluent.org/) (`@fluent/bundle`) | Apache-2.0 | Words in one catalogue, with counts said properly |
| [serde](https://serde.rs/), `serde_json` | MIT OR Apache-2.0 | Reading the tools' answers |
| [Apache ECharts](https://echarts.apache.org/) (`echarts` 6.1.0), with its `zrender` 6.1.0 and `tslib` 2.3.0 | Apache-2.0; BSD-3-Clause; 0BSD | Drawing the tools' charts (read 10 November 2026). Only `src/lib/charts/echartsCore.ts` imports it, and only when a report has a chart |
| [Shiki](https://shiki.style/) (`shiki` and `@shikijs/langs` 4.6.0, with `@shikijs/core`, `@shikijs/engine-javascript`, `@shikijs/types`, `@shikijs/vscode-textmate` 10.1.0, `oniguruma-to-es` 4.3.6, `regex` 6.1.0 and `regex-recursion` 6.0.2; the rest of what it pulls in is MIT, and `@ungap/structured-clone` ISC) | MIT | Colouring code in the code viewer with VS Code's own grammars (0.76.0, read 24 November 2026; replaces highlight.js). Only `src/lib/code/shikiCore.ts` imports it, in a worker, one grammar at a time, and only when code is first shown. Its JavaScript engine is used, so nothing needs WebAssembly. Chosen because it runs the grammars VS Code runs, so code reads as it does in the owner's editor (`docs/code-reading.md`). The grammars carry their authors' licences, listed in `@shikijs/langs` |
| [Mermaid](https://mermaid.js.org/) (`mermaid` 12.4.1), with what it pulls in: d3 7.9.2 and its parts, `delaunator`, `internmap` (ISC); `d3-ease`, `d3-sankey` 0.12.3 and its own d3 parts, `rw` (BSD-3-Clause); `chevrotain` 13.2.0 and its parts (Apache-2.0); `dompurify` 3.5.1 (MPL-2.0 OR Apache-2.0, taken as Apache-2.0); `robust-predicates` (Unlicense); `khroma` 2.1.0 (MIT, in its `license` file, though its package names none); the rest MIT, among them `cytoscape`, `dagre-d3-es`, `katex`, `marked`, `roughjs`, `stylis`, `dayjs`, `lodash-es` and `@mermaid-js/parser` | MIT | Drawing the diagrams written in Markdown files, in the code viewer's Read view and the Guide (0.154.0; the owner's cards of 6 Dec 2026, read the same day: 115 packages, each one's `license`). Only `src/lib/diagrams/mermaidCore.ts` imports it, and only when a page has a diagram; it runs at `securityLevel: "strict"` with no HTML in labels, and each diagram is shown as a picture (`<img>`), where nothing in it can run or fetch anything. **`elkjs` (EPL-2.0 OR GPL-3.0), which Mermaid loads only for its optional "elk" layout, is not carried**: `vite.config.ts` points it at `src/lib/diagrams/noElk.ts`, which refuses in words. Chosen because the shared rules make every repository's diagrams Mermaid, so drawing Mermaid itself shows them as their authors wrote them |
| [html-to-image](https://github.com/bubkoo/html-to-image) (`html-to-image` 1.11.13) | MIT | Save a picture and Something's off: drawing the page into a PNG (since 0.21.0; added to these notices 19 November 2026). Only `src/lib/pictures/capture.ts` imports it, and only when a picture is taken |
| [three.js](https://threejs.org/) (`three` 0.186.1), with its addons for orbit controls and wide lines | MIT | Drawing the atlas's globe (read 10 November 2026). Only `src/lib/atlas/globeScene.ts` imports it, and only when the atlas opens |
| [ureq](https://github.com/algesten/ureq) (`ureq` 3.5.2, with `rustls` and its root certificates) | MIT OR Apache-2.0 | Asking an AI service the person chose (0.71.0, read 23 November 2026). Only `src-tauri/core/src/ai_client.rs` uses it, only on a press. Chosen over a multi-service AI library (`genai`) because two small request shapes cover every service, Claude's own API among them, with far less carried in; rustls means no system TLS library on any system |
| [keyring-core](https://github.com/open-source-cooperative/keyring-core) (`keyring-core` 1.1.0) and one store for each system: `windows-native-keyring-store` 1.1.0, `apple-native-keyring-store` 1.0.3, `zbus-secret-service-keyring-store` 1.0.1 | MIT OR Apache-2.0 | Keeping a key for an AI service in the operating system's own key store, never in a file (0.71.0, read 23 November 2026). Only `src-tauri/core/src/ai_keys.rs` uses it. The keyring project's own advice is that new programs use `keyring-core` with a store per system; the Linux store is pure Rust, so it needs no system library |
| [lettre](https://lettre.rs/) (`lettre` 0.11.27, with `rustls`; it brings `email-encoding`, `email_address`, `nom`, `quoted_printable`, `httpdate` and `mime`) | MIT; what it brings, MIT or Apache-2.0, and `quoted_printable` 0BSD | Sending a note by e-mail through the mail server the person chose (0.246.0). Only `src-tauri/core/src/note_mail.rs` uses it, only on a locked connection, and only while that kind is on |

## Carried by the installer (0.36.0)

| Package | Licence | Why it is carried |
| --- | --- | --- |
| [Python](https://www.python.org/) 3.14.10, the portable Windows build (`python-3.14.10-embed-amd64.zip`) | Python Software Foundation License (its `LICENSE.txt` travels with it, in the runtime folder) | Runs the tool kit on a PC where no Python is installed. Fetched by `scripts/installer.mjs` from python.org and checked against python.org's published SHA-256 before it is used |
| On Linux, [python-build-standalone](https://github.com/astral-sh/python-build-standalone)'s Python 3.14.11 (0.255.0) | Python Software Foundation License, and those of the libraries in it, each with its text in `runtime/licences` | The same, in the AppImage |
| On Linux, [WebKitGTK](https://webkitgtk.org/), GTK and the libraries they need, from Ubuntu's own packages (0.255.0) | LGPL-2.1 and others, each package's own in the AppImage's `usr/share/doc`; their source is Ubuntu's, under the same names | Drawing the window. They are separate files in the AppImage, so each can be replaced |
| On Linux, [the AppImage runtime](https://github.com/AppImage/type2-runtime) (0.255.0) | MIT, with libfuse (LGPL-2.1) and squashfuse (BSD-2-Clause) in it; its own words on them are in the file | Opening the one file as a folder when it starts |
| [phobos-modkit](https://github.com/phobos-dthorga/phobos-modkit), the tools' Python package at this repository's pin | MIT | Every page asks it; carried so the installed program works away from the repository it was built from. From 0.38.0 its compiled tools come too, built from its own source: the XML indexer (Rust, with the crates its `THIRD_PARTY_NOTICES.md` lists) and the assembly reader (C#, needing the .NET 10 runtime, which is not carried) |
| [pygls](https://github.com/openlawlibrary/pygls) 3.0.0, [lsprotocol](https://github.com/microsoft/lsprotocol) 2025.0.0, [cattrs](https://github.com/python-attrs/cattrs) 26.2.1, [attrs](https://github.com/python-attrs/attrs) 26.1.0 and [typing-extensions](https://github.com/python/typing_extensions) 4.16.0 (0.151.0) | Apache-2.0 (pygls), MIT (lsprotocol, cattrs, attrs), PSF-2.0 (typing-extensions); each wheel's own licence file travels with it in `runtime/site`, in its `.dist-info` folder | The tool kit's language server, for the editors' add-ons on a PC with no Python of its own. Pinned by file in the kit (`lsp/wheels.json`), fetched from PyPI's file host and checked against PyPI's published SHA-256 before use |
| [Pillow](https://github.com/python-pillow/Pillow) 12.3.0 (0.177.0) | MIT-CMU; its licence file travels with it in `runtime/site`, in its `.dist-info` folder | The tool kit's `workshop-cards draw`, for the Pictures tab on a PC with no Python of its own. The build for Windows' 64-bit Python 3.14, pinned by file in the kit (`lsp/wheels.json`) and checked against PyPI's published SHA-256 before use |
| The D'thorga Editor Link add-ons for VS Code and Visual Studio (0.151.0), from the pinned tool kit | MIT, with what each carries, and its licence texts, in its own `THIRD_PARTY_NOTICES.txt`. The Visual Studio one carries Microsoft assemblies under Microsoft's own terms, not MIT | Installed into a person's editor on their press, from Settings |
| Microsoft's Roslyn (`Microsoft.CodeAnalysis`), in the kit's names reader, and the .NET app host in front of each C# tool | MIT; Microsoft's .NET Library terms | Reads C# source for the code viewer; starts the tool |
| The WebView2 loader, inside `webview2-com-sys` | BSD-3-Clause (Microsoft) | Finds the web view Windows has |
| [NSIS](https://nsis.sourceforge.io/), with Tauri's `nsis-tauri-utils` | zlib, bzip2 and CPL-1.0; MIT OR Apache-2.0 | The installer and uninstaller are made with it |

Each game's own tools (0.137.0) are a file apart. RimWorld's carries the XML indexer's crates and, for looking inside a running game,
Microsoft's ClrMD with what it brings (MIT); their texts are in that file's `THIRD_PARTY_NOTICES.md`.

## Only to build and check it

| Package | Licence | Why it is used |
| --- | --- | --- |
| `vite`, `@sveltejs/vite-plugin-svelte` | MIT | Builds the window |
| `@tauri-apps/cli` | MIT OR Apache-2.0 | Builds the program |
| `typescript`, `@types/node`, `@types/three` | Apache-2.0; MIT; MIT | Types |
| `svelte-check` | MIT | Checks the components |
| `vitest` | MIT | Unit tests |
| `@playwright/test` | Apache-2.0 | Opens the window in a test browser |
| `@axe-core/playwright` | MPL-2.0 | The accessibility audit |
| `prettier`, `prettier-plugin-svelte` | MIT | Formatting |

## Our own

[phobos-modkit](https://github.com/phobos-dthorga/phobos-modkit), MIT, pinned as a submodule at `external/phobos-modkit`.

[Phobos Scope](https://github.com/phobos-dthorga/phobos-scope)'s core, MIT, pinned by commit in `src-tauri/core/Cargo.toml`: it records
how long the program's own pages take to open (0.208.0).

The kit optionally invokes an owner-installed [FFmpeg](https://ffmpeg.org/legal.html) to make smaller JPEG copies for Workshop
galleries. Its build's LGPL/GPL licence applies; no FFmpeg executable is bundled in the Companion.
