# Making a plugin for D'thorga Companion

For anyone who wants to add something of their own to D'thorga Companion: a question it can answer, a page, an entry in its Guide, or
a theme. You need to be able to write a little Python for a question, and HTML and JavaScript for a page.

**The format may still change until the Companion's first full release (1.0).** A change is said in
[the changelog](../CHANGELOG.md). Say which Companion you tried yours with, in `companion.from`.

## What a plugin can do, and can't

| It can | It can't |
| --- | --- |
| Add questions to **Reports**, each answered by a Python program of yours | Change a game, a save or a repository through the Companion: its reports only read |
| Add pages of its own, drawn by your code in a frame | Reach the rest of the Companion, the person's files or the internet from a page |
| Add entries to the Guide, and themes | Take the place of the Companion's own pages, keys or Guide entries |
| Ask to know where the person's games or repositories are, to keep files in a folder of its own, to go online to addresses it names, to run programs it names | Have any of that without the person allowing it |

**It works with any game.** Name a game's id in `plugin.json` when your plugin is only for that one.

## Quick start

You need [Python](https://www.python.org/) 3.14 or newer, and the tool kit the Companion is built on:

```text
git clone https://github.com/phobos-dthorga/phobos-modkit
cd phobos-modkit/python
python -m phobos_modkit plugins new C:/work/hello --id org.example.hello --name "Hello" --author "Your name" --page
```

That folder is a plugin that already works. Then, as often as you like:

1. **Run its program as the Companion would**: `python -m phobos_modkit plugins try C:/work/hello hello`.
2. **Ask what is wrong with it**: `python -m phobos_modkit plugins check C:/work/hello`.
3. **Pack it**: `python -m phobos_modkit plugins pack C:/work/hello`. It writes one file, ending `.dthorgaplugin`.
4. **Install it in the Companion**: **Settings**, **Plugins**, **Look at a plugin file…**. Yours is unsigned, so you are shown the
   same warning anyone else would be. You are asked again for each file you pack.

`--data-only` in place of `--page` starts one with a theme and Guide entries only, which runs nothing.
[A whole working example](../examples/plugin-repository-sizes) has a question, a page and a Guide entry. Every command and option is in
[the tool kit's own page](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/plugins.md).

## What is in one

A ZIP named `.dthorgaplugin`, made by `plugins pack` from a folder with these in it:

| Part | What it holds |
| --- | --- |
| `plugin.json` | What it is, what it adds, what it asks for, and every file with its size and SHA-256 |
| `signature` | Signs `plugin.json`, and so every file it lists |
| `themes/*.json` | Themes, held to the checks every theme is |
| `guide/*.md` | Guide entries (`task` or `term`), read by the Guide's own reader |
| `tools/` | Python programs, with any files of their own |
| `README.md`, `LICENSE`, `CHANGELOG.md` | For people to read |
| `pages/` | HTML, scripts, styles, pictures, fonts, sounds. [Pages of its own](#pages-of-its-own) |
| `author.json`, `author.signature` | Who the author is, when House D'thorga [authorised](#signing-and-being-authorised) them |

Nothing else may be in it, and names are plain letters, digits, dots, dashes and underscores. **At most** 32 MB a file, 64 MB in all and
512 files.

`plugin.json`, as you write it (packing adds `files`):

| Field | Holds |
| --- | --- |
| `format` | 1 |
| `id` | `org.example.name`: three parts or more, small letters, digits and dashes |
| `name`, `author`, `summary` | One plain line each |
| `version` | Three numbers, such as `1.0.0` |
| `companion` | `from`, the oldest Companion it fits; `before`, if it is known not to fit one |
| `asks` | `games`, `repositories` and `folder` (true or left out); `online` and `programs`, lists of `name` and `why` |
| `commands` | Each `name`, `summary`, `program` (a file in `tools/`), `game` (an id, or left out for this PC as a whole) and `reports` |
| A report | `effect` (`reads`, or `reads-online` when it asks to go online), `question`, and as needed `name`, `surface`, `waits`, `top`; `scope: "machine"` when the command is for no game. One with no `question` is not listed on Reports: it is for the plugin's own page |
| `pages` | Up to eight: each `name` (small letters, digits and dashes), `title` (up to 32 characters, for the page list), `file` (an `.html` file in `pages/`) and, for one game only, `game` |

**Gotchas:**

- **Every change is a new `version`.** A signed version can never be changed under its number, even after it was removed.
- **Ask for as little as you can.** The card lists all of it, and a newer version that asks for more stops until the person allows it.
- **Your words are shown as plain text**, on one line, so no Markdown in `name`, `summary` or `question`.

## Programs

Each of your commands is a Python file in `tools/`. The Companion runs it with its own Python, in a process of its own, when the person
presses its question.

- **It is told what was allowed, on standard input**, as JSON: `companion`, `plugin`, `folder` (your own, to keep files in),
  `repositories` (`name`, `path`, `game`), `games` (`id`, `name`, `steamAppId`, `places`) and `input` (what your page sent, or null).
  What you did not ask for is empty.
- **It answers on standard output** with a report. `plugins new` writes one to copy: it uses `phobos_modkit.report`, which comes with the
  Companion.
- **It has no environment and no search path**, unless you asked for `programs`.
- **Five minutes and 32 MB of answer** at most. The person can stop it, and so can closing the Companion.
- **A report that goes online** says `reads-online`, and you name each address under `asks`. It runs only just after a press, and not
  at all while the person has **Plugins** switched off under Going online.
- **Only Python's own library and the tool kit are there.** Anything else goes in `tools/` beside your program.

## Pages of its own

Put an HTML file in `pages/`, name it under `pages` in `plugin.json`, and load the Companion's two files. They are served beside every
page's own, and a plugin never packs them:

```html
<link rel="stylesheet" href="companion.css" />
<script src="companion.js"></script>
<script src="mine.js" defer></script>
```

| In the page | What it is |
| --- | --- |
| `await companion.ready` | What the Companion tells: `language`, `dark`, `colourAmount`, `colours`, `game` (`id` and `name`, or null) and `page` |
| `companion.now` | The same, as it stands now |
| `companion.onchange(hear)` | Calls `hear` when the game shown or the theme changes |
| `companion.ask(command, { report, top, input, onprogress })` | Runs one of the plugin's own reports, and gives `{ report, data }`. `input` is any JSON up to 64 KB, given to the tool on standard input as `input` |
| `--colour-text` and the rest | The theme's colours, set on the page before `ready` |

**Gotchas for whoever writes one:**

- **No scripts written in the HTML.** They must be in files. Styles may be written in it.
- **Nothing is kept between visits.** There is no storage: keep things through a tool, in the folder the plugin asked for.
- **Nothing from the internet**, not even a font. A tool with a `reads-online` report fetches, and only within a moment of a press
  in the page.
- **Four requests at once** at most, each held to the same five minutes as any other.
- **What a tool is told by its page is not to be trusted** more than anything typed: the example looks a repository up by name among
  those it was given, and never takes a path.
- **Put what you show in as text, never as HTML.** A mod or a repository may be called anything.
- **Escape gives the keyboard back** to the Companion, unless the page uses it and says so with `preventDefault()`.
- **It must work by keyboard and be readable in High contrast.** `companion.css` starts it off; the Companion does not check.

`examples/plugin-repository-sizes/pages/` is a whole working page.

## Guide entries and themes

- **`guide/task-something.md` or `guide/term-something.md`**: the same form as [the Companion's own](guide-entries.md). Links reach your
  own entries and the Companion's, and any other is left as its words.
- **`themes/night.json`**: the same form as [the Companion's own](../themes). Its id is your own, and its colours must be readable: one
  that fails the Companion's checks stops the whole plugin.

## Signing, and being authorised

**You don't need to sign anything.** An unsigned plugin works, behind a full warning if it runs anything, and it never updates by itself.

**An authorised author's plugins show a plain card in place of the warning**, may be on the public list, and update by themselves from
it. House D'thorga decides who, one by one; nothing is promised.

1. **Make a key of your own.** With [Node.js](https://nodejs.org/) installed: `npm install -g @tauri-apps/cli`, then
   `tauri signer generate -w my-plugins.key`. It asks for a password and writes `my-plugins.key` and `my-plugins.key.pub`. **Never share
   the first, and keep a copy of it**: without it you can't sign a newer version.
2. **Ask, with an [issue](https://github.com/phobos-dthorga/phobos-companion/issues)**: your name as people should see it, what your
   plugins' ids begin with (two words or more, such as `org.example`), a link to a plugin of yours and its source, and the one line in
   `my-plugins.key.pub`.
3. **You get back a small file ending `.author`.** Pack with both:
   `python -m phobos_modkit plugins pack C:/work/hello --sign my-plugins.key --author-card org.example.author`.

**The public list** is in this repository's `plugins/` folder. Ask for your signed plugin, or a newer version of it, to be put on it with
an issue or a pull request.

**A plugin can be withdrawn**, and so can an author's key: if one does harm, it stops working for everyone, with the reason shown. If
your own key is ever stolen, say so at once, in the same place.

## Before you share it

- **Try it by keyboard, and in the High contrast theme.** Nothing checks that for you.
- **Put a `LICENSE` and a `README.md` in it**, and a link to where its source can be read: people are trusting you with their computer.
- **Say what it sends**, if it goes online, and to whom.
- **Don't put House D'thorga's name on it**, or anyone else's but your own.
