# Cross-links: addresses, and what each page reads from one

**Status (24 Nov 2026):** reference, kept current. Every place in the Companion has an address, and every move goes through the
window's trail (`AGENTS.md`). **A new page lists here the focus keys it reads, and any `tab` values.** The proposal these came
from (N1 to N3, L1 to L5, S1 to S5, 19 Nov 2026), and how each was built, is history:
[history/cross-links-proposal.md](history/cross-links-proposal.md). The second round says on one page what several know
together: [joined-statements.md](joined-statements.md). Its **About this** follows `row`, `version`, `signature` and `mod`.

## The items, by id

Code comments name these ids (`docs/cross-links.md, N1`).

| Id | What | Built |
| --- | --- | --- |
| N1 | Back and Forward: one trail of pages, games, choices and dialogs (the , and . keys) | 0.19.0 |
| N2 | Go to anything (the / key); from 0.110.0 also mods, recent commits, the Guide's whole text and Look up; Ctrl + F filters the page's own list | 0.19.0 |
| N3 | An address for every place, below | 0.19.0 |
| L1 | The log chain: a log error to its code, the change that touched it, and the backup from before it | 0.19.0 |
| L2 | A thing's own history on the Code map | 0.19.0 |
| L3 | Test rows joined to code and to the versions they wait on | 0.19.0 |
| L4 | What was I running then? on the Timeline | 0.19.0 |
| L5 | Patch badges under the Code map's picture | 0.19.0 |
| S1 | Design records joined to code | Not built: [later.md](later.md) |
| S2 | Tool kit pins on Home | 0.19.0 |
| S3 | Merges followed on the Timeline | 0.19.0 |
| S4 | Home's items as links | 0.19.0 |
| S5 | Rules joined to the checks that enforce them | Not built: [later.md](later.md) |

## N3: the address, and what each page takes from one

