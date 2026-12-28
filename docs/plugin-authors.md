# Making a plugin for D'thorga Companion

**How to add something of your own to D'thorga Companion**: a question it can answer, a page, an entry in its Guide, a
theme, a chart, a language. You need a little Python for a question, and HTML and JavaScript for a page. **[Charts, languages and where
a game keeps its files](#without-code-charts-languages-and-games) need no programming at all.**

**The format may still change until the Companion's first full release (1.0).** A change is said in
[the changelog](../CHANGELOG.md). Say which Companion you tried yours with, in `companion.from`.

## What a plugin can do, and can't

| It can | It can't |
| --- | --- |
| Add questions to **Reports**, each answered by a Python program of yours | Change anything with a report: those only read |
| [Join Home and the Atlas](#home-and-the-atlas): say something there, which the Companion draws | Choose how it looks, or say it where nobody would see whose it is |
| Have [settings](#settings), drawn and kept by the Companion | Keep a password in one |
| Have reports [run by themselves](#working-by-itself) | Do it before the person said how often, change anything that way or spend money |
| Do [jobs](#jobs-that-change-something): put files in the person's repositories, offer picks, use a paid service | Do one without the person seeing its whole plan and saying yes, every time |
| [Have AI services asked](#asking-ai-services) for a job's words, pictures and sounds, with the person's own keys | See a key, or have anything asked that the plan didn't show |
| Add pages of its own, drawn by your code in a frame | Reach the rest of the Companion, the person's files or the internet from a page |
| Add [charts, languages, and where a game keeps its files](#without-code-charts-languages-and-games), with no code | Have any of those run something, or name a full path on a PC |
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

Whole plugins to copy from:

- [A whole working example](../examples/plugin-repository-sizes): questions, a page, a job, settings, a note for Home and a Guide
  entry.
- [Another](../examples/plugin-without-code): two charts, a language and a game's places, and no code.
- [A third](../examples/plugin-asks-ai): asks AI services.
- [A real one](../own-plugins/art-and-sound): nearly all of it. Pictures and sounds, from asking to the file in the mod.

Every command and option is in [the tool kit's own page](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/plugins.md).

## What is in one

A ZIP named `.dthorgaplugin`, made by `plugins pack` from a folder with these in it:

| Part | What it holds |
| --- | --- |
| `plugin.json` | What it is, what it adds, what it asks for, and every file with its size and SHA-256 |
| `signature` | Signs `plugin.json`, and so every file it lists |
| `themes/*.json` | Themes, held to the checks every theme is |
| `guide/*.md` | Guide entries (`task` or `term`), read by the Guide's own reader |
| `charts/*.json`, `words/*.json`, `games/*.json` | [Charts, languages and games](#without-code-charts-languages-and-games): up to 32 of each |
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
| `asks` | `games`, `repositories` and `folder` (true or left out); `online` and `programs`, lists of `name` and `why`; `changes`, `money` and `ai`, one line each of why a job needs it |
| `commands` | Each `name`, `summary`, `program` (a file in `tools/`), `game` (an id, or left out for this PC as a whole), `reports` and `jobs`. A command needs one or the other |
| A report | `effect` (`reads`, or `reads-online` when it asks to go online), `question`, and as needed `name`, `surface`, `waits`, `top`; `scope: "machine"` when the command is for no game; `itself: true` when it may run by itself. One with no `question` is not listed on Reports: it is for the plugin's own page |
| A job | `name` (small letters, digits and dashes), `title` (what its button says) and `online: true` when it goes online. Up to 16 a command |
| `settings` | Up to 24. [Each kind](#settings) |
| `pages` | Up to eight: each `name` (small letters, digits and dashes), `title` (up to 32 characters, for the page list), `file` (an `.html` file in `pages/`) and, for one game only, `game` |

**Gotchas:**

- **Every change is a new `version`.** A signed version can never be changed under its number, even after it was removed.
- **Ask for as little as you can.** The card lists all of it, and a newer version that asks for more stops until the person allows it.
- **Your words are shown as plain text**, on one line, so no Markdown in `name`, `summary` or `question`.

## Programs

Each of your commands is a Python file in `tools/`. The Companion runs it with its own Python, in a process of its own, when the person
presses its question.

- **It is told what was allowed, on standard input**, as JSON: `companion`, `plugin`, `folder` (your own, to keep files in),
  `repositories` (`name`, `path`, `game`), `games` (`id`, `name`, `steamAppId`, `places`), `input` (what your page sent, or null), `settings`
  (each by its name, as it stands) and `by_itself` (true when nobody pressed anything).
  What you did not ask for is empty.
- **It answers on standard output** with a report. `plugins new` writes one to copy: it uses `phobos_modkit.report`, which comes with the
  Companion.
- **It has no environment and no search path**, unless you asked for `programs`.
- **Five minutes and 32 MB of answer** at most. The person can stop it, and so can closing the Companion.
- **A report that goes online** says `reads-online`, and you name each address under `asks`. It runs only just after a press, and not
  at all while the person has **Plugins** switched off under Going online.
- **Only Python's own library and the tool kit are there.** Anything else goes in `tools/` beside your program.

## Home and the Atlas

**Your report says what is so, and the Companion draws it**, so it stays readable and works by keyboard. Name the page in the report's
`surface` in `plugin.json`, and put the facts in `data` beside the report:

```python
print(envelope_text("relays", report, data={"home": [{"title": "A relay is weak", "text": "North ridge is at 12 %."}]}))
```

| `surface` | `data` | When it shows |
| --- | --- | --- |
| `home` | `home`: up to 3 notes, each a `title`, and as needed a `text` of one line and `attention: true` for one that comes first | Whenever the report has run, until it runs again. Your plugin's name and the time stand under it |
| `atlas` | `atlas`: `places`, each a `title` and `at`, and as needed `kind`, `detail` and `role`; and `lines`, each a `title` and `through` (2 to 500 points), and as needed `kind` and `role` | While its button over the map is pressed in |

`at`, and each point in `through`, is a tile's number as the game's save has it, or `[longitude, latitude]` in degrees. `role` says what a
thing means, and the theme has its colour: `accent`, `observed`, `comparison`, `risk`, `success` or `neutral`.

**Gotchas:**

- **A note may open one of your own pages** (0.143.0): `"page": "overview"`, the page's `name`. Home then has **Open its page** beside it.
- **A note on Home is for something that waits for the person.** Home counts it. **Give an empty list when nothing waits**, which takes your
  last notes away.
- **An Atlas report needs a `game` and a `question`**: the question is what its button says.
- **At most 2,000 places and 200 lines.**
- **Facts that don't fit the form fail the report**, with the reason. `plugins try` checks them first.

## Settings

**List them in `plugin.json`, and the Companion draws, checks and keeps them.** Each has a `name` (small letters, digits and dashes), a
`title` and, if it needs one, a `help` line.

| `kind` | Also needs | Your program is told |
| --- | --- | --- |
| `switch` | `default`, true or false | true or false |
| `choice` | `default`, and 2 to 12 `choices`, each a `name` and a `title` | The name chosen |
| `number` | `default`, `least` and `most`, all whole, and `unit` if it has one | The number |
| `text` | `default`, which may be `""` | Up to 200 characters on one line |
| `folder` | Nothing | The folder the person picked, or null |

**Never ask for a password or a key in one**: they are kept as plain text. Try them with `--setting limit=200`.

## Working by itself

**Mark a report `itself: true`, and the person may let it run each hour, every 6 hours or once a day.** It starts off, and your plugin can't
switch it on.

- **It suits a report for Home.** Nobody sees any other kind's answer until they ask.
- **It only runs while the Companion is open**, about when its time comes.
- **A `reads-online` one also needs Plugins on** under Going online.
- **If a new version asks for more, or would run more by itself, it stops** until the person chooses again.

## Jobs that change something

**A job runs twice.**

1. Your program says what it would do, and changes nothing.
2. The Companion shows the person all of it.
3. Once they say yes, your program runs again and does that.

| Run | Arguments | `job` on standard input | What to answer in `data` |
| --- | --- | --- | --- |
| The plan | `<job> plan --json` | `name`, `step: "plan"` | `plan`, below |
| The job | `<job> do --json` | `name`, `step: "do"`, `plan` as you gave it, `out`, an empty folder, and `answers`, what [AI services](#asking-ai-services) answered | `said` (a few lines), `spent` (such as `"0.80"`), `picks`; each may be left out |

| In the plan | What it is |
| --- | --- |
| `does` | What it would do: 1 to 40 plain lines |
| `minutes` | The longest it may take, up to 1440. **It is ended then** |
| `files` | Each file it would put in place: `repository` (its name on the list) and `path`. Needs `asks.changes` |
| `picks` | Each question it would offer on the Picks page: `repository`, `id`, `title`. Needs `asks.changes` |
| `cost` | The most it could cost: `most` (such as `"1.50"`) and `currency` (such as `USD`). Needs `asks.money` |
| `requests` | What to ask AI services for. Needs `asks.ai`. [Each kind](#asking-ai-services) |
| `own` | Anything you want handed back when it is done, up to 256 KB |

**Gotchas:**

- **Never write into a repository.** Make each file at `out/<repository>/<path>`, and the Companion puts it in place and keeps what it
  replaced. A file you didn't plan is left out, and the person is told.
- **If the job fails, nothing is put in place.** Keep costly work in your own folder (`asks.folder`) as you make it, and use it next time.
- **A file's path is plain letters, digits, dots, dashes and underscores**, with no spaces, at most 15 folders deep, and no name that
  begins with a dot, so `.git` and `.github` can't be reached.
- **What the plan said is what must happen.** Work everything out while planning, and put it in `own`.
- **The yes waits 30 minutes**, is for one run, and is refused if a file it would replace changed meanwhile.
- **Each pick you planned is named again in the job's answer**: `repository` and `id` as in the plan, `kind` (`picture` or `sound`) and
  `tries`, each with an `id`, a `label` and either `path`, a file in the repository, or `own`, one in your own folder. A try may have
  `also` (0.143.0): up to four more files to look at or hear beside it, each with a `label` and `path` or `own`. `context` may be there
  too, and `inUse` and `slot`, each **one file of the repository with its ending, never a folder**:
  [the kit's page on picks](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/picks.md) says what each is. A pick that is
  refused is shown to the person, with the reason and its files.
- **For an AI service, let the Companion ask**: [below](#asking-ai-services). For any other paid service you bring your own key, under
  `asks.money`. Keep nothing in your folder you would not want read.
- **From your page:** `companion.plan(command, job, { input, onprogress })`. It gives `{ id }` once they said yes, and null when they said no.
- **Try it without a repository being touched**: `plugins try C:/work/hello draw icons --repository my-mods=C:/work/my-mods` plans it. Adding
  `--do --into made` does it, **and really spends what it spends**.

## Asking AI services

**List what to ask in the plan, and the Companion asks it for you**, with the person's own keys. They see every word, every picture sent and
the most it can cost before they say yes. Then your program starts, with the answers as files. **You never see a key, and need none.**

Say why under `asks.ai` in `plugin.json`, and put `requests` in the plan:

```python
"requests": [
    {"id": "names", "makes": "words", "prompt": "Name ten kettles.", "instruction": "One name on each line.", "most_tokens": 2000},
    {"id": "kettle", "makes": "picture", "with": "fal/nano-banana-2", "prompt": "A copper kettle.", "width": 1024, "height": 1024, "tries": 3},
    {"id": "whistle", "makes": "sound", "with": "elevenlabs/sound-effects", "prompt": "A kettle starts to whistle.", "seconds": 4},
]
```

| Field | For | What it is |
| --- | --- | --- |
| `id` | All | Its name in the answers: small letters, digits, dots, dashes and underscores. Each once |
| `makes` | All | `words`, `picture` or `sound` |
| `prompt` | All | What is asked, up to 32 KB. Lines and tabs may be in it |
| `tries` | All | How often it is asked, 1 to 8. It is 1 when left out. **Each is paid for** |
| `instruction` | Words | How to answer, up to 8 KB, or left out |
| `most_tokens` | Words | The longest answer, 1 to 16,000. **Some models think first, and that counts too**: give a short answer 2,000 |
| `with` | Pictures and sounds | Who makes it, from the table below |
| `width`, `height` | Pictures | 64 to 4096. **What comes may be larger**, so shrink it yourself. A shape or size the maker doesn't offer is refused when the job is planned |
| `quality` | Pictures | `low`, `medium` or `high`, or left out. OpenAI's alone have it |
| `go_by` | Pictures | Up to 16 pictures sent with it: `{"repository", "path"}`, which needs `asks.repositories`, or `{"own"}`, one in your own folder. PNG, JPEG or WebP, and 20 MB together |
| `seconds`, `loop` | Sounds | 0.5 to 30, and true for one that can go round and round |

| `with` | Makes | Good to know |
| --- | --- | --- |
| `openai/gpt-image-2.6-sunburst`, `openai/gpt-image-2.6-flare` | Pictures | Up to 16 to go by. Sides that divide by 16, and at least 655,360 pixels in all. The price shown is the same at each quality |
| `openai/gpt-image-2` | Pictures | The same sizes. **OpenAI ends it on 10 February 2027** |
| `fal/nano-banana-2`, `fal/nano-banana-pro` | Pictures | Up to 14 to go by. A set price for each size |
| `fal/flux-3-edit` | Pictures | Needs 1 to 10 to go by |
| `elevenlabs/sound-effects` | Sounds | An MP3 |

**Words go to whichever service the person chose**, which may be a model on their own computer. So ask plainly, and count on no one model.

When your program runs to do the job, `job.answers` on standard input has one line for each try, in the plan's order:

| Came | It holds |
| --- | --- |
| A picture or a sound | `id`, `try` (from 1) and `path`, the file. Its ending says its kind |
| Words | The same, with `text`, and `cut: true` when it was ended at its longest |
| Nothing | `id`, `try` and `problem`, why in words |

**Gotchas:**

- **Look for `problem` in each one.** The job starts if anything at all came. If nothing did, it never starts.
- **All of it is asked before your program runs**, so one answer can't decide the next question. Use a second job for that.
- **An answer is a stranger's words.** Never run it, and check it before it goes in a file that something else reads.
- **Your job may be run again on the same answers** (0.211.0): when it fails after they came, the person can finish it with them, on
  the same plan, perhaps with a newer version of your plugin. So a run that fails should leave nothing that stops the next one.
- **Copy what you want to keep** into your own folder or `out`. The answers are the Companion's, and go in time.
- **The job's `minutes` are for your program alone.** Asking takes its own time.
- **Nothing that can't be seen may be in a request**: no control marks, and no joined emoji.
- **At most 50 requests, 100 answers and 128 KB of words in a plan.** The person has to read it.
- **The Companion says a service or a maker can't be used** (no key, switched off, no price) when the job is planned, in its own words.
- **Trying it is free.** `plugins try … --do` asks nobody: it hands your program a plain picture, silence or a line of words.
  `--answer kettle=my-kettle.png` hands it a file of yours instead.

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
| `await companion.ready` | What the Companion tells: `language`, `dark`, `colourAmount`, `colours`, `game` (`id` and `name`, or null), `page`, `settings` by name, and `jobs`: your plugin's newest, each with `id`, `title` and `how` it stands |
| `companion.now` | The same, as it stands now |
| `companion.onchange(hear)` | Calls `hear` when the game shown, the theme or a setting changes |
| `companion.ask(command, { report, top, input, onprogress })` | Runs one of the plugin's own reports, and gives `{ report, data }`. `input` is any JSON up to 64 KB, given to the tool on standard input as `input` |
| `companion.plan(command, job, { input, onprogress })` | Has one of the plugin's [jobs](#jobs-that-change-something) planned. The Companion shows the plan and takes the answer |
| `--colour-text` and the rest | The theme's colours, set on the page before `ready` |

**Gotchas for whoever writes one:**

- **No scripts written in the HTML.** They must be in files. Styles may be written in it.
- **Nothing is kept between visits.** Your page is closed when the person leaves it, and there is no storage: keep things through a
  tool, in the folder the plugin asked for.
- **Nothing from the internet**, not even a font. A tool with a `reads-online` report fetches, and only within a moment of a press
  in the page.
- **Four requests at once** at most, each held to the same five minutes as any other.
- **What a tool is told by its page is not to be trusted** more than anything typed: the example looks a repository up by name among
  those it was given, and never takes a path.
- **Put what you show in as text, never as HTML.** A mod or a repository may be called anything.
- **Escape gives the keyboard back** to the Companion, unless the page uses it and says so with `preventDefault()`.
- **It must work by keyboard and be readable in High contrast.** `companion.css` starts it off; the Companion does not check.

`examples/plugin-repository-sizes/pages/` is a whole working page.

## Without code: charts, languages and games

**A plugin of these alone runs nothing**, so there is nothing to allow and no warning to read. They need Companion 0.141.0 or newer: say so in
`companion.from`.

### A chart from a report there is

One file in `charts/` is one question on Reports. The Companion's tool kit runs one of its own reports, takes a table from it and does your
sums:

```json
{
  "question": "How much of the start is each mod's doing?",
  "game": "rimworld",
  "reads": { "command": "rimworld-startup", "report": "summary" },
  "label": "Mod",
  "columns": [{ "name": "seconds", "heading": "Median (s)" }],
  "sums": [
    { "name": "all", "title": "All mods together", "unit": "s", "do": "total", "of": ["seconds"] },
    { "name": "share", "title": "Share", "unit": "%", "do": "divide", "of": ["seconds", "all"], "times": 100 }
  ],
  "by": "seconds",
  "first": 20,
  "charts": [
    {
      "title": "The slowest mods to load",
      "description": "Each mod's share of the time all mods took together, the largest first.",
      "kind": "bar",
      "unit": "%",
      "shows": [{ "of": "share", "title": "Share of the time", "role": "accent" }]
    }
  ]
}
```

| Part | What it is |
| --- | --- |
| `reads` | The tool kit's `command` and `report`. `python -m phobos_modkit manifest` lists them. It must be one Reports lists for the same `game`; leave `game` out for one about this PC as a whole |
| `table` | The heading its table stands under, when more than one has your columns |
| `label` | The heading of the column that names each row |
| `columns` | Each column you take, by its `heading` in the table, and the `name` you give it |
| `sums` | Each a `name`, a `title`, a `unit` if any, what it does and what it is `of`: columns, or sums that stand before it |
| `do` | `add` or `multiply` (2 to 8), `subtract` or `divide` (2, in order), `scale` (1, by `times`), or `total` (the whole column's, on every row). `divide` may have `times` too |
| `by`, `first`, `backwards` | What to sort by, the largest first; how many rows to keep (30 if left out, at most 100); `true` for a report that lists the newest first |
| `charts` | Up to 8: `kind` (`bar`, `line` or `area`), `title`, `description` (read aloud in its place), `stacked`, `unit`, and what it `shows`, each with a `role` as [on the Atlas](#home-and-the-atlas) |

**Try it:** `python -m phobos_modkit plugins chart C:/work/hello/charts/share.json`. **A missing number is never counted as 0**, and neither is one
divided by 0: those rows have a gap.

### The Companion in another language

One file in `words/`: `locale` (`de`, `pt-BR`), `name` (as its speakers write it) and `messages`. The person chooses it under **Settings**,
**Look and keys**, **Language**.

1. In the Companion, go there and press **Copy every message, to translate**, or take `messages` from
   [locales/en-AU.json](../locales/en-AU.json).
2. Translate the words, and nothing in `{ }`. **You need not do all of them**: those you leave out show in English.
3. **Check it:** `python -m phobos_modkit plugins check C:/work/hello --english en-AU.json`.

- **Keep every blank**, such as `{ $count }`, and add none. A message whose blanks differ shows in English.
- **Counts follow your language**: give `[one]`, `[few]`, `[many]` and `*[other]` as it needs them. Choices that aren't counts, such as `[yes]`,
  keep their names.
- **A line after the first begins with a space.**
- **Until someone the Companion trusts signs your plugin, every warning, and every question whose answer can cost the person something, stays in
  English.**
- The Guide, and what the tools and the program answer, can't be translated yet.

### Where a game keeps its files

One file in `games/`, for **Game files**, **Logs** and **Add a game**:

```json
{
  "id": "barotrauma",
  "name": "Barotrauma",
  "steam_app_id": 602960,
  "places": { "saves": { "in": "local", "path": "Daedalic Entertainment GmbH/Barotrauma" } }
}
```

- **The places** are `data`, `saves`, `screenshots` (folders) and `log` (a file ending `.log` or `.txt`). Name at least one.
- **`in` is** `locallow`, `local` or `roaming` (the three in `AppData`), `documents`, `saved-games`, `home` (the person's own folder) or `install`
  (the game's).
- **Give the Steam number**: it is how the Companion knows the game, whatever id the person gave it.
- **The person's own list comes first**, and the Companion never writes where you say.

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
