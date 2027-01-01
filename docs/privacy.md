# Privacy: what D'thorga Companion sends, and to whom

**The Companion collects nothing about you, and sends nothing about you by itself** unless you set up [a note by e-mail](#the-exceptions). It has no account, no analytics, no crash
reporting and no telemetry. Everything it keeps (your games list, your choices, your test verdicts, your notes) stays on your
computer, in its own folder.

## What it asks the internet, and why

It reads a few public pages, without an account or a key, so some pages can show what changed. **Each kind has its own switch in
Settings → Going online**, and About lists them too. **Off means off**: a kind switched off makes no call, even on a press.

| Kind | Asks | What for | Starts |
| --- | --- | --- | --- |
| Gate lights | `api.github.com` | Whether each of your repositories' last push passed its checks | On |
| Nightly watch | `raw.githubusercontent.com` | What your repositories' nightly runs found, read from their public results | On |
| Community lists | `raw.githubusercontent.com` | The public lists the Mod list's sorter and check read (load-order rules, Workshop requirements, version and replacement lists), once a run when over a week old, and on a press | On |
| Known problems | `raw.githubusercontent.com` | Public lists of mods known to go wrong together | On |
| Their reports | `api.github.com` | Another author's existing issues for a fault, only when you press it | On |
| Workshop pages | `api.steampowered.com`, `steamcommunity.com`, `store.steampowered.com` | How your Steam Workshop items stand, what players say on a mod's Workshop page, and the game's and its DLCs' Steam reviews, only when you press it | On |
| Updates | `github.com` | Whether a newer Companion is published, and the installer when there is | On |
| A game's own tools | `github.com`, `raw.githubusercontent.com` | The tools only one game's modders use, such as RimWorld's, which the installer leaves out: once for each new version while that game's plugin is on, and when a newer one is on the public list | On |
| Plugins | The addresses each plugin names | Reports of plugins you added: when you press one that goes online, or as often as you let a plugin work by itself, which starts off | On |
| The public list of plugins | `raw.githubusercontent.com` | Which plugins anyone may add, which were withdrawn, and newer versions of signed ones you have: about once a day while you have a plugin installed or a game's own tools in use, and when you press it | On |
| A note by e-mail | The mail server you chose | One short mail from your account to the address you typed, saying how many things wait at this PC: at most one an hour, while you are away | **Off** |
| AI services | The AI service you chose | Help on a page, only text you were shown, only when you press Send, with your own key | **Off** |

**Open in the browser** hands a page's address to your browser (a mod's Workshop page, or the page its author names), only when you
press it; the Companion fetches nothing for it.

### The exceptions

These calls send what any web page request sends (your internet address, and which public page is asked for), and nothing about
you, your games, your mods or your files. There are three exceptions. **A note by
e-mail**, by itself once you set it up: it holds how many things wait, the time, and this PC's name if you gave it one. Your mail provider can
read it. **A plugin you added** goes online with
its own program, so what it sends is its maker's promise; you allowed its addresses one by one before it was switched on, and it does so
only on your press, or as often as you said. **The AI
services**, only on your press: they send exactly the
text shown to you first (with a text you are editing, its unsaved changes too), to the service you chose, under that service's own privacy terms. A model on your own computer (Ollama,
LM Studio) sends nothing anywhere.

**What your mods are set to is kept from every AI** until you switch on **Let AI read your mods' settings** in Settings → AI. It then sees only
true or false, a number, or one short plain word. Text, addresses, paths, and any value whose name looks like a key or a password are
hidden, and only their count is said.

## What it never does

- Its window never goes online by itself: what draws it, and a plugin's own page, has no network at all. Attacks prove it on each system.
- It times how long its own pages take to open (0.208.0), and keeps that on your computer: the names of its pages and tools, the times,
  sizes and memory, never the name of a game, a repository or a file. About shows it all.
- **Drive space** reads the names and sizes of your files, and keeps the larger ones' on this computer. Pictures and what an AI is given leave them out.
- **Sessions** shows names, folders, process numbers and times of the agent sessions on this computer, never their words. To
  know whether you are away, it asks how long ago a key or the mouse moved, never which key. Of Claude Code's settings it reads only which
  hooks are there.
- **The night's story** reads the records your agent program keeps on this computer. It takes times, a session's
  title, its folder, the files it edited, the short names of its commits and which kind of fault stopped it. **The words you and a session
  wrote are not shown, kept or sent**, but for one press: **Its last words** shows how a session ended, kept
  nowhere, covered in pictures and never given to an AI.
- **What you have half written** (a message, an answer, a note, a change not saved) is kept in this program's own folder, with the page you
  were on, until you finish it or let it go. **A password, a key or what stands in a secret box never is.** Settings, Games lists it all,
  and can turn it off. Copies of your records hold it too.
- **Search** reads agents' notes and your conversations only once you switch each on ([docs/search.md](search.md)). Agent
  sessions may search them only with a third switch, and what one finds goes to its AI service.
- It never sends your files, saves, logs, notes or pictures anywhere by itself.
- **Open in Visual Studio Code** and **Open in Chat** hand a note or a handoff to a program on your computer, filled in. That program
  sends it, under its own terms, only when you press send there.
- **Handoffs and messages** you write for a session stay in this program's own folder. The session that reads one sends it to its maker, as
  it does everything it reads.
- **Something's off** opens a GitHub issue in your browser, filled in, for you to read and send yourself; the Companion sends
  nothing, and your home folder's name is hidden in its picture.
- It holds no login for Steam or anything else but what you give it: a key for an AI service, and the password of the account that sends
  your note. Both are kept in your system's own password store, never in a file, and never shown again.
- But for that note, it never posts, uploads or publishes anything without your press and, for anything public, your yes.

## Questions

Open an issue on [the Companion's GitHub page](https://github.com/phobos-dthorga/phobos-companion/issues). This statement is
kept beside the code, and changes with it: [the changelog](../CHANGELOG.md) says when.