An address is written `dthorga://page/game?key=value`, with `dialog=code`, `dialog=stood` or (0.32.0) `dialog=picture` and
`dialog.`-prefixed fields for an open dialog (a picture's `path`, `name` and `taken`, in Unix seconds).

| Page | Keys |
| --- | --- |
| Changes | `repository`, and `changelog` or `product`; `version`, turned to (0.253.0); `page` (0.21.0); `commits`, a repository with no changelog whose commits are listed (0.53.0) |
| Picks | `pick`, as `repository/id` (0.55.0) |
| Decisions | `decision`, as `repository/id`: the card a link opened it at, marked and scrolled to (0.197.0) |
| Designs | `slice`, as `repository/id`: the slice a link opened it at, marked and scrolled to (0.197.0); `tab` (`each`, `together`), `show` (`needs`, `ready`, `waits`, `sketch`, `built`, `seen`, with commas), `order` and `repository` (0.234.0) |
| Sessions | `tab` (`next`, the first, and `work`; 0.250.0); `show` (`you`, `working`, `line`, `idle`, `off`, `unknown`): only the sessions doing that, on `work` (0.236.0); `set=up` opens Let your sessions work together (0.240.0) |
| The night's story | `time` (`12`, `24`, `168`, or a time away's beginning; none is the last time away), `show` (`landed`, `failed`, `turned`, `passed`), `session` (a session's name), `page` (0.237.0) |
| Publish | `repository`, `mod` (a mod's catalogue name), and `tab` (`page`, `note`, `steam`, `history`, `gallery` or `pictures`) |
| Code map | `repository`, `node` (a thing's id, `cs:...`, `def:...`, `lua:...`, `py:...`); `their` (another author's type or member, 0.26.0); `update` (a kept file, such as `Vehicles.dll`), `owner` (its mod's id) and `member` (one declaration's change), 0.26.0 |
| Timeline | `day` (YYYY-MM-DD) |
| Game files | `tab` (0.253.0): `files`, the first, and `starts` and `made`, each only where the chosen game has it; elsewhere the page opens as ever |
| Tests | `repository`, `row` |
| Code health | `repository`; `tab` (`guards`, `repeats`) (0.129.0) |
| Texts | `repository`, `text` (its id, as the kit names it) (0.146.0); `show` (`again`: doubted or changed since) (0.253.0) |
| Settings | `tab` (0.66.0): `look`, `games`, `folders`, `online`, `backups`, `plugins` (0.133.0; `agents` before), `publishing` (0.69.0), `ai` (0.70.0); `key` opens that setting on `folders`; `show` (`all`, `every`, `needs` or a game's id) chooses which settings `folders` lists; `panel` still lands on the tab holding it and brings it into view: `records`, `install-copies` (0.249.0), `cleanup`, `themes`, `games`, `folder` (0.240.0), `ahead` (0.116.0), `pages-kept` (0.210.0), `reopening` (0.248.0), `own-search` (0.253.0), `play` (0.256.0), `plugins` and `plugin-` with a plugin's id (0.133.0), `added-plugins` (0.134.0), `plugin-list` (0.136.0), `online` (0.37.0), `publishing` (0.69.0), `ai-programs` (0.70.0), `ai-services` (0.71.0), `editor` (0.147.0; on `setup` since 0.189.0, `look` before) |
| Mods | `tab` (0.66.0): `before`, `installed`, `textures`; `repository`, and `mod` or `changelog` (on `installed`), with `version` for About this (0.253.0); `before` (a moment) marks the newest backup from before it; `panel=settings` lands on `before` and brings the settings to look at into view (0.21.0) |
| Logs | `signature` |
| Chat | `repository` (0.74.0) |
| Memory | `watch` (a kept watch's name, such as `20261119-205419-reload-test-2`; 0.23.0) |
| Search | `q` (the words), `mode` (`letters`; whole words when none), `context` (`page`, `play`, `code`, `help`, `records` (0.253.0), `everywhere`), `from` (the page it was opened from), `view` (`group`, `all`, `records`: every match in your own; the overview when none), `source` and `group` (the group open), `page`, `unit` and `spot` (your own record being read, by a mark that holds no name; 0.253.0), and `save` (a save's name; the newest when none); 0.160.0 |
| Save explorer | `save` (a save's name; the newest when none), `place` (a part of the save by its element path), `thing` (one thing's ID) and `search` (the words searched for); 0.122.0. `view` (`mods`: each mod in the save) and `mod` (one mod's kinds); 0.124.0. `against` (another save to compare with); 0.125.0. `view` `sizes` (what fills the save, by size) and `under` (the part it is opened at); 0.167.0. A cleared key is written as "" |
| Performance | `recording` (a kept recording's name, such as `20261118-081449-after-engine-loads`; the newest when none), `look` (`callers`, `mod`, `compare` or `trend`) and `text` (the method, the mod, or the other recording, for the first three; 0.118.0) |
| Explorer | `view` (`kind`, `object` or `checks`, the live checks on the snapshot held, 0.91.0; none for the overview), `kind` (a type's full name, such as `Verse.Pawn`), with `match` (a word filter), `largest` (`yes`) and `page`; `object` (a token such as `o7`, never a memory address) with `snapshot` (the snapshot's number in this run of the program): a step back to an object from a snapshot let go says it is gone and offers the overview; `start` (`yes`: asks at once whether to take a snapshot, as Go to anything's **Look inside the running game** does) |
| Home | `tab` (0.109.0): `needs`, `recent`, `repositories`; `panel=pins` lands on `repositories` |
| Mod list | `tab` (0.220.0; the older `view` still works): `wrong`, `edit`, `sort`, `saved`, `settings`. On `edit`, `mod` (a mod's key) is chosen and scrolled to, and `copy` (a Workshop number or folder name) names one of several (0.219.0). On `settings`, `part` (`values`, `changes`, `left`) and `mod` |
| Drive space | `drive` (a drive's own id, as the kit gives it) and `folder` (a word such as `f3`, which stands for a folder in this run only, so no folder's name is in an address); 0.247.0 |
| Reports | `command`, `report`; `tab` (`questions`, `lookup`; 0.106.0); on Look up, `name` and `look` (`who`, `show`, `patched`) |
| A plugin's own page, `plugin` (0.135.0) | `plugin` (the plugin's id) and `show` (the page's name in it). Both are needed; where the page isn't there now, it says so |
| About | `tab` (0.66.0): `version`, `where`, `online`, `speed` (0.208.0), `built`, `secrets` (0.256.0); on `speed`, `opened` (the page shown version by version, or `start`) |
| Guide | `entry` (an entry's id, such as `task-go-back`; 0.34.0). Each entry opened is a step |
