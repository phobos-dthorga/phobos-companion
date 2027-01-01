# D'thorga Companion changelog

Maintained from 9 November 2026.

## [Unreleased]

## [0.257.0] - 2027-01-02

**Search finds what you chose on a question card, and the panel on the right is tidier.** The owner's answers of 2 Jan 2027, by card.

### Added

- **Search finds what you picked on a card an agent put to you**, such as "Yes", and what you typed there in place of a choice. The match says **You, on a card**
  and shows the question with it; `kind:pick` finds only those. It is part of **Your past conversations**, so it is found only while that switch is on, and by
  agent sessions only while **Let agent sessions search them too** is on as well. Neither switch was changed.

### Changed

- **What the colours mean**, in the panel on the right, is one line that opens when you press it, by mouse or by keyboard.
- **The index of your past conversations is made once more** the next time Search opens, if that switch is on: about half a minute.

## [0.256.1] - 2027-01-01

**Three small things found by starting the released Linux file in Ubuntu and in Debian.** On Windows nothing looks different.

### Fixed

- **The page list no longer breaks a word in two** where the system's letters are wide, as on some Linux desktops: the key goes under the name instead.
- **Two openings of one page kept in the same millisecond are both kept** for About, **How fast pages open**. Only a check on a very quick machine ever did that.

### Added

- **What to do on Linux when nothing opens** because a graphics part is missing, in [the page about Linux](docs/linux.md): install `libgles2`.

## [0.256.0] - 2027-01-01

**A few small surprises are hidden in the Companion, one tab names them all, and one switch turns them off.** The owner's go, 1 Jan 2027.

### Added

- **Three secrets to find.** Each answers a press or a word, and none shows itself where you work, keeps a score or reads anything of yours. Each has a still,
  plain version for a stark theme, such as High contrast, and holds still when your computer asks for less motion.
- **Secrets**, a new tab on About: how many there are and which you have found. Where each one is, and what it reads, stays folded until you press it. **Show me
  all** opens them all.
- **Play**, on Settings, **Look and keys**. New setting: **On** or **Off**, **On** at first. Off, none of the surprises is loaded.
- **The Guide says how to find them, or switch them off.**

## [0.255.0] - 2027-01-01

**The Companion runs on Linux, as a preview: each release now brings one file for it beside the installer for Windows.** The owner's go and cards of 1 Jan 2027:
"After this batch, here" and "As a preview". On Windows nothing changes but the name of one setting. slice cc-s16 of phobos-rimworld's design list.

### Added

- **A file for Linux on each release**, `DthorgaCompanion_x86_64.AppImage`: allow it to run, and double-click it. It is for Ubuntu 22.04, Debian 12 and newer
  systems like them, and brings its own Python and tools. It needs git; a few pages about code also need the .NET 10 runtime, which Settings, **Setup** shows. [What works there and what does not yet](docs/linux.md).
- **It updates itself there too**, where it lies and under the same name, if you may write in that folder.
- **On Linux its window is kept off the network as on Windows**, by two locks of its own. A hostile page in the real window engine tried 59 ways out, and none
  got out. GitHub tries them again for each commit.
- **RimWorld's own tools come built for Linux**, fetched when you switch its plugin on.

### Changed

- **Start with Windows is now called Start when you log in**, on Settings, **Games**, since it works on Linux too. Your choice is kept.
- **The words on closing the window say that starting the Companion again opens it**, for a desktop that shows no icon by the clock.
- **Install now opens the new version's window**, also where the Companion was started by your system with none.
- **Each release is made by two machines and put together by a third**: with either system's file missing there is no release.

## [0.254.0] - 2027-01-01

**The theme can change by itself: each day, or each time the window opens, to another of the themes you ticked.** The owner's idea of 1 Jan 2027, and their
go the same day: "start with daily theme".

### Added

- **Change by itself**, on Settings, **Look and keys**, under **Appearance**. New setting: **Never**, **Each day** or **Each time it opens**, on **Never** at
  first. With **Each day** you also choose the hour a new day starts at: 4 in the morning at first.
- **You tick which themes may come**, on each theme's own card: **May come by itself**. Every theme is ticked at first, yours included, but for stark ones such
  as High contrast.
- **Each ticked theme has its turn before any comes back**, so the same one never comes twice running.
- **It changes when you first come back to the window on a new day**, never while you are reading.
- **Surprise me** changes the theme at once, whether or not it changes by itself. Beside it, while it does: **Keep** this theme, which stops the changing, and
  **Not** this theme **again**, which takes its tick away.
- **The status bar names the theme**, such as "Today: Open sea", while it changes by itself. Press it to go to these choices.

### Changed

- **Charts, sound pictures and the globe take a new theme at once.** They kept the old colours until the page was opened again.

## [0.253.0] - 2027-01-01

**Your own records can be searched, a line on a row, a version, an error or a mod says what matters most about it, and the page list shows one side at a time.**
Four pieces the owner chose for one version, by card, 1 Jan 2027, and the page list on their words of the same day. slice sp-s8 and slice sp-s10 of
phobos-rimworld's design lists.

### Added

- **Search finds your own records**, under the new choice **Records**: design records, docs, changelogs, handoffs, and decision cards with your answers, across
  every repository on your list. It counts them by kind and repository first. A card opens on Decisions, a changelog entry on Changes, and anything else beside
  what stands around it. It needs no game.
- **Agents' notes and your past conversations can be searched too, if you switch them on**: Settings, **Games**, **What Search may read of yours**. New settings,
  all off at first: **Agents' notes**, **Your past conversations**, and **Let agent sessions search them too**. Switching one off deletes its index. The
  indexes stay on this PC, and pictures of the page leave these words out.
- **Home says how many texts want another look**, under **Needs you**, and the page list has the number beside **Texts**: those somebody doubted, and those
  answered once whose words or code changed since. Texts nobody has read yet are never counted. The button opens the page on them, under the new choice
  **Doubted or changed since**.
- **The Companion goes quietly while a game runs.** It reads ahead one thing at a time, with 15 seconds' rest after each, and looks for changes by itself a
  third as often. Pages you open and anything you press are never slowed. The status bar says so while it lasts. New setting: **Go quietly while a game
  runs**, on Settings, **Games**, on by default.
- **A line on a test row, a version, an error and a mod says what matters most about it**, drawn from several pages at once: not in your game yet, its code
  changed since your verdict, first noted in this run, or its last update changed what we patch. It is on Tests, Changes, Mods, Logs and the Mod list, where a
  mod with nothing to say has no line. These are slices 2 to 5 of [joined-statements.md](docs/joined-statements.md).
- **About this, at the top of the panel on the right, tells the rest** about the thing you press: each statement, how sure it is when it is not exact, where it
  came from, and a button to where it leads. **Alt + V** goes there and back, and can be changed.
- **The in-game tests to look out for on Mods open their rows**, and a test row opens Changes at the version it names.
- **Game files has two more tabs, for the games that have them: Starting up and What you made.** Starting up charts how long each start took, and lists those
  that could not be timed, each with its reason. What you made shows your own creations, with their picture where the game saved one, and opens each one's
  folder. For a game that has neither, the page looks as it did.
- **The Timeline shows a game's crashes**, each with what its file says in one sentence. **Read this crash** opens the full reading in place. If the PC went
  off at about the same moment, the line says so. Switching a game's tools plugin off takes its tabs and its own crash files away too.
- **The gate watches the window's size and speed.** A commit that makes what is read at every start larger than `config/speed-budget.json` allows is
  refused, with what to do. A page slower to be ready than usual is only noted.
- **Four proposals for a search server**, for somebody who enjoys building one: [docs/search-servers.md](docs/search-servers.md). The Companion needs none.

### Changed

- **The page list shows one side at a time: Agents, Games or Code.** Home, Search, Settings, Guide and About are always there, and the three pages used least
  are one line, **Tools**. Decisions, Designs, Picks and Chat now stand with the agent sessions, and Tests, Texts and Publish with the code. A page's key
  turns the list to its side, **Alt + T** turns it to the next, and a number on a side you can't see says what waits there. **Every page at once** is on
  Settings, **Look and keys**, under **The page list**.
- **A page the chosen game has nothing for is left out of the list**, such as Plans and Works in stages for a game other than RimWorld. Its key still opens it.
- **Chat never runs a reading the tool kit keeps from AI programs**, whatever Chat may run by itself.
- **Tool kit 1.394.0.**

## [0.252.0] - 2027-01-01

**What next prepares several pieces of work as one, an AI can sort them for you, and ideas nobody wrote down have a place.** The owner's cards of 1 Jan 2027,
"All of it" and "Both ways". slice cc-s28 and slice cc-s29 of phobos-rimworld's design lists.

### Added

- **Prepare these … as one**, on What next: slices that change the same files become one handoff, with one box for your words, which come first. Each can
  still be taken by itself, behind **Only this one**, and **Keep apart** takes it out of the group.
- **Sort these for me**: an AI says which slices make one evening's work. You see all that is sent before it goes. Plain code checks the answer and
  says each fault in a line. Nothing changes until you press **Use its sorting**, and **Back to the plain sorting** undoes it. What can run side by side is
  never the AI's word. It needs an AI chosen on Settings, **AI**.
- **Unlisted ideas**: work no design list holds. A session may leave one as it ends, or you press **Ask for an unlisted idea**. Make a handoff of it in your
  own words, keep it, or wave it away; then it is not offered again.

### Changed

- **The level Prepares can be chosen now**, under **How far it goes**. While What next is open, it keeps a handoff ready for each of the first four that can
  start now, and takes back its own unopened ones once they cannot. You still press Enter. **Suggests** stays the default.
- **Tool kit 1.393.0.**

## [0.251.0] - 2027-01-01

**Sessions says what is worth knowing once: a question left standing, a session grown long, work that stopped twice. And it draws which session came from
which.** The owner's answer of 1 Jan 2027, "All three". slice cc-s30, slice cc-s27.2 and slice cc-s26.2 of phobos-rimworld's design lists.

### Added

- **Questions left in sessions' last words**, under **Needs you** on What next: each with its one sentence, **Open it in Visual Studio Code**, which opens the
  session that asked, and **Not now**. They are counted apart, since one you settled elsewhere still stands for up to seven days.
- **Worth knowing**, on What next, and lines on Home: a session grown long, finished work that stopped twice for one reason, and a handoff never started.
  Home also says which session waits for you, and that a question stands. Three of a kind are one line.
- **Ask it for a handoff**, beside a session grown long: it leaves the session one message, which you see first.
- **Notices about agent sessions**, a setting on Settings, **Games**: a switch for each of the five kinds, all on to begin with, and **Bring back what I put
  away**. **Not now** puts a notice away for two weeks.
- **The family of sessions**, at the foot of **At work**, on a press: a branch for each design and a leaf for each session, joined to the one it came from.
  An open leaf is running, a gold one waits for you, and a folded one is not running.

### Changed

- **Tool kit 1.392.0.** It joins a session to the one that offered its words, where no handoff did.

## [0.250.0] - 2027-01-01

**Sessions opens with What next: what needs you, what can start now side by side, and why the rest waits.** You press one button to prepare a piece of
work, with your own words first. For any project that keeps design lists, and useful without one. slice cc-s25.2 of phobos-rimworld's design lists; the
owner's go of 1 Jan 2027, after playing with the drawing.

### Added

- **What next**, the first tab on **Sessions**. **Needs you** has sessions that wait for your answer, questions on Decisions, and finished work that
  stopped on its way.
- **Ready to start** puts together the slices that change the same files, and says which can run side by side now and what the others come after.
- **Prepare** saves a handoff with your own words first, whole. Nothing starts until you open it and press Enter.
- **It is not ready** holds a slice back with your reason until you press **It is ready now**. **Put first** moves one to the front.
- **Looks ready, but nobody can tell** has the slices whose list names no file. You say what each waits for, or which files it changes.
- **How far it goes**, a setting, at the foot of What next and on Settings, **Games**: **Shows** offers nothing, **Suggests** (the default) groups and
  prepares on a press. Each level's danger is drawn as a dragon's fire, and its uncertainty as fog. A third level is drawn and cannot be chosen yet.

### Changed

- **Who is at work has its own tab on Sessions, At work.** Home's button opens it. **Waiting to start** is on What next.
- **Tool kit 1.391.0.** It sorts the work, keeps your word about a slice, and puts your words in a handoff.

## [0.249.0] - 2027-01-01

**The copies made before each install take a third of the room, and the old ones can be thinned.** They had filled 11.45 GB in 61 copies. The owner's five
cards of 1 Jan 2027.

### Added

- **Copies made before each install**, on Settings, **Backups and space**: how many there are, the room they take, and each with its date.
- **Keep repeated files once**, off at first. Switched on, the Companion keeps each file that repeats in every copy only once. A plain folder goes only
  when every file in it has been read back the same.
- **Thin the old copies**: it lists what would go, and deletes nothing until you type how many. The newest 5 always stay, and the last of each day for two
  weeks. Nothing is ever thinned by itself, nor by an installer.
- **Your paid pictures and sounds on GitHub**: whether each one is there, naming any that is not.

### Fixed

- **The installer says so when Windows could not start the copy at all.** It took that for a copy well made.

### Changed

- **The installer copies only your records** (79 MB where it was 234 MB on the owner's PC). It leaves out what can be made again, and the pictures and
  sounds AI services made for plugins, which are kept on GitHub.
- **Tool kit 1.390.0.** It lists, folds and thins these copies.
- **Tool kit 1.387.0, from 1.385.0.** A gate can leave out a build whose files have not changed, and the guard for agent sessions mends a
  command with an empty Python in it instead of refusing it. Nothing in the window changes.

## [0.248.0] - 2026-12-31

**The Companion opens where you left it, with your half-written words still in their boxes**: after you close it, after a crash, and after a power cut.
For any game, and for none. Slice sp-s9 of phobos-rimworld's design lists; the owner's cards of 31 Dec 2026.

### Added

- **The window opens on the page, game and choice you were last at.** If the Companion ended while it was still opening a page, it opens Home that once and
  names the page, in case the page is what stopped it.
- **What you had half written comes back**: a message in Chat, an answer or a pick, a note on a test, a note or a handoff to a session, a report from
  **Something's off**, and changes not saved to a Workshop page, its card list, its gallery, a mod list or a theme. It goes when you send it, save it or
  let it go, never by its age.
- **Nothing of yours is ever written over something newer.** If the same page, list or gallery changed meanwhile, you see both, and choose.
- **A line at the top, From your last visit**, names each page with unfinished words, as buttons, until you press **Got it**. After a sudden end it says
  so, with a button to Home for its check. It shows only when there is something to say.
- **Two settings**, on Settings, Games, under **Open where you left off**: **Open on the page you left** and **Keep half-written words**, both on. The same
  panel lists all that is kept, with **Take me there**, **Copy the words** and **Let go**, which asks first.
- **Passwords, keys and secret boxes are never kept**, nor what you type on Settings or in a plugin's own settings.

### Changed

- **About's speed tab counts the first page's time only from starts that opened on Home**, so versions still compare fairly.

### Fixed

- **A power cut as a choice is saved leaves the old choice or the new one.** Each small file is now on the disk before it takes the old one's place.

### Documents

- **A check names every part that takes typed words and keeps none, with the reason**, so a new one is never forgotten. Another check ends a writing
  program part-way, twelve times over, and reads what is left.

## [0.247.0] - 2026-12-31

**A new page, Drive space, shows how full each drive is and what fills it, and Home warns before one is full.** For any game, and for none. The owner's
go of 31 Dec 2026, "make it a proper part of the toolkit", and their four cards.

### Added

- **Drive space**, under Tools (the backslash key). It shows the largest folders and files first, opened one level at a time, with a button straight to where a
  drive's room divides. **It only reads: nothing on it deletes, moves or changes a file.**
- **What kinds of things fill the drive, in plain words**: videos, archives, git repositories, build output, AI models, Steam games, and which can come back.
- **What changed since the look before**, and what could not be read, with the reason.
- **Show in folder** and **Copy path** on each folder and file, and a button to Clean up where that lists the thing.
- **A line on Home when a drive is getting full** (under 50 GB or 10% free, whichever is less) **or nearly full** (under 20 GB or 5%). **Remind me in a
  week** puts it off, unless the drive gets worse.
- **A look once a day by itself**, only at a drive you looked at once, while the Companion runs. The last answer shows at once, with its date.
- **No name of a file or folder leaves this PC.** They are covered in pictures of the page and in what an AI is given.

### Changed

- **Clean up has a button to Drive space**, on Settings, Backups and space. Clean up stays where it was.
- **The tool kit is 1.385.0**, which brings the `drive-space` command.

### Documents

- **The Guide has a page on Drive space**, and the design record has the owner's cards and what the agent chose.

## [0.246.0] - 2026-12-31

**Closing the window can leave the Companion by the clock, and one short e-mail can tell you that something waits at your PC.** For any game, and for none.
Slice sq-s3, slice sq-s7.1, slice sp-s6.1, slice sp-s6.2, slice sp-s6.3, slice cc-s17.3 and slice sc-s12 of phobos-rimworld's design lists; the owner's goes
of 31 Dec 2026.

### Added

- **The first time you close the window, it asks**: stay by the clock, or close altogether. By the clock it is an icon at the end of the taskbar, with no
  window and little memory. Click the icon to open the window; right-click it to quit. **The keys that record from a running game work only while the
  window is open.**
- **Two settings for it**, on Settings, Games: **When you close the window** (Stay by the clock) and **Start with Windows** (off).
- **A note by e-mail, off until you turn it on**, on Settings, Going online. When something waits on you and you are away from the PC, your phone's own
  mail app gets one short mail. It says how many things wait, never what they are; at most one an hour, and none in your **Quiet hours** (10 pm to
  8 am, until you change them). It goes from an account you choose to the address you type, and to nobody else.
- **One command to let your sessions work together**, on Sessions, in place of copying lines into a file: a plugin of Claude Code's own. The page says so
  when both ways are on at once, or when the plugin no longer finds the Companion. **Take the plugin out before you remove the Companion.**
- **About's speed tab says how long the whole start took**: until there was a window, and until its first page.

### Changed

- **An update arrives though you never quit.** The Companion looks every six hours as well as at each start. By the clock, it installs by itself while
  nothing runs, and is back there a moment later.
- **Starting the Companion while it runs opens the one that runs**, never a second.
- **Each start is a little quicker.** The list of tools is kept from the last start, and used while nothing that made it has changed.
- **Follow along waits its turn behind the page**, so it holds no page up, and no page's time counts it.
- **The tool kit is 1.384.0**: a landing checks the quick things before it waits for the PC, and records name the PC that wrote them.

### Fixed

- **A button that leads to a tall panel shows it from its top**, title and all.

### Documents

- **The gate skips a slow check while the files it reads are unchanged**, so a change of documents alone is checked in a fraction of the time. A test holds
  each list to what the code takes in, and GitHub's own run skips nothing.

## [0.245.0] - 2026-12-31

**The large pictures on Changes and the Timeline can be folded away, and Settings says how each starts.** For any game, and for none. The owner's answer of
31 Dec 2026: "Let the user decide in settings, maybe?"

### Added

- **A button above each picture**: **Fold the eggs away** on Changes, **Fold the chart away** on the Timeline. Folded, the page opens straight on its
  list, and nothing is drawn. The same button brings the picture back.
- **A setting for how they start**, on Settings, Look and keys: **Open** (as before, and the default), **Folded away**, or **As I left each one**.

### Changed

- **The three pictures of the code behind a change all stay**, with their switch: the wing, the hoard and the rose window.

### Documents

- **The owner's thirteen answers are in their records**, and their questions have left Decisions. Designed since: notes by e-mail when something needs you, the
  lines for working together as a Claude Code plugin, and what Linux and a Companion with no window would take. None of the three is built.

## [0.244.0] - 2026-12-31

**Work can wait in a queue until you start it, and a session can be left a message.** For any game, and for none. Slice cc-s5 and slice cc-s6 of
the coordination centre; the owner's goes of 31 Dec 2026: "open in VS Code, I press Enter" and "a pointer, read at its next step".

### Added

- **Waiting to start, on Sessions**: every handoff no session has taken yet. **Open in Visual Studio Code** brings its project's window to the front
  and opens a new tab with the words filled in. **You read them there and press Enter: nothing starts from here.** Under each stands what it cannot
  run beside. Where the editor is missing, the button says what is needed, and **Copy its words** works with any agent program.
- **Write a handoff**: a name, one of your projects and your own words. It needs no design list.
- **Leave a message, beside each session.** It tells you when the session will hear of it. The session is told, at its next step, that a message is
  kept for it, and prints the words itself. **Messages** lists the last week's: kept, shown or read. You can take one back until it was read.
- **A message approves nothing**, and the session is told so. A question or a request for permission still waits for your own answer.
- **To use messages, add the lines for them once**: **Let your sessions work together**, on Sessions, has a fifth part. Then start new sessions.
- **Three settings**, on Settings: **Which window a handoff opens in** (its project's own), **A message at the end of a session's turn** (yours keeps
  the session working, once, to read it) and **How long a message's words are kept** (a week after they were read).
- **The night's story tells which messages were left, and which nobody read**, never their words.
- **Designs has Open in Visual Studio Code too**, once a handoff is saved to the queue.

### Changed

- **Start in Claude Code, on a kept note, is Open in Visual Studio Code.** It does the same.
- **The tool kit is 1.383.1.**

## [0.243.0] - 2026-12-31

**The Companion says what it is first for: keeping agent sessions working together, and then every game you mod.** For any game, and for none.
Slice cc-s14, slice cc-s20 and slice cc-s18 of the coordination centre; the owner's cards of 31 Dec 2026.

### Added

- **With no game on your list, the pages about games are one line, Play.** Press it to open them. Home stands alone at the top. Once you add a game,
  the list is as it always was.
- **About says what the Companion is**, above the version.
- **A place on About for links to give.** None is set yet, so nothing shows.

### Changed

- **The README, the installer and First steps speak of agent sessions first and games second.** All of them say it in one sentence.
- **Your games is Your games and projects**, since a project that is no game can be on the list too.

## [0.242.1] - 2026-12-31

**The add-on for Visual Studio can be installed from Settings again.**

### Fixed

- **Visual Studio's installer stopped with "Package is corrupted", error code -2146233033.** Nothing was corrupted, and no repair is needed. The
  Companion gave it the add-on's place in a form Windows uses for itself, which that installer cannot read. It is given the plain one now.
- **The add-ons are told where the Companion's own Python is in the plain form too.**

## [0.242.0] - 2026-12-31

**The Timeline's overview is a night chart: each mod is a river that runs to the sea, which is now.** For any game.

### Added

- **A river runs wider on a day when more happened to that mod.** One that merged into another joins its river, and one that ended alone sinks into the
  sand.
- **Every kind of thing that happened has a drawn mark of its own**, on the chart, in the days and in the key.
- **Each day opens with its own stretch of river**, by the hour, and a count of each kind.
- **Two strokes cross the dates** where days with nothing on them were left out.
- **A filter that finds nothing says so.** The page was blank before.

### Changed

- **A day's facts stand by mod**, in columns where the window is wide, with what several mods shared first and backups last. A long part shows its newest,
  and a button for the rest.
- **Choosing a mod that ended long ago moves the chart to it.**

### Fixed

- **A name over the day numbers such as Dec 26 read as a date.** It says Dec 2026 now.
- **Settings that one commit changed in two mods stood under one of them.** Each stands with its own mod.
- **A mod that merged into one renamed later lost its way to it.** Its river joins, and **Follow it into** is there again.
- **The checks of the wing and the rose window ran out of time on a slow computer.** They ask less of it, and may take longer.

## [0.241.0] - 2026-12-31

**Changes opens on a clutch of dragon's eggs, one for each version on the page.** For any repository with a changelog.

### Added

- **Each version is an egg.** Each band of its shell is one entry, coloured and patterned by its kind, such as Added or Fixed. More entries make a larger
  egg, up to 13. Press one to go to its version.
- **An egg not yet in a version is cracked, and lit from inside**, and the dragon round the nest has one eye open.
- **A lantern beside an egg** says how many in-game tests still wait on that version.
- **Nests at the sides** open the newer and the older versions, where the window is wide enough.

### Changed

- **Each version is a panel of its own**, with its entries under their kinds, and in columns where the window is wide. Its waiting tests stand after its
  entries now.

## [0.240.1] - 2026-12-31

**Mends in the code window, found by a second reader of 0.239.0's code.** With tool kit 1.377.2.

### Added

- **By folder**, under the picture: each folder's files, with the lines added and removed. Before, only the Rose window wrote them out.

### Fixed

- **A commit that turned a link into a file could not be shown.** It showed nothing.
- **An entry's words after its first ones were not shown** while its code was being read, or where the code could not be found.
- **The entries written with a change stopped at the end of their first line.** They are whole now, up to a length.
- **Pointing at a piece of the picture did not bring its file into view** in a long list.
- **How it connects marked a file as the one shown when none was.** It marks the file whose lines stand beneath.
- **Files of many folders were said to be in the top folder.** They are said to be in many folders.
- **Pressing a second file in the folded picture left the keyboard nowhere.** It goes to that file's lines.
- **The totals over the picture leave out the lines of files that are not listed**, in a change of more than 400 files. It says so now.

## [0.240.0] - 2026-12-31

**The first run works for a person with agent sessions and no game** (slice cc-s10.2 of phobos-rimworld's list). It needs Claude Code and git, and nothing
else of ours. With tool kit 1.377.1.

### Added

- **First steps has a part for each person**: one who works with agent sessions, one who mods games, and one whose project isn't a game.
- **Add a project that isn't a game**, on First steps and in Settings, on the Games tab: pick any folder kept with git, and it is on your list.
- **Let your sessions work together**, on Sessions: what is not set up yet in Claude Code's settings, with the lines to copy for a session of yours. The
  Companion writes nothing there. It is not shown where everything is set up.
- **Copy the words for CLAUDE.md**, in the same place: with them a session takes claims and waits its turn. They hold whole commands for this PC.
- **Copy my answers for a session**, on Decisions, where sessions are not told of your answers by themselves. The page says which repositories those are.
- **Something's off, and Ask a session, work with no game on the list.**
- **Two Guide entries**: Let agent sessions work together, and Add a project that isn't a game.

### Changed

- **The features for agent sessions come on by themselves where Claude Code has worked on this PC**, not only where a repository on your list shows it.
- **Sessions begins with how your sessions stand** where nobody uses the line for the PC, and the line is one folded sentence until someone does.
- **Decisions and Checkouts look where your sessions work too**, so a question in a repository that is not on your list is found. One in a session's own
  worktree says so.
- **Where work would clash** names the one session at work in a folder where nobody noted who changed the file, and says it is only that. A repository
  with no remote is looked at too.

### Fixed

- **A page about a game showed an error while the list had none.** It says so, and leads to Home.
- **A question in a repository whose folder has a space or an accent in its name could not be answered**, and with two repositories of one name an
  answer could go to the other one.
- **Start in Claude Code, on a note, gave the session commands that only a checkout of the tool kit could run.**
- **Nothing said that a question is not turned back** where Claude Code had not been told to ask.
- **A commit in The night's story could open with the wrong game**, where its repository belongs to another one on the list or only shares its name.

## [0.239.0] - 2026-12-30

**The code behind a change opens on a picture of it.** For any repository; looked at with changes of the Companion's own and of a RimWorld mod's. With
tool kit 1.375.2.

### Added

- **A picture of the whole change**, when you press Show the code. Each file is a piece of it, larger the more of its lines changed, beside the others of
  its folder. Lines removed show as breaks, and a new file has a star. Press a piece to read that file.
- **Three pictures to choose from**: a dragon's wing of stained glass, a dragon's hoard and a rose window. They draw the same facts, and the one you
  choose is kept.
- **O opens the picture, or folds it away.**
- **A bar under each file in the list**: what it gained, then what it lost.

### Changed

- **The code has nearly the whole window.** What the entry says, the entries written with it and the commits a submodule brought are under the picture
  now, side by side. They stood over the code before, and a change with many entries left it only a few lines.
- **Choosing a file folds the picture to a strip**, with that file lit.

### Fixed

- **An entry's words cut short could end in a stray mark**, or as if the sentence were whole, in the list of entries written with it.
- **A version's opening words were cut at the end of a line** on Changes and Timeline (tool kit 1.375.2). Timeline reads everything again the first time,
  so it is slower once.

## [0.238.1] - 2026-12-30

**What Sessions and The night's story say of a session is true in the rarer cases too.** Found by a reader of 0.238.0's code; with tool kit 1.375.1.

### Fixed

- **Its last words stayed as they were when the page was read again, with nothing to say so.** The page says it now, with a button to read them
  again. They are let go when the page turns to another night.
- **Its last words left out that the session went on working afterwards**, where it did so without writing anything.
- **Where work would clash said that a closed session was told**, when another on the same side was running. It names only those that are.
- **It said a session changed a file which that session only claims.** Such a session is marked "claims it".
- **It promised a warning at every edit.** One comes where the other session's edit of that file was noted in the last two days, and the page and
  the Guide say so.
- **A session whose state is not known had the closed eye of one that is not running.** It has its own now.

## [0.238.0] - 2026-12-30

**The agent sessions' two pages stand first in the page list, each session's last words are one press away, and a session hears of a clash as it
makes it.** For anybody who leaves agent sessions working, whatever they make. The owner's answers of 30 Dec 2026, by card, to phobos-rimworld's
slice cc-s8.2 (docs/night-story.md) and slice cc-s9 (docs/coordinator.md).

### Added

- **Its last words**, on each session of The night's story. A session usually ends by summing its work up, and now you can read that without
  opening it. It is read when you press, and let go when you press again or leave the page. It is not kept, not sent, covered in pictures, and
  never given to an AI service.
- **A group of their own, Agents, at the top of the page list**, for Sessions and The night's story. Their keys are the same as before.
- **A session is told as it edits a file another session has changed in the same place** (tool kit 1.375.0). Its edit stands. Before, it heard only
  as it started and as it finished.
- **A Guide entry on main**, with what a commit and a worktree are.

### Fixed

- **A plan that was turned back sent you to Decisions, where it is not.** The night's story and Home now say that its session keeps it in a file.
- **Where work would clash said a session would hear of it, though that session was closed.** It says "not running" now, and asks you to open it
  or have another look.
- **A session waiting for you was missing from The night's story if it did nothing that night.** It is named now, and the page says so when
  it cannot tell whether any session waits.
- **The count of work that would clash with main counted one piece more than once** where several sessions' files were in it.
- **With one session chosen, the counts above In order were still everybody's.** They are that session's now.
- **A session that only ran checks was said to have done nothing.** Its passed checks are counted, and those nobody knows the end of.
- **A session whose state could not be read was called "Not running".** It says "Cannot tell" now.
- **The keyboard lost its place when "Only" one session was let go.** It goes to the button beside it.
- **Asking an AI about a page gave it the words a picture would cover**, such as a value shown on asking. They are covered in its text too.

## [0.237.0] - 2026-12-30

**The night's story, a new page, tells what every agent session did while you were away, and Sessions says where two sessions' work would clash
before either finishes.** For anybody who leaves agent sessions working, whatever they make: it needs git and one agent program, and no game. The
owner's go of 30 Dec 2026: "As far as the time allows". phobos-rimworld's list: slice cc-s1.2 and slice cc-s2 (docs/night-story.md), slice cc-s4.2
(docs/coordinator.md), and slice cc-s3, two research records (docs/codex-research.md, docs/other-tools.md).

### Added

- **The night's story** (the key left of 1, and a button on Home). A few sentences sum up the night: when you were away, what reached main, what
  failed and whether it was put right, what was turned back, and who waits for you.
- **Left for you** comes first: sessions waiting for your answer, questions that were turned back, finished work that stopped on its way.
- **The night sky.** Each session is a constellation from when you left to when you came back: full stars for work that reached main, broken rings
  for checks that failed, crescents for questions turned back. The checks are hills on the horizon, and first light shows once you came back.
- **In order**, everything that happened by the clock, with each commit's code one press away. **Each session**, with how long it worked and what
  came of it; **Only this one** keeps the rest out.
- **Other stretches of time**: the last 12 hours, 24 hours or 7 days, and each earlier time away of the past week.
- **Where work would clash**, on Sessions: each place two sessions both changed, who they are, and which of them is to change theirs. **Where in
  it** shows the very lines. It tells work that main has gone past, and one file with two sessions' work in it, as kinds of their own.
- **The sessions hear of it too**, from the tool kit: as they start, and before their work waits for the PC. Nobody is stopped. Where nobody knows
  whose the work is, the page asks you to have a session look.
- **A Guide entry** on The night's story, and more in the one on Sessions.

### Fixed

- **Sessions called every fifth spine plate gold, though its colour follows your theme.** It says "a brighter colour" now.
- **Sessions left an empty space under Who goes next in a wide window.** Every session now stands there, with Checkouts and the claims beside them.
- **Sessions said that all of it is read again each half minute.** Checkouts is not, and the page and the Guide say so.

## [0.236.0] - 2026-12-30

**Sessions, a new page, draws the day's checks as a dragon and says who has the PC, who waits, and who goes next.** For people who work on
their mods with agent sessions, whichever games they make them for: read on the owner's PC with the repositories of RimWorld, Farming Simulator,
Workers and Resources and the tools. The owner, 30 Dec 2026: "I want this to look visually spectacular as well, like the redesign we just made
with Designs". phobos-rimworld's list: slice sc-s7.2, slice sc-s8 and slice sc-s5.2 (docs/session-coordination.md).

### Added

- **The Sessions page** (Shift+Z). Each check that ended today is a stretch of the dragon's body, with one spine plate a minute; the fire is the
  one running, and the lanterns are those waiting. Below it: who goes next and when, whose each unfinished file is, and an eye for every session.
- **Put next**: one press moves a waiting session to the front, and **Take it back** undoes it. The run going on is never stopped.
- **One line on Home** says who has the PC, how many wait, and how many sessions wait for you.
- **I'm off to sleep** and **I'm here**, on Home. While you are away, a session's question is turned back, so it writes it on Decisions and goes on
  with the rest. A request for permission is answered no, never yes. Needs you then says what was turned back.
- **A setting: When I count as away**, in Settings, Folders and files, under Every game. 30 minutes with no key or mouse by default; 15, 60 or
  never. Home says when Claude Code has not been told to ask, and the Guide says how to set that up.
- **Two Guide entries**: Sessions, and Go to sleep while agent sessions keep working.

### Changed

- **The claims board moves from Home to the foot of Sessions**, and says when what it shows is an old copy.
- **A session taking a claim no longer makes the other open pages read again.**
- **The tool kit goes from 1.366.0 to 1.372.0**, with its `land`, `away` and `sessions`. config/landing.json lets `land` finish work here.

## [0.235.0] - 2026-12-30

**Settings can hold a choice, and the first one says what an agent's session does when its check fails.** For people who work on their mods
with agent sessions. One heavy job runs at a time on the PC, and the sessions now wait for it in a line. This is this program's half of
phobos-rimworld's slice sc-s3.2 (docs/session-coordination.md), with the tool kit at 1.366.0.

### Added

- **When an agent's check fails**, in Settings, Folders and files, under Every game. **Let go of the PC, and keep its place in the line for an
  hour** is the default. The others keep the PC for 2, 5 or 10 minutes, or join the line again at the back. A press saves it.

### Changed

- **A setting with a few values shows them as buttons**, where a folder or a file has its picker.
- **The tool kit goes from 1.349.0 to 1.366.0**, with its `claims run`, `claims mine` and `claims files` for agent sessions.

## [0.234.1] - 2026-12-30

**Save a picture keeps the colours of everything drawn on a page.** On the new Designs page every scale came out black (the owner, 30 Dec
2026). The tool that draws the picture copies such a drawing without the page's styles, and a shape told no colour is black. For every game,
on every page, and in the picture Something's off sends too. Checked by comparing the colour of every scale on a made-up Designs page with
its colour in the saved picture. No new setting.

### Fixed

- **Scales, meters, connection drawings and the crest keep their colours in a picture**: Designs, the meters at the foot of the window, the
  drawings on the Code map, and the crest at the top. src/lib/pictures/capture.ts.
- **A short tag stays on one line in a picture**; "3 ready" broke in two, with "ready" under its border.
- **A search box's hint stays faint in a picture**, where it looked like words you had typed.

## [0.234.0] - 2026-12-30

**Designs is one short page you can search, with every slice drawn as a dragon's scale that fills with colour as it is built.** The owner, 30 Dec
2026: "neaten and tidy up the Designs page ... maybe even make it look visually striking ... It definitely needs a search function with
filters and the like". Read with phobos-rimworld's 37 designs, the page was about 59 screens long and is now about 3. For every game whose
repositories keep design lists. No new setting. docs/design-record.md.

### Added

- **A search box** over every design and slice: names, versions, test rows, record files and what a slice waits on. What it finds is marked.
  src/lib/designs/finding.ts.
- **Six counts that filter**: need you, ready to build, waiting on others, sketches, built, and seen in play. They are the key to the scales too.
- **An order to choose**: what needs you, last worked on, nearest finished, most left to do, or by name; and one repository, where several keep lists.
- **Scales**: every slice of every design at the top, and each design's own on its row, in the colours of the band across the window.
  src/lib/designs/Scales.svelte.
- **J and K** step through the designs, and Enter opens one.

### Changed

- **Each design is a row that opens** to what is left to do; its built slices, dropped slices, test rows and long lists of records wait in folds.
- **Run together is a tab**, where it was a tick box, and dropped and merged slices are in each design's own fold.
- **What needs you comes first**, where the last worked on did. Designs whose lists changed on the same day now go by their newest go.

### Fixed

- **A repository whose lists could not be read is no longer followed by "No repository keeps design lists yet"** (the owner's screen note of 30 Dec
  2026).

## [0.233.2] - 2026-12-30

**Designs shows your designs again when a design list names the same file twice.** The whole page was replaced by "The design lists were read, but
they could not be shown" (the owner's screen note of 30 Dec 2026). For every game. Checked with a made-up list that names a file twice, and by
reading the lists of phobos-rimworld, where two did. No new setting.

### Fixed

- **A record, a build or a clash named twice is shown once**, on Designs, under Run together and in what Ask a session sends.

## [0.233.1] - 2026-12-28

**Speech control finds a button by the words on it, on every page.** Many buttons were named aloud in other words than they show, so
saying "click Ask a session" could miss the button that says it. For every game. Checked with axe's rule for this over every page and state
the window audit visits, and by reading every button in the source. No new setting, and nothing looks different.

### Fixed

- **Ask a session is named "Ask a session about …"**; it was "Ask an agent session about …". Ask the AI already matched.
- **Buttons beside one thing among many now say their own words first, then which thing**, such as "Move up: Boat", "Use this theme: House
  D'thorga" and "Show in folder: Colony One". They are on Home, Mods, Changes, Timeline, Game files, Settings in play, Picks, Publish and Settings.
- **A comparison that is open is named "Hide the comparison"**, as its button says; it was still named "Compare". On Mods.
- **A mod's cost tag says aloud how it moved against earlier recordings**, which only the screen showed.
- **D'thorga Art and Sound 1.1.1 and D'thorga Patch Watch 1.1.1**: the same, on those plugins' own pages.

## [0.233.0] - 2026-12-28

**A finished picture or sound can no longer go unoffered without you being told.** When a plugin's job makes something for you to pick from and
can't put it on Picks, it is shown at the top of Picks and over the plugin's own page, such as Art and sound, with the reason and the pictures
themselves. For every game. Checked with made-up jobs. By your own record of jobs, it tells you of four when you
first open it, from 17, 23 and 28 Dec. No new setting. docs/design-record.md.

### Added

- **Not offered for you to pick**, a red-edged panel: why each one could not be offered, its pictures and sounds, **Show … in its folder**, **Ask a
  session**, and **Got it**, which stops telling you. It goes by itself when a later job offers the same. src/lib/plugins/Unoffered.svelte.
- **It also tells of pictures that came, and were paid for, before their job failed or was cut short**, and of ones the job made and its plan did not
  name. Those used to be left out without a word.
- **Home's Picks note and the number beside Picks count them.**

### Changed

- **What came for such a job is kept until you press Got it**, even past the newest twenty jobs.
- **The reason names the place**: which file or folder of the repository was in the way, and whether it was the picture in use or the place it goes.
- **Tool kit 1.349.0, from 1.348.0.** It refuses a folder as the place of a pick, so picking one card never answers another that only shares its folder.

## [0.232.0] - 2026-12-28

**Decisions never shows an old answer as the answer to a new question that reuses its id.** Such a question now waits for you, on the page and
in Home's count. For every repository that keeps decisions. Checked with the tool kit on phobos-rimworld (38 questions, one waiting) and
phobos-ostranauts (none), where no answer is set aside today. No new setting. docs/design-record.md.

### Added

- **An older answer under this id was set aside**, one quiet line on such a question, which opens on the agent's lean and not on your old answer.
  src/lib/decisions/DecisionCard.svelte.

### Changed

- **Tool kit 1.348.0, from 1.347.0.** It counts an answer only for the question it was given to: not one given before the question was asked, nor
  one choosing something it does not offer. It refuses an answer to a question dated later than today, and the page says why.

## [0.231.0] - 2026-12-28

**A new Works in stages page shows how far each thing you are building in stages is, and what it waits for** (phobos-rimworld's slice
sub-yd-s8, YD31b, your go of 16 Dec 2026). For every game whose tools can read it. Checked with the tool kit on RimWorld (your newest save: two
radar sites, both finished) and Ostranauts, whose tools have no such report yet, so its page says so. No new setting. docs/design-record.md.

### Added

- **Works in stages** (Shift+Y, under Play): in your newest save, each hull, power station or radar site you build in stages, with its
  stage, the one thing it waits for, the goods it still takes, and the person-days left. src/lib/works/WorksPage.svelte.
- **What wears is beside it**: each worn part of a finished hull, whether its refit is due, whether that needs the dock, and what it takes.
- **What each work costs before you begin it** is under Reports: the tools' **bills**, which opens every stage down to raw goods and days at
  each bench.

### Changed

- **Tool kit 1.347.0, from 1.346.1.** It reads works built in stages, prices them, and lets a save check count what stands around a thing.
  **Each save is indexed once more**, so the first reading of a save is slower.
- **Plans reads its report the same way as this page**, through one shared part. Nothing on it changes. src-tauri/src/newest_save.rs.

## [0.230.0] - 2026-12-28

**What's wrong on the Mod list says when it could not read everything**, above the lists instead of among its notes, and such a check is never
kept to be shown again. For every game whose mod list the tools can check. Checked with the tool kit's own checks for RimWorld and Project
Zomboid, where nothing is missing. No new setting. docs/design-record.md.

### Added

- **This check is missing something**, a red-edged warning above the lists, in the tools' own words: which mods' code could not be read, and
  why. It is said once, so it is no longer under **What the check could not see**. src/lib/modlist/ModListPage.svelte.

### Changed

- **A check with something missing is never kept.** The page opens with the last whole one meanwhile. src-tauri/src/kept_answers.rs.
- **A list with nothing wrong says "in what could be read"** while something could not be.
- **The Mod list's last kept check is dropped once**, as its layout changed. Its first opening is slower.
- **Tool kit 1.346.1, from 1.346.0.** A mod list's check says apart what it could not read.

## [0.229.0] - 2026-12-28

**Sort on the Mod list says when it could not read everything**, instead of showing an order with rules missing as if it were sure. For every
game whose mod list the tools can sort. Checked with the tool kit's own sorts for RimWorld and Project Zomboid,
where nothing is missing. No new setting. docs/design-record.md.

### Added

- **This order is missing some rules**, a red-edged warning above a sort's moves, in the tools' own words: which mods' code could not be read,
  and why. It shows after **Use this order** too, which sorts again as it writes. src/lib/modlist/ModListSort.svelte.
- **Some rules could not be read**, the same warning by **What the sorter reads**, under Your rules.

### Changed

- **Sort no longer says the list keeps every rule** while some rules could not be read.
- **The Mod list page is not kept in memory while something is missing**, so opening it again asks the tools again.
- **The Code map's last kept answer is dropped once**, as its warning now lives with the shared parts. Its first opening is slower.
- **Tool kit 1.346.0, from 1.344.0.** A mod's file that another program held is asked about again, never remembered as empty.

## [0.228.0] - 2026-12-28

**The Code map says when something is missing from it**, instead of showing a part of the code as if it were all of it. For every game
whose mods are C#. Checked with the tool kit's own answers for RimWorld's and Ostranauts' repositories, where nothing is missing. No new
setting. docs/design-record.md.

### Added

- **Some of this is missing**, a red-edged warning at the top of the Code map, in the tools' own words: which built code could not be
  read, why, and what is left out. It shows once, whether the search, the picture, a thing's history or the patches say it.
  src/lib/connections/LimitsNote.svelte.
- **The same warning in the code viewer's How it connects, in Follow along**, and on **Since you last played**, where a patched method that
  could not be read used to count as nothing changed.

### Changed

- **An answer with something missing is never kept**, on the disk or in memory, so looking again a minute later asks the tools again.
  src-tauri/src/kept_answers.rs.
- **The Code map's last kept answer is dropped once**, since an older one could not say what it lacked. Its first opening is slower.

## [0.227.0] - 2026-12-28

**A mod's Workshop page and its pictures can go up to Steam on their own, with no new version** (the owner's cards, 27 Dec 2026; tool kit
1.344.0). For every game with a Workshop catalogue. No new setting: **Workshop uploads** covers it. docs/publishing.md.

### Added

- **Send the page alone**, on Publish, for a mod whose Workshop page or its pictures changed since Steam was sent them. Only the description
  goes: the version stays, there is no change note, and nobody downloads anything. It asks first, and **Shift + U** does it too.
- **A card says when only its page changed**, what changed in it, and whether the mod's own files changed as well.
- **Home's note counts pages waiting**, apart from versions waiting.

### Changed

- **Send several at once ticks mods whose page alone changed** and sends just their page.
- **Tool kit 1.344.0, from 1.341.0.** A page whose pictures changed after an upload is no longer refused with "Raise the version".

## [0.226.0] - 2026-12-27

**Large files can be kept small on the disk while every program still reads them, and an AI may read your mods' settings once you say so**
(slice cg-s8.2 and slice cg-s9.2 of phobos-rimworld; tool kit 1.341.0). For anyone with safe copies, and anyone who uses an AI with the
tool kit's reports. **One new setting: Let AI read your mods' settings**, off, in Settings, on the AI tab. docs/design-record.md.

### Added

- **Large files, kept small in place**, on Safe copies: the tools' indexes and the newest copy of each save, with their size, the room they
  take on the disk, and how each is kept small or why it can't be. **Keep them small** does it after your yes, and the daily run then keeps
  up. src/lib/safecopies/KeptSmall.svelte.
- **Stop keeping new ones small** makes the daily run leave them alone again.
- **Let AI read your mods' settings**: an AI that asks the reports may ask what your mods are set to. It sees only true or false, a number,
  or one short plain word; anything else is hidden and counted. src/lib/ai/AiModSettingsPanel.svelte.

### Changed

- **The folder your safe copies go to says the room it takes on the disk**, beside the size of its files.
- **Clean up counts what removing a group really frees**, and says what its files hold where the disk keeps them small.
- **The lines for AI programs follow that switch.** Copy them into a program again after changing it.
- **Tool kit 1.341.0, from 1.340.0.**

### Fixed

- **Tests shows six rows it had left out** (24, 26 and 41 to 44): two blank lines cut the list's table short. docs/test-list.md.

## [0.225.0] - 2026-12-27

**The AI can write a whole new Workshop page for you to compare with your own, and a note you save can go straight to a session**
(slice cg-s6.2, slice cg-s6.3, slice cg-s6.5 and slice cg-s6.6 of phobos-rimworld; tool kit 1.340.0). For every game with a Workshop catalogue, and anyone
who works with AI agent sessions. **One new setting: Open screen notes in Chat**, off, in Settings, on the AI tab, under Chat with an
agent. docs/design-record.md.

### Added

- **Ask for a new text**, beside Ask the AI in the window that Ask a session opens on Publish's Workshop page. The answer shows line by line
  against yours. **Use this text** puts it in the editor, not saved, and **Go back to my text** undoes that. src/lib/notes/ProposedText.svelte.
- **The text you are editing goes with your question**, with changes you have not saved, so an answer is about what you see.
  src/lib/notes/editing.ts.
- **A session may change these files without asking me first**: a tick on a note, off, shown where the page knows its files. Home names the
  files on the note. src-tauri/src/screen_notes.rs.
- **Start in Claude Code** opens a saved note in Claude Code's panel in Visual Studio Code, filled in and not sent. It is grey, with the
  reason, when that can't be done. src-tauri/core/src/session_panel.rs.
- **Open in Chat** fills the Chat page's message box with a note's words, once **Open screen notes in Chat** is on.
  src-tauri/src/note_session.rs.
- **Y and N on Publish** use or leave a proposed text while one shows.

### Changed

- **Save the page never writes over a file changed since it was read**, by a session or in your code editor. It says so instead.
  src-tauri/src/publish_page.rs.
- **The Chat page says plainly that it is not a sandbox**, before an agent starts.
- **Tool kit 1.340.0, from 1.339.0.**

## [0.224.0] - 2026-12-27

**Designs shows what still has work in it: finished designs wait in a fold at the foot** (the owner's request of 27 Dec 2026 to clean up the
design files). For every repository that keeps design lists. No new setting. docs/design-record.md.

### Changed

- **A design whose every slice is built, with no sketch left, moves into the fold**, which says how many it holds. A link to a slice in one
  opens the fold and goes to it. src/lib/designs/DesignsPage.svelte.
- **The list of what is still to build holds only that**: docs/later.md was half things built weeks ago. It is kept whole as it stood in
  docs/history/later-2026-12-27.md.
- **Four finished hand-offs and briefs moved to docs/history/**, so Home no longer lists done work as waiting for a session.

## [0.223.0] - 2026-12-27

**A test row that ran often with no fault is accepted even when its wording is still yours to read: the wording waits last under Yours to
look at** (slice ta-s11 of phobos-rimworld; the owner's card of 27 Dec 2026, "Accept them but for their words"; tool kit 1.338.0). For every
game whose mods write seen-in-play notes. No new setting. docs/design-record.md.

### Changed

- **Under Yours to look at, rows with only wording to read come last**, each saying how it was accepted. Something to see, hear or feel
  still keeps a row from being accepted as seen often. src/lib/tests/presentation.ts.
- **The week's spot check can draw such a row too**, and shows the wording to read. If only the wording is wrong, press **Failed** under Yours
  to look at: a **No** in the spot check takes other rows back with it. src/lib/tests/TestsPage.svelte.
- **A version on Changes no longer names such a row as still waiting.** src/lib/tests/links.ts.
- **The number beside Tests counts a row once** when the spot check draws it and it is yours to look at.
- **Tool kit 1.338.0, from 1.337.0.**

## [0.222.1] - 2026-12-27

**Since you last played names a temporary patch it could not check, instead of ticking it as one that stays.** A row whose mod had
been renamed was counted among those untouched by an update, though nothing had been compared.

### Fixed

- **After Check what they mean for ours, patches that could not be checked are listed first**, each with the mods the tools do keep
  that file from. The tick beneath counts only the patches that were checked.
- **An answer from a newer tool kit that this version does not know is shown**, never counted as fine.

### Changed

- **Tool kit 1.337.0, from 1.336.0.** The check after an update now tells a temporary patch it could not find in the archive from one
  with nothing new to compare. Since you last played shows it.

## [0.222.0] - 2026-12-27

**Tests asks you only for what a machine cannot see: accepted rows leave the list, and three a week come back as a spot check** (slice
ta-s5 of phobos-rimworld; the owner's go of 24 Dec 2026; tool kit 1.334.0). For every game whose mods write seen-in-play notes; a list
with none, such as the Companion's own, shows as before. No new setting. docs/design-record.md.

### Added

- **Yours to look at**: rows that ran and ask for your eyes, ears or judgement, each saying what to look at, listen to or read. Ten to a
  page, a proven row's last look first.
- **Accepted**: rows accepted without your word, by proof or as seen often, each saying which, and never called passed. **Take back**
  returns a row to your own word.
- **This week's spot check**, at the top of Accepted: three accepted rows drawn at random. **Yes, it works** passes the row; **No** takes it
  back, with every row accepted on the same note. After three wrong among the last twelve seen often, the weaker way stops, and the page
  says so. src/lib/tests/TestsPage.svelte, src-tauri/src/tests_page.rs.
- **Taken back**: what a fault or your own word took back, with what went wrong, and errors of your mods' own that fit no row.
- **Designs counts accepted rows beside seen in play**, as +2, never in it. src/lib/designs/DesignsPage.svelte.

### Changed

- **The number beside Tests counts what is asked of you now**: the spot check and at most ten looks. It was every row seen working.
- **Seen often is no longer a shelf**: such rows are accepted, yours to look at, or under Seen working.
- **A version on Changes no longer names accepted rows as still waiting.** src/lib/tests/links.ts.

## [0.221.0] - 2026-12-27

**Older safe copies and mod backups can take far less room, and the pages say how much first** (slice cg-s5.8 of
phobos-rimworld; the owner's cards of 23 Dec 2026: "Pack each alone" and "Store each file once"). For every game. No new setting.
docs/design-record.md.

### Added

- **Safe copies says what packing the older copies of your saves would free, and packs them after your yes.** From then on the daily
  run keeps up. The newest copy of each stays plain, and it waits while a game runs. src/lib/safecopies/EarlierCopies.svelte.
- **Mods packs backups still kept as a zip or a folder**, with **Keep each file once**, and says how much of the backups' room they
  share. src-tauri/src/installs_page.rs.
- **Clean up says what a packed group holds**, beside what removing it frees.

### Fixed

- **The README names Python 3.14**, which the tools need, to build the Companion from source.

## [0.220.0] - 2026-12-24

**See what every mod's settings hold, what changed and when, and put a mod's settings back** (slice cg-s4.1, slice cg-s4.4
and slice cg-s4.5 of phobos-rimworld). A new tab on Mod list, **Settings in play**, for RimWorld so far. No new setting. docs/design-record.md.

### Added

- **Values**: each mod with something changed, its settings as they stand and what each started at, found by name, package ID or
  Workshop number. HugsLib's mods are there too. src/lib/playsettings/SettingsInPlay.svelte, src-tauri/src/settings_play_page.rs.
- **What changed** lists the settings changed between the safe copies, with the day, and **Compare two days** compares any two.
- **Put it back as it was…** puts a mod's settings file back after showing what would change. It waits while the game runs, and the
  file it replaces is kept.
- **Left behind** names the settings files of mods no longer on this PC.
- **A value that looks like a key or a password is hidden** until you press **Show it**, and covered in every picture.
  src/lib/pictures/capture.ts.

### Changed

- **Mod list's views are tabs**, as on the other pages. Older links still open the right one. src/lib/shell/tabs.ts.

## [0.219.0] - 2026-12-24

**A mod's package ID, Workshop number and pages are at hand wherever it is named, and both numbers find it** (slice cg-s2.2 of
phobos-rimworld; the owner's card of 23 Dec 2026: Steam, browser and Copy link; tool kit 1.322.0 to 1.336.0). For every game whose
tools list its mods. No new setting. docs/design-record.md.

### Added

- **Open in Steam, Open in the browser and Copy link sit together** on Mod list, Publish, Game files' updated Workshop items and
  Performance's Whose code, with **The mod's own page** where its files give one. src/lib/modlinks/ModLinks.svelte,
  src-tauri/src/links.rs.
- **The mod in focus shows its package ID and Workshop number**, each with **Copy**, and the other mods of its Workshop item.
- **A Workshop number or a pasted Workshop link finds a mod** in Mod list's filters and in Go to anything.
  src/lib/shell/workshopNumber.ts.
- **A mod you hold more than one copy of lists each**, with the one the game loads, and Go to anything offers each.

### Changed

- **GitHub's checks run on three machines side by side**, not one after another on one, so a version's checks end sooner. Nothing in
  the program changes. .github/workflows/verify.yml.

### Fixed

- **Unsubscribe is there for a mod whose own copy loads over the Workshop's**: it was hidden, though Steam still kept the mod.
- **A list that names two copies of one mod no longer stops Edit the list**: they are one row, and a line says so.
  src/lib/modlist/draft.ts.
- **The window checks no longer start on a machine that has just built the Rust code.** Their web servers then had to be read from a
  slow disk again, and once took over the 30 seconds allowed, which failed GitHub's checks for no fault of the program. A start that
  fails now also says which of the two servers had answered. playwright.config.ts.
- **A check of stuck readings no longer fails on a machine that stalls for a moment.** It ended a made-up tool after 2 seconds of
  silence, and Python's own start could take that long; it now allows 10. The program itself always allowed at least 10 minutes.
  src-tauri/core/tests/stuck_reading.rs.

## [0.218.0] - 2026-12-24

**The panel on the right stays in view as the page scrolls, and never makes a page longer** (slice cg-s3 of phobos-rimworld; the
owner's card of 23 Dec 2026: "Stays in view"). For every game. No new setting. docs/design-record.md.

### Changed

- **The panel is never taller than the window and scrolls by itself**, with the mouse or the keys. Before, a long history in Follow
  along made even a short page as long as itself. In a narrow window or at big text it stays under the page, whole.
  src/lib/shell/DetailsBox.svelte.
- **Save a picture and screen notes still hold all of it.** src/lib/pictures/capture.ts.

## [0.217.1] - 2026-12-24

**On the Chat page, a command that ends at once no longer shows as still running** (found behind a test that failed now and then on
GitHub and held up releases; tool kit 1.321.0 to 1.322.0). For every game. No new setting.

### Fixed

- **The page hears what happened before the agent does.** The agent was answered first, so on a busy computer a quick command could
  end before the page knew it ran; its ending was then lost, and it looked as if it ran for good. The same order now holds for a
  command refused or declined, a file written and a question answered for you. src-tauri/core/src/acp.rs.

### Changed

- **When a Rust test fails, the checks say where and why**, on GitHub too, where only its name was kept.
- **GitHub's checks may take 60 minutes, not 40**: runs that passed had taken 39. .github/workflows/verify.yml.

## [0.217.0] - 2026-12-24

**Look again reads the page you are on, and Mod list shows what you just subscribed to** (slice cg-s1.1 and slice cg-s1.2 of
phobos-rimworld; the owner's go of 23 Dec 2026). For every game. No new setting. docs/design-record.md.

### Added

- **The Look again button and R read the page in front, on every page**, as well as the games and the numbers beside the pages.
  Nothing is answered from memory. What was on screen stays meanwhile, and a page with nothing to read says so.
  src/lib/shell/PageFrame.svelte, src/lib/shell/pressed.ts, src-tauri/core/src/lanes.rs.
- **About's How fast pages open has a row for a page read again.** src-tauri/core/src/page_times.rs.

### Fixed

- **Edit the list shows a mod subscribed to since it opened**, after Look again or on coming back to the page. Your unsaved changes
  stay; a mod no longer on the PC leaves them, and a line names it. src/lib/modlist/draft.ts, src-tauri/core/src/changed.rs.
- **Publish keeps the text, cards and gallery order you have not saved** when it reads again, and says so.
- **Code map, Saves, Search, Mod list, Publish and Home read again in place**, where they were drawn afresh.
- **The Guide's steps for editing a mod list are those of today's two lists**: nothing is written until Save.

## [0.216.0] - 2026-12-24

**Every licence text now travels with the Companion, and About opens them** (the owner's screen note of 24 Dec 2026: "Where did all
the third-party tool mentions go? Isn't this a bit of a liability issue?"; tool kit 1.320.0). For every game. No new setting.

### Added

- **The installer carries the licence text of everything in it that others made**: the program's Rust packages, its window's
  packages, Python and its packages, the compiled tools, the editor add-ons, and what the installer itself is made with. Earlier
  releases carried names and licences at most, where MIT, BSD, Apache-2.0 and others ask for the text itself. RimWorld's own tools,
  a file apart, now hold theirs too. config/licence-texts.json, scripts/installer.mjs.
- **About, Built with, lists all of it by part, and a press shows the licence.** It can be searched, and says where the one file with
  every text is. src/lib/about/BuiltWith.svelte, src-tauri/src/licences.rs.
- **The gate and the installer refuse a package that has no licence text.** config/gate.json.

### Fixed

- **About's Built with tab is no longer empty in a downloaded Companion.** The list was read while running from the folder the program
  was built in, which only the building PC has. It is built in now, and a list that can't be read is said in words.
  src-tauri/src/about_page.rs.
- **What this version brought, the source's address and the button to the Changes page are back in a downloaded Companion**: they were
  lost the same way. Where it lives no longer shows a folder of GitHub's own building machine.

### Changed

- **The rules and the plugin keys' file say what the program does.** A Tauri command only delegates, in a line or a few, where the
  rule still said one line; and with no key yet a plugin can be installed unsigned, where the file still said none could be. Nothing
  in the program changes. AGENTS.md, config/plugin-keys.json.

## [0.215.1] - 2026-12-23

**A picture of the window keeps long buttons inside their panels** (what the owner saw on 23 Dec 2026: the Follow along panel's
changelog entries ran far past it). For every game. No new setting.

### Fixed

- **Long words on a button wrap in a picture as they do on screen.** Since 0.194.1 Save a picture and screen notes held every button's
  words to one line, so a changelog entry in a thing's history ran far past its panel and made the picture much wider than the window.
  Only a button whose words fit one line on screen is held to it now, so Build is still never split. src/lib/pictures/capture.ts.

### Changed

- **The plugin pages agree with each other and with the program.** One way to sign and publish our own plugins, with the same folder,
  key and signer on both pages; the plugin key is said to be still to be made; AI services are in the table of what a plugin asks for;
  and a job's own time limit is told apart from a report's. docs/plugins.md, docs/publishing-plugins.md, docs/plugin-abilities.md.
- **The architecture page names files and functions, never line numbers or counts**, which had gone stale since 0.69.2. Its worked
  example, its list of online kinds and its table of the gate's steps are as the code stands; Updates, System activity and Setup have
  sections of their own. Nothing in the program changes. docs/architecture.md.

## [0.215.0] - 2026-12-23

**The tool kit is ready before a page asks it**, so pages of small readings open a little sooner (slice sp-s5.2 of phobos-rimworld,
on tool kit 1.318.0; the owner's go and card of 23 Dec 2026). For every game. No new setting.
docs/design-record.md.

### Added

- **Three runs of the tool kit wait, begun once the first page is ready**, and each answers one reading and ends. A small reading then
  takes about a tenth of a second less; a long one is no different. They show as three small Python processes in Task Manager, go
  while memory is short, and end when the Companion closes and before an update installs. src-tauri/core/src/ready.rs.
- **Only what reads is given one**, and none begun with an older kit, another game's tools or an older PATH is ever used. When none can
  be used, an ordinary run starts, as before.
- **Each page's timing counts the runs that were begun beforehand** (`kit.ready` in its capture), so About's How fast pages open can be
  explained. src-tauri/core/src/page_times.rs.

### Changed

- **The tool kit's compiled files are kept, in the tools' cache, by version of the Companion.** Without them every run compiled the
  kit again. The kit's own folder and your repositories still gain none, and **Clean up** offers those of a version no longer used.

- **Each page of the documentation has a word budget, held by the gate.** The README and the pages of docs each have a number in
  config/doc-budget.json, their size after the clean-up of 23 Dec 2026 plus a quarter; a commit that takes a page over it fails until
  the page is tightened or its number raised. Tool kit 1.317.1, from 1.316.0, brings the check. Nothing in the program changes.
- **The plugin and architecture pages are shorter and say what is true now.** How the plugin designs were reached is kept whole in
  docs/history. No page labels anything as not looked at: the README points at the test list instead.
- **Tool kit 1.316.0, from 1.315.0.** Only the shared rules changed: a screen reads clearly, seven lines that every page here is now
  held to when it is next designed or changed. Nothing in the program changes.

## [0.214.0] - 2026-12-23

**About's How fast pages open also says how soon a page had something to read**: the moment it showed what it found last time, while
it read again (toward slice sp-s3.5 of phobos-rimworld, whose gain could not be seen before). For every game. No new setting.
docs/design-record.md.

### Added

- **A column, Something to read after**, beside One opening, and in a page's own table version by version. It says in how many of your
  openings, where not in all. It is empty where no last answer was shown, and for versions before this one.
  src/lib/about/PageSpeed.svelte, src-tauri/core/src/page_times.rs.
- **Openings you left early count in it too**, since you may have left because you had read what you came for.

Measuring costs no more messages or files than before.

## [0.213.0] - 2026-12-23

**More pages open with what they found last time, and nothing is read twice** (phobos-rimworld's slice sp-s3.5; the owner's go and
cards of 23 Dec 2026). No new setting. docs/design-record.md.

### Added

- **The last answer at once, on every page that usually takes over a second**: Changes, Timeline, Code map, Code health, Make-up,
  Logs, Texts, Plans, Publish, Designs and Settings, as Tests, Mods and Mod list did. A line says when it was read, and buttons that
  change something wait for the fresh one. From the second opening on. config/kept-answers.json, src/lib/shell/KeptNote.svelte.
- **The line says when another version of the tool kit made that answer.** One this version could not show properly is left out.
- **Tests says when the game's own notes report a fault** in something a row waits for, under **Look into this** (tool kit 1.315.0).
  src/lib/tests/presentation.ts.

### Changed

- **Going back to Changes, Code map, Code health, Make-up or Texts reads nothing when nothing has changed.** Read again always reads.
  What is held is let go when the PC runs short of memory. src-tauri/core/src/held_answers.rs.
- **A page takes the answer of the same reading already running**, whoever asked for it. Before, only one read ahead could be shared.
  src-tauri/core/src/lanes.rs.
- **The Guide and the test list say what the shared rule on testing now says**: only your word makes a row tested or passed, and a
  test list may also mark a row accepted, by proof or as seen often (toward slice ta-s1 of phobos-rimworld). docs/test-list.md.

### Fixed

- **Opening Mods read the installed mods and the textures twice**: once for the page, once for the number beside its name.

## [0.211.0] - 2026-12-23

**When a plugin's job fails or is stopped after it was paid for, the Companion says what came and what it cost** (the owner's screen
note of 23 Dec 2026: "Did anything get made and was I charged?"). It works for past jobs too, for every plugin and game. No new
setting. docs/plugin-abilities.md.

### Added

- **How many pictures, sounds or answers had come, and about what you were charged**, over the plugin's own page and under **What
  plugins did**. It also says when you were charged and nothing came. src/lib/plugins/jobs.ts, JobCame.svelte.
- **Finish it with what came**: a job that failed after its pictures came can be run on from there, with nothing asked or charged
  again (the owner's card of 23 Dec 2026). The plan is shown again first and waits for your yes. Only for jobs begun with this
  version or later. src-tauri/core/src/plugin_jobs.rs, `plan_to_finish`.
- **A button over the plugin's page opens the folder they are kept in**, so you can look before paying again.
  src/lib/plugins/JobAnswers.svelte.

### Changed

- **Show the answers is now Open the folder with what came**, which is what it does.

### Fixed

- **The reason a job failed no longer runs into the sentence before it.** It now starts with **Why:**.

## [0.210.0] - 2026-12-22

**Going back to the page you left is instant, and it is just as you left it** (phobos-rimworld's slice sp-s2.2 and slice sp-s4; the
owner's go and choices of 22 Dec 2026). **One new setting:** Settings → Games, **Pages kept in memory**: **0**, **1**, **3** or
**5**, starting at **1**. docs/design-record.md.

### Added

- **Pages kept in memory**: the last page you left keeps its tab, filters, choice and place. More can stay, for more of the PC's
  memory; the panel says what a page usually holds here, once enough have been opened. src/lib/shell/keep.ts, keeping.svelte.ts.
- **A page that comes back checks whether anything it shows has changed**, and reads again only then, with the old answer still
  there to read. Buttons that change something wait until it has. src-tauri/core/src/changed.rs, src/lib/shell/PageFrame.svelte.
- **A page with something unfinished on it is never read again by itself**: it says that something changed, and most offer **Read
  again now**.
- **Kept pages are let go** when you change game, and while less than a tenth of the PC's memory is free.

### Changed

- **Pressing a kept page's name returns to where you left it.** Pressing it again on the page goes to its start.
- **The Mods page's look when you come back to the window** is now the same one, so there is one such look in the program.

## [0.209.0] - 2026-12-22

**A design slice built in another repository is handed to a session there** (phobos-rimworld's design row HO10; the owner's go of
22 Dec 2026). Tool kit 1.311.0 to 1.312.0.

### Changed

- **Hand off's prompt is for the repository the slice is built in**, with that repository's rules, checks and release steps, where
  all of the slice is built there. Before, it was always for the repository the design list is in.
- **Save to the queue tells a session starting in that repository**, and the words after saving name it. They named the design
  list's repository. src/lib/designs/HandoffPanel.svelte.

## [0.208.0] - 2026-12-22

**The Companion times how long its own pages take to open, and ranks them for you** (phobos-rimworld's slice sp-s1.2; the owner's
go of 22 Dec 2026). Look under About, **How fast pages open**. It runs by itself, and nothing leaves this PC. **One new setting**,
for where the timings are kept. Tool kit 1.310.1 to 1.311.0. docs/design-record.md.

### Added

- **How fast pages open, on About**: every page ranked by how long you have waited for it, with your middle opening, the wait for a
  turn, the time in the tools, the size of their answers, the drawing and the window's memory afterwards. Compare one version with
  another, or press a page to see it version by version. A change is said only from three openings in each.
  src/lib/about/PageSpeed.svelte, speed.ts.
- **Each opening is one Phobos Scope capture**, written by Scope's own recorder, so Scope can open it too. A page you leave early
  still counts towards the time you waited. src-tauri/core/src/page_times.rs, src/lib/shell/openings.ts.
- **What the measuring itself costs is shown apart** from the pages' own times.
- **A setting for the folder**: Settings → Folders and files, **Timings of the Companion's own pages**. Unset, they go in the tools'
  cache folder. **Clean up** lists those of a version not used for two weeks; the figures themselves stay, and are in the records
  copy.

### Changed

- **How long a reading usually takes is known in one place**, which the timings and the limits on a stuck reading now share.
  src-tauri/core/src/watched.rs.

### Fixed

- **A reading that was ended no longer counts as one that answered.** Its time could make the Companion wait far too long before it
  dealt with the next stuck reading of that kind. src-tauri/core/src/watched.rs.

## [0.207.0] - 2026-12-22

**Every page now follows three rules, so that a later version can keep pages in memory** (phobos-rimworld's slice sp-s2.1; the
owner's cards sp-first-slice and sp-page-rules-order, 22 Dec 2026). **Nothing is kept yet, no setting is added, and pages look and
work as before.** Tool kit 1.310.0 to 1.310.1, which stops the Mods page stalling. AGENTS.md, "The page rules";
docs/design-record.md.

### Added

- **A page's place holds still while the page is hidden.** Its tab, its choices and what it has open stay as they were left, and an
  answer that comes late never moves the page in front. src/lib/shell/thisPage.svelte.ts, src/lib/navigation/navigation.svelte.ts.
- **A page is asleep while it is hidden.** Its clocks, polls, listeners, shortcuts, charts and waiting bars stop, and the globe gives
  back its graphics memory. A hidden page is taken out of the window altogether, so Go to anything, a screen note's picture and a
  screen reader never meet it. src/lib/shell/PageFrame.svelte.
- **A page says when it holds unsaved work or a running job**, so it will never be let go with it.
- **The gate holds the rules**: a new page that reads its place, runs a clock or offers its keys the old way is refused
  (config/code-guards.json), and a check keeps every page alive at once and looks for anything a hidden one still runs
  (tests/accessibility/page-rules.spec.ts, tests/kept/).

### Changed

- **An added plugin's page is not kept at first**, and docs/plugin-authors.md says so. Leaving Chat still ends its agent, leaving
  Explorer still lets its snapshot go, and leaving Memory still gives back its key in the game.

### Fixed

- **The Mods page no longer sits for minutes at a full bar** (the owner's screen note 20261222-173410). While any session was editing
  code, it read the settings changes again for every installed mod's version, about 18 seconds each. It now reads them only for mods
  an install would change, and the bar moves and names the mods as it goes (kit 1.310.1).

## [0.206.0] - 2026-12-22

**The Companion has a test list of its own, so a design built in it can be seen in play** (phobos-rimworld's slice dp-s6; the
owner's card sp-seen-on-screen, 22 Dec 2026: "Companion gets its own test list"). Tool kit 1.309.0 to 1.310.0. docs/test-list.md;
docs/design-record.md.

### Added

- **Tests shows the Companion's own rows, under D'thorga Tools**: eleven things to look at on screen, from the pages design slices
  built and the newest changes, each with what to do and what passes. Press **Passed** or **Failed** as for a mod. Each later
  version adds its own rows. docs/test-list.md, config/test-evidence.json, src/lib/tests/TestsPage.svelte.
- **On Designs, a slice can name test rows in another repository's list**, shown with that repository's name, and your verdicts
  there count towards **Seen in play**. The button opens Tests at that row, under the right entry. When that repository is not on
  this computer, the mark says how many rows it could not look up. src/lib/designs/DesignsPage.svelte, presentation.ts, types.ts.

### Fixed

- **A version button on Designs opens the changelog of the repository it was built in**, even when that is under another entry on
  your list. It opened Changes under the game you had chosen, which could not show it. src-tauri/src/designs_page.rs,
  src-tauri/core/src/games.rs.

## [0.205.0] - 2026-12-22

**One stuck reading no longer freezes every page** (the owner, 22 Dec 2026: "Can we defend against this sort of thing in the
future?"). Tool kit 1.308.1 to 1.309.0. guide/term-last-reading.md; docs/design-record.md.

### Added

- **A bar that waits names what is in the way, and for how long, with Stop it.** Under "Waiting for other readings to finish" is each
  reading it waits for: those holding the three turns, or the one using something it needs. **Stop it** ends one of the Companion's
  own readings, and the page that asked for it says so. A run started elsewhere, such as an agent session's, is listed without it.
  src/lib/shell/ProgressBar.svelte, src-tauri/core/src/at_work.rs.
- **A reading that will never answer is ended, and its page says so.** After a minute it lets a waiting reading go first and reads on.
  After ten minutes of silence, or two hours in all, it is ended. One that is usually slow gets more time.
  **Nothing that builds, installs or writes is ever ended or stopped this way.** src-tauri/core/src/watched.rs, lanes.rs.
- **On Windows, readings end with the Companion even if it crashes.** src-tauri/core/src/process.rs.

### Fixed

- **A reading begun in the Companion's first seconds no longer stays behind when you close it.** Until the tool kit had said what each
  report does, the Companion took such a reading for one that might write, and left it running. src-tauri/core/src/kit.rs.

## [0.204.1] - 2026-12-22

**Pages no longer stall at "Waiting for other readings to finish"** (the owner's screen notes of 22 Dec 2026, 20261222-142949 on
Make-up, "It seems this page has stalled", and 20261222-144759 on Mods, "This is stalling too"). Tool kit 1.307.0 to 1.308.1.

### Fixed

- **A reading of a repository's code that never ended no longer holds up every other page.** A C# class built on another of the same
  name (`Net<T> : Net`), new in phobos-rimworld that day, sent the kit's reader round for ever. The Companion runs three slow readings
  at once, so once they were all stuck or waiting on the stuck one, every other page waited for a turn that never came. The mods were
  not at fault, and earlier versions of the Companion stall on the same code (kit 1.308.1).

## [0.204.0] - 2026-12-22

**The handoffs you save from Designs show in your code editor** (the owner, 22 Dec 2026: "Move the kit pin in phobos-companion to
1.307.0"). Tool kit 1.303.0 to 1.307.0. **Press Update the add-on** in Settings, Setup, Add-ons for your editors, then open your
editor again.

### Added

- **A Handoffs list in both editor add-ons this version carries**: VS Code's D'thorga side bar (kit 1.306.0), and a **D'thorga:
  Handoffs** window in Visual Studio (kit 1.307.0). Each handoff can be copied, opened at its record's rows and marked taken. In VS
  Code, **Start in Claude Code** opens a new panel with the prompt filled in and not sent; in Visual Studio, **Read the prompt**
  opens it to read. guide/page-designs.md, guide/task-install-editor-add-on.md.

### Fixed

- **A test of the Chat page's permission questions no longer fails on a busy computer**: it now waits for the decision it checks.
  The Chat page itself is unchanged. src-tauri/core/src/tests/acp.rs.

## [0.203.1] - 2026-12-22

**Workshop uploads commit their own records, and a version Steam refused can be sent again** (the owner, 22 Dec 2026: "Bring
Companion to the latest version and publish"). Tool kit 1.302.0 to 1.303.0.

### Fixed

- **An upload's record is committed by the upload again**, where every one since 15 Dec 2026 had been left for a session to commit
  by hand. An earlier record left behind goes in with the next, and a line saying a record was not committed or pushed now starts
  "Warning:", so the run's lines mark it (kit 1.301.0). The Publish page runs the same uploader.
- **A version whose upload Steam refused after its pictures' tag was pushed can be uploaded again**, the tag kept while its pictures
  are unchanged (kit 1.303.0): phobos-rimworld's Farming 0.22.0 had failed at every batch since 20 Dec 2026.

## [0.203.0] - 2026-12-22

**Picks takes several tries, ranked, and asks what they mean** (the owner, 22 Dec 2026: "Within the, "Picks", area of
Companion, I am sometimes left desiring the ability to choose multiple things", then "Maybe give the ability to rank those multiple
choices, too?"; their choices by card the same day: what the choices mean is theirs to say each time, and they are ranked by
dragging). Tool kit 1.295.1 to 1.302.0.

### Added

- **Add Try … to your choices** under the tries, or the key **A**, puts the try in focus into **Your choices, best first**, and
  each try shows its place (**Choice 1**, **Choice 2**). **Drag them into order**; **Up**, **Down** and **Take out** do the same
  from the keyboard, since nothing on a page needs a drag. With two or more, **What they mean:** offers **Only the first ships; the
  rest guide the next tries** (the default) and **Every one ships, as variants, in this order**. **Pick these …, in this order**,
  or Ctrl+Enter, keeps them through the kit's `picks answer` (kit 1.302.0's ranked `--pick` and `--use`). An answered pick shows
  its choices again when opened, and the "You picked" line names them and what they mean. A slot's cards are answered one card at
  a time, so choices from two cards are refused, in words. src/lib/picks/PickView.svelte, PicksPage.svelte, presentation.ts,
  src-tauri/src/picks_page.rs, locales/en-AU.json, guide/page-picks.md.

### Changed

- **One copy of the function that moves an item in a list**, `src/lib/shell/order.ts`, for the Picks choices and the Publish
  page's gallery and cards, which each kept their own.

## [0.202.0] - 2026-12-20

**Designs hands a slice to a session, and shows which slices can run together** (phobos-rimworld's slice ho-s4.2, HO6 to HO8 of
its design-handoffs record, beside the kit's queue in ho-s4.1; the owner's go of 20 Dec 2026, given by starting the session).
Tool kit 1.293.0 to 1.295.1.

### Added

- **Hand off on each firm slice's row**, or **Hand off to plan** when it has no go. It opens the slice's prompt under the row,
  read from the tool kit's `design-progress handoff`, and **Copy the prompt** puts it on the clipboard. The page says first whether
  the handoff is to build, to plan, or to build with a warning. A built slice's button is greyed, with the words "Built: nothing
  to hand off." The copied text is exactly what the kit prints. src-tauri/src/designs_page.rs, src-tauri/src/lib.rs,
  src/lib/designs/HandoffPanel.svelte, presentation.ts.
- **Save to the queue**, beside Copy where agent sessions are in use, keeps the handoff in this program's handoffs folder through
  the kit's `design-progress queue-add` (kit 1.295.0), on a press, so the next session that starts in that repository is told of
  it. A slice already queued and not taken is refused, with the kit's words.
- **A Run together switch** puts the kit's `design-progress plan` in place of the projects: one block per wave, each slice with
  its project, its record and rows, and each clash in words under the slice it holds back ("Same files (keeps them apart): ...").
  A mod raised by more than one slice is listed once at the top (kit 1.295.0's `sameMod`). A slice that names no files is marked
  as never safe. The plan takes some seconds, so it shows the same progress bar as the lists. src/lib/designs/RunTogether.svelte.
- **Ask a session beside a wave, a clash between two slices and a shared mod**, naming the slices with their records and rows, for
  the one question no list can answer: whether the designs agree in meaning. A claim held now gets no Ask button, because it is not
  a question of meaning (an agent choice for the owner to revise). guide/page-designs.md, locales/en-AU.json.

The page still never writes a list, a card or a claim. The handoff and the plan run only while the kit's manifest calls them
`reads`, and the queue only while it calls it `writes`, each for a repository that keeps design lists and a slice ID the host
checked. Checked with the kit's plan across phobos-rimworld, phobos-modkit and
phobos-companion; phobos-rimworld is the only one with ready slices so far.

## [0.201.0] - 2026-12-20

**The Designs page opens again, with a progress bar while it reads** (the owner's screen note of 20 Dec 2026: "I think this has
stalled? It definitely needs some kind of progress bar"). Since 0.200.0 it stayed on "Reading the design lists…" for good, even
after closing the program.

### Fixed

- **A slice built by a commit stopped the whole Designs page from drawing.** Tool kit 1.292.0 (in this program since 0.200.0) lets a
  slice that changed no mod's files name the commit that built it instead of a version, and phobos-rimworld's ho-s5 was the
  first. The page expected every build to name a mod and a version, so drawing that row failed, and the page was left showing
  "Reading" with nothing to say why. A commit build now shows as **Commit 240f656e7**, a button that opens the code viewer on that
  commit; a version opens its changelog as before. src/lib/designs/types.ts, presentation.ts, DesignsPage.svelte,
  locales/en-AU.json; the window checks now draw a slice built by a commit beside a version, which the old page froze on.
- **A design list the page cannot draw now says so**, with what went wrong and **Read again**, as the Timeline has since 0.117.1,
  never a page left reading. src/lib/designs/DesignsPage.svelte, locales/en-AU.json.

### Added

- **Designs shows a progress bar while it reads**, with the tool kit's words, as other pages do. Home's "Needs you" rows read the
  same way. src-tauri/src/designs_page.rs, src-tauri/src/lib.rs, src/lib/designs/desktopClient.ts, DesignsPage.svelte,
  guide/page-designs.md. Checked on phobos-rimworld, the only repository on this PC that keeps design lists so far.

## [0.200.0] - 2026-12-20

**Tests has a Seen often shelf** (phobos-rimworld's card rv-judging-pace, the owner's "Both", 20 Dec 2026): rows the game noted
working many times, on several days, in more than one save, stand apart from rows seen once, so the rows most worth your word come
first. It is a step before your verdict, never one. Tool kit 1.290.0 to 1.293.0.

### Added

- **A Seen often shelf, first on Tests**, from the tool kit's new judgment of how steadily each row was seen (kit 1.293.0: by
  default 10 notes on 3 days, from 2 saves or on 2 things, every part seen and nothing out of order). The page opens on it when it
  holds anything. Seen working keeps the rows seen less often. The waiting count on Home and the page list counts both shelves, and
  Changes and Make-up count a row seen often as seen. src/lib/tests/presentation.ts, types.ts, links.ts,
  src/lib/makeup/presentation.ts, src/lib/shell/waiting.svelte.ts, locales/en-AU.json, guide/page-tests.md.
- **Each row seen working says how often**: "Noted 14 times on 5 days, in 2 saves", or on so many things where the notes name no
  save, and "That is seen often, a step before your word" once it is. src/lib/tests/TestsPage.svelte, locales/en-AU.json.

## [0.199.1] - 2026-12-20

**The window checks wait for the window to be up before they press a page's key**, so a key pressed while the page still loads is no
longer lost on GitHub's slower machine. 0.199.0's checks failed there for that reason and it was never published: this version
carries its Plans page (phobos-rimworld's slice fa-s6.4) unchanged.

### Fixed

- **Fifteen window checks, in eleven pages, pressed a page's key straight after loading the window**, and on a busy machine the key could arrive before
  the window listened for it, so the check failed at random (the picks page's zoom check, most often). Each now waits for the
  window's heading first. Nothing in the app itself changed.

## [0.199.0] - 2026-12-19

**A new Plans page shows who plans against you in your newest save, and what each side knows of the other** (phobos-rimworld's
slice fa-s6.4, FA124, your go of 19 Dec 2026: "They have my go").

### Added

- **Plans** (Shift+I, under Play): the plans of attack in the newest save, from the game's tools' plans report. It shows who plans,
  from which town, against which of your places and why, each plan's stages with their days, and what each faction, town or colony
  knows of the other side, since when and how. A line of totals counts the plans afoot, those ended and those that became an
  attack, and the things known, and says when anything is worth a look. **Read again** reads the save again after the game saves.
  The page only reads.
- **A game whose tools read no plans is told so in words**, and a set of tools (not a game) is told it has no saves to read. The
  page finds the report by what it does (the manifest's `plans` surface), never by a tool's name, so another game's tools can serve
  it too. Checked on two games: RimWorld, whose tools read your newest save (10 plans and 9 facts), and Ostranauts, whose tools have
  no plans report yet, so the kit's manifest offers none and its page says so.

### Changed

- **The tools are kit 1.290.0** (from 1.286.0). It adds the game-free plans report and the RimWorld save reader's `plans` report,
  save checks that know the world's places and factions (1.290.0), and the design-progress handoff and plan (1.287.0 to 1.289.0).

## [0.198.0] - 2026-12-19

**Designs now shows which slices you have seen working in play, from your verdicts on the test list** (phobos-rimworld's slice
dp-s4, your go of 19 Dec 2026: "Create new sessions for the next lot of work"; your card dp-seen: "When every test row it names has
a passed verdict; counts shown otherwise").

### Added

- **Seen in play is filled in on Designs**: a slice's mark fills once every test row it names has your **Passed** verdict. Until
  then the ring is empty with a count beside it, such as **1/2**, and its words say "1 of 2 test rows passed". A row passed in
  part, or only seen working by the game, does not count yet. A slice that names no test rows keeps the dotted ring, "not worked
  out yet", and the totals line counts each seen slice.
- **Test rows:** under a slice's name lists the rows it names by number, each a button that opens Tests at that row, where you
  give your verdict.

### Changed

- **The tools are kit 1.286.0** (from 1.285.0), whose `design-progress list` works out seen in play from the test list and the
  verdicts you give on Tests, with the count, through the same code as the Tests page's report.

## [0.197.0] - 2026-12-19

**A new Designs page shows how far along each design is, slice by slice, and Home tells you which slices wait on you**
(phobos-rimworld's slice dp-s3, your go of 19 Dec 2026: "Go ahead with dp-s3"; your card dp-page: "a Designs page, plus one Home
'Needs you' row per slice waiting on the owner").

### Added

- **Designs** (Tools group, **Shift+L**): every design project in every repository that keeps design lists (`config/designs`),
  the most recently worked on first. Each project shows its records and a totals line ("2 slices: 1 built, 0 seen in play, 1
  waiting"). Each firm slice is a row with its four steps as marks: designed, answered, built and seen in play. A filled mark is done and an
  empty ring is not yet. A dotted ring means it can't be worked out yet, as seen in play is until your test-list verdicts feed it. Each mark says its
  words on hover and to a screen reader. **Waits on** links each wait to where it is: a question opens Decisions at that card,
  a picture opens Picks at that pick, and another slice moves to that slice. A built version opens its changelog on Changes.
  What waits on you is in bold. Sketches are greyed below, and dropped and merged slices wait behind **Show dropped and merged
  slices too**. The page only reads. Checked with the kit's list on two games' repositories: phobos-rimworld (one project, three
  slices waiting on you) and phobos-ostranauts (no lists yet: the page says how a repository starts one).
- **Home's "Needs you" gives each slice that waits on you a row of its own**: the slice, its design, what it waits on you for
  (a go, a question you haven't answered, a picture you haven't picked) and **Open in Designs**. Shown where Decisions and Picks
  are, with the agent-session features.
- **Decisions opens at one card when a link names it** (focus `decision`, as `repository/id`): the card is marked and scrolled
  to, once, so answering doesn't move the page.

### Changed

- **The tools are kit 1.285.0** (from 1.282.0, taking in 1.283.0's `design-progress` command and 1.284.0's gate step). 1.285.0
  says what kind each wait is, which slices wait on you, and when each design list last changed, so the page reads the kit's
  report and never the lists themselves.
- **Decisions, Picks and Designs share one list of repositories** (`games::every_repository_here_and_own` in `companion-core`),
  where Decisions and Picks each had their own copy.

## [0.196.2] - 2026-12-18

**One repository's broken picks file no longer empties the whole Picks page**, as Decisions was put right in 0.196.1 (your
answer of 18 Dec 2026, card `decisions-page-refusal`).

### Changed

- **The tools are kit 1.282.0.** Reading the picks keeps a picks file the tools refuse to its own repository, with the reason,
  and reads every other repository's picks as before.

### Fixed

- **Picks shows every repository's pictures and sounds even when one repository's picks file has a mistake.** A pick the tools
  refuse (an id such as "Bad Id") in one repository's picks file, not yet committed, stopped the whole page: the tools refused the
  reading, so no repository's picks showed, and the checks before a commit stop it only once it is committed. Now that
  repository's name stays at the top of the page with what happened, that your picks are kept, what happens next and **Ask a
  session**, the tools' reason folded under **Technical details**, and every other repository's picks show as before. The Guide's
  **Picks** page says so. Kit 1.282.0.

## [0.196.1] - 2026-12-18

**One repository's broken decisions file no longer empties the whole Decisions page** (your answers of 18 Dec 2026, cards
`decisions-page-refusal`, `gate-reads-decisions` and `claims-one-name`).

### Changed

- **The tools are kit 1.281.0.** Every repository's checks now read its decisions and picks files as the Decisions and Picks pages
  do, and refuse a card they could not show before it is committed; a file claimed on Home's board is named with its repository,
  so two sessions writing it differently hold one claim.

### Fixed

- **Decisions shows every repository's questions even when one repository's decisions file has a mistake.** On 18 Dec 2026 one
  card in phobos-rimworld with an option id the tools refuse ("x1.5") stopped the whole page: the tools refused the reading, so no
  repository's questions showed. Now that repository's name stays on the page with what happened, that your answers are kept,
  what happens next and **Ask a session**, the tools' reason folded under **Technical details**, and every other repository's
  questions show as before. Read on phobos-rimworld and phobos-companion, and on a copy of the broken card. The Guide's
  **Decisions** page says so. Kit 1.281.0.

## [0.196.0] - 2026-12-17

**A commit that moves a submodule's pin shows what the move brought** (your request of 17 Dec 2026).

### Added

- **Inside, in the code viewer: the commits a moved submodule pin brought, each one opened like any other commit.** A commit that
  only moved a pin showed one line taken out and one put in, and the code it stood for could not be reached: 0.195.1 moved the
  tools from 1.278.0 to 1.279.0, and the tools' own commit d77f5de was nowhere to be seen. Now, under the commit's totals,
  **Inside …** names the submodule, from which commit to which, and lists the commits between, newest first, each with its files,
  lines added and removed and the changelog entries it wrote. Press one and it opens in the viewer as its own commit: its files,
  How it connects, names to follow, pictures and Open in your editor all read from the submodule, and Back returns to the commit
  that moved the pin. A pin moved back lists the commits it took away. Everything is read from the submodule as it is on your
  computer and nothing is downloaded: a submodule that doesn't hold those commits, or isn't there, says so. Pages that change
  anything still take only your own repositories, never a submodule. Read on phobos-companion (0.195.1's move) and
  phobos-rimworld (its pin from 1.276.0 to 1.277.0); phobos-ostranauts' one pin commit added its submodule, and says so. The
  Guide's **See the code behind a changelog entry** has a new part, **Read what a moved submodule brought**. Kit 1.280.0.

## [0.195.1] - 2026-12-17

**Changes opens in about half a second instead of nine** (your go-ahead of 17 Dec 2026, after asking what the cache was about).

### Fixed

- **Changes remembers which commit wrote each changelog entry.** To find it, the tools replay every change ever made to each
  changelog, and that replay was 8.4 of the page's 9.2 seconds on phobos-rimworld. Mods already kept those answers; Changes now
  shares them, so either page reading a changelog spares the other. A changelog with a new commit, or an edit not committed yet,
  is read afresh, so an answer is never stale. Measured on phobos-rimworld: 12.3 seconds with nothing remembered, then 0.5, with
  the same answer to the byte. Opening an entry's code takes its commit from the same answers.
- **The Companion's tools and your repository's own no longer throw away each other's remembered answers.** Each version of
  the tools emptied what another version had kept, so whenever a session ran the repository's tools, Mods and Changes worked
  everything out again on their next reading. The first reading after this update starts once afresh. Kit 1.279.0.

## [0.195.0] - 2026-12-17

**Install only what's committed and safe, on Mods** (your request of 17 Dec 2026: a button that "will only install/compile new
updates ... that are both safe and are fully commited", for when "the AI has other things in mind" and you want to play).

### Added

- **Install only what's committed and safe, on Before you play.** One press reads each repository first and changes nothing. One
  question lists each mod that would go in, from the version you have to the new one, and each update that waits, with why: a
  session holds a claim on its next version; its changelog warns about saves; or installing it would take away changes you have
  now. **Yes, install these** then builds and installs them. Your choices by card: it builds in **a clean copy of the last commit
  on GitHub**, so files a session is still changing and commits not pushed never reach the game, and your repository is only
  read; **safe** means no session's claim, its commits on GitHub and no save warning; and **one yes** first. Every install still
  keeps the copy it replaces as a backup, in your repository's usual backups folder. **The first press builds every project once
  in the clean copy**, so it takes longer than later ones. Today it would put six of your RimWorld mods in and hold Signals and
  Society back for two sessions' claims. It was read on phobos-rimworld only, the one game whose repositories keep
  `config/installs.json`; no install was run, since RimWorld was open.
- **A setting for where the clean copies live: Clean copies for installing** (Settings, Folders and files), by default in the tools'
  cache, on K: for you. Kit 1.278.0 brings it, with `installs committed` and `installs install-committed`.

## [0.194.2] - 2026-12-17

**A picture or a screen note taken on a plugin's page shows the plugin's page** (your screen note on Art and Sound's bench, 17 Dec
2026: "it looks like the screenshot for this isn't being taken properly either x_x").

### Fixed

- **The plugin's page is in the picture, as you saw it.** The Companion draws its own pages into a picture itself, but a plugin's
  page sits in a locked frame it cannot read, so that part came out blank. It now asks Windows' window engine for a picture of the
  window as it shows, and lays the frame's part of it in at the frame's place. Nothing is asked of the plugin, so a plugin cannot
  put anything else in its place. Where the frame is partly out of view it is scrolled into view for the picture, then back.
  Where the engine's picture cannot be had, the frame's place is crossed through, so a gap is never mistaken for an empty page.
  **A report to the Companion's makers on GitHub** still crosses it through, since a plugin's page may show your folders.
  A larger picture than the window is expected: it holds the whole page, the parts scrolled out of view too, at the screen's own
  sharpness: the note's 2741 by 1779 fits the page alone, without the page list, in a window 2752 wide drawn at 125%.

## [0.194.1] - 2026-12-17

**Check what they mean for ours no longer sits at "Checking our XML patches 4 of 5" with no word why** (your screen note on Mods,
17 Dec 2026: "This seems to have stalled?").

### Fixed

- **The XML step no longer waits behind a second kit that rebuilt the same index.** The step reads an index of every active
  mod's Defs, kept in the kit's cache on K: and shared by every tool. The Companion's own kit (1.275.0) and the repository's
  pinned one (1.276.0) each threw the other's index away and built it again, and any other run waited, silent, for up to 20
  minutes for the build to finish. Kit 1.277.0 shares the index between kits that read it the same way, and the bar now says
  under "4 of 5" when it is reading every mod's Defs again or waiting for another run that is. Kit 1.276.0 also comes in, so a
  patch that runs before the one that adds the part it needs is now listed as a problem, not counted as found (none of yours
  today).
- **Buttons in a screen note's picture keep their words whole.** The picture drew Build as "Buil" over "d": it keeps each button
  as wide as on screen, but draws the words in a slightly wider stand-in font, and a panel lets words break anywhere. In the window
  itself the button has room to spare.

## [0.194.0] - 2026-12-17

**Publish sends through the Steam client again, and a game's update that changes its Steam library is heard of before you press
it** (your screen note on Publish, 17 Dec 2026: "I have no idea what's going on ;_;", and the same day: "add the update-check
warning too").

### Added

- **"Since you last played" says whether the game's Steam library still suits Publish.** The check after an update now ends with
  one line about the game's Steam library, read from its file: ready; newer than Publish has sent through before, which should
  still work and your next upload will show; or that sending through the Steam client will stop, with what is missing. It also
  says when the library changed in the window. Today it reads "newer (SteamUtils v011)" until an upload through it works. Kit
  1.275.0's `steam` answer.

### Fixed

- **Uploads no longer stop on "The game's Steam library has none of the interface versions the tools know".** RimWorld's update
  of 17 Dec 2026 replaced its `steam_api64.dll` with one whose ISteamUtils is `v011`, and the kit knew only `v010` and `v009`, so
  PhobosFramework failed and PhobosChemistry, PhobosRadioFramework and PhobosVehicles were skipped behind it. Kit 1.274.1 tries
  every version from the newest down, so a later raise will not stop Publish again. Nothing went up, so nothing on Steam changed:
  press **Send these 4** again. PhobosSubmarines stays left out until it has a cover at `About/Preview.png`. Kit 1.271.0 to 1.275.0
  (1.272.0 to 1.274.0 bring save maps, each map's own cost and place round trips to the kit's tools).

## [0.193.1] - 2026-12-16

**Find VS Code's themes on this computer lists each theme once** (your screen note on Settings → Look and keys, 16 Dec 2026:
"There's a lot of repetition in the VS Code themes?").

### Fixed

- **Each VS Code theme is listed once, from its newest copy.** Abyss and VS Code's other themes were listed three times on your
  computer: once from each of the two version folders the per-user VS Code keeps beside the program while it updates
  (`b0a88f1ae0` and `c1c08d4bc3`), and once from the copy in Program Files. The list told copies apart only by their file, so three
  files meant three rows. It now tells a theme by its extension's id (such as `vscode.theme-abyss`) and the theme's own id, and keeps
  the copy with the highest extension version, then the most recently changed file. The same folds the old versions an extensions
  folder keeps (`.vscode\extensions` holds two of several extensions), and the same theme from Insiders or an editor built from VS
  Code. A theme of the same name from another extension stays a row of its own.
- **The Companion reads versions of editors and their extensions one way.** The theme list and the editor add-ons' "newest
  installed copy" now share one reader, which also reads a version such as `1.5-beta` as 1.5, where the add-ons' reader made it 1.0
  by losing a part that has words after its digits.

## [0.193.0] - 2026-12-16

**Installing or uninstalling the Companion never deletes your records, and copies them first** (you, 16 Dec 2026, after
reinstalling 0.191/0.192 emptied the Companion's data folder: your verdicts, history, screen notes, shortcuts and settings; and
"Deleting personal data must never be possible by blind clicking: never on reinstall or update paths, never a tick box").

### Fixed

- **The uninstaller's "Delete the application data" box deletes nothing.** It was the only place Tauri's installer (2.12.4) deletes
  the data folder (`%LOCALAPPDATA%\org.phobosdthorga.companion`), and a reinstall runs the old version's uninstaller, box and all,
  from the "already installed" page. Now the uninstaller clears the box before it is read; if you ticked it, it says your records
  were kept and where. Nothing in the installer or uninstaller deletes them; delete the folder yourself if you ever want them gone.
- **Your records are copied before every install and uninstall**, into a new dated folder in `Documents\Dthorga Companion
  records\Before installs` (agent default): as soon as the installer's window opens, before the "already installed" page can run an
  old uninstaller, or before installing when it runs with no window, such as an update; and by the uninstaller before it starts.
  The browser cache is left out. If something cannot be copied, the installer says so and lets you stop. Older versions'
  uninstallers (0.192.0 and before) still have the working box, so the copy made as this installer opens is what guards the step
  up to 0.193.0.
- **The installer waits for the daily safe copies run.** It waited for the Companion's tools by looking at `python.exe`, but the
  run started at 03:00 uses `pythonw.exe`, which held `runtime\python\_bz2.pyd` open, so the install stopped on "Error opening
  file for writing". It now looks at `pythonw.exe` too, and asks, as for any tool, whether to wait for it or end it.

### Changed

- **Copies of your records are on from the first start** (tool kit 1.271.0): with no folder chosen under **Copies of the
  Companion's records** (`recordsBackupPath`, on the Settings page), they go to `Documents\Dthorga Companion records` in your home
  folder, every few hours while the Companion is open, as before. Your old choice of folder was in the settings file that was wiped,
  so **choose your NAS folder there again** if you want the copies on it.
- **Tool kit 1.271.0, from 1.270.0**: the default folder above.

## [0.192.0] - 2026-12-16

**The daily safe copies can run several times a day** (you, 16 Dec 2026: "there needs to be a sub-setting for it to run multiple
times a day, for if the user desires").

### Added

- **How often**, under **Daily safe copies** on a game's Safe copies card, once a time is set: **Once a day**, **2**, **3**, **4**,
  **6**, **8** or **12 times a day**, spread evenly from the time you chose. It starts at once a day, as before. The card then says
  "4 times a day, every 6 hours from 03:00" and when the next run is. Each run copies only what changed; the check of every copy
  still runs once a day (the tool kit's `--verify-daily`), as hashing every copy takes long once your Workshop mods are kept.

### Changed

- **Tool kit 1.270.0, from 1.269.0**: `safe-copies schedule --times`, behind the buttons above.

## [0.191.0] - 2026-12-16

**Your Workshop mods come back from your safe copies on one press** (your answer on the Decisions page, 16 Dec 2026: "Yes:
restore straight into the Workshop folder, on my press and yes").

### Added

- **Restore the … mods from your safe copies…**, on Home's note when a game's Workshop mods went after a sudden shutdown and your
  safe copies hold them. It asks first, naming the game and how many mods, and says to close Steam; on **Yes, restore them** the
  tool kit (1.269.0) copies them back into Steam's Workshop folder, and the note says how many files came back. It is refused while
  Steam runs; a file that differs from your copy, such as one Steam already downloaded again, is left as it is; nothing is deleted.
  Steam's own record of the mods is not in your copies, so Steam may still download again or remove some when it starts. Your safe
  copies hold no Workshop mods yet (the first daily run since kit 1.267.0 has not happened), so the button cannot show on your PC
  until one has. The tests stand in Steam and the kit.

### Changed

- **Tool kit 1.269.0, from 1.268.0**: the restore above, and the look's advice now names it.

## [0.190.0] - 2026-12-16

**Home notices when Steam took a game's Workshop mods after a power cut** (your request of 16 Dec 2026, after the cut of 15 Dec).

### Added

- **A note on Home when a game's Workshop mods are gone after a sudden shutdown.** On 15 Dec 2026 a breaker cut at 20:26 led
  Steam, when it started again at 20:35, to delete all of RimWorld's Workshop mods and its record of them, and Home's look said
  nothing, as it only opened files that were there. The look (the tool kit's, 1.268.0) now counts each listed game's Workshop mods,
  and Home shows **RimWorld's Workshop mods are gone** (with the game's name) for a game whose folder or Steam's record went, or whose folder holds at most
  half of what Steam's record or your safe copies list. It says how they come back: Steam downloads them again (start the game from
  Steam and wait for Downloads), or your safe copies hold them, with the command that copies them into a new folder. It only reads.
  **A button that restores them straight into the Workshop folder waits for your answer**: the Decisions page asks it
  (`workshop-restore-writer`), and the note's **Decide on a restore button** opens it. Checked with the kit's look on this PC over
  the four games it has rows for (RimWorld, Project Zomboid, Kenshi, Ostranauts): only RimWorld is installed there, and its
  Workshop is whole again, so nothing showed; the tests stand in a game whose folder went.

### Changed

- **Tool kit 1.268.0, from 1.262.0.** Besides the look above, it brings safe copies of other authors' mods (each game's Workshop
  folder and own mods folder, 1.267.0), a player guide shown in the game (1.265.0), a save check that reads a game component's
  saved list (1.264.0), and the shared rule that every session hears of your open screen notes as it starts (1.263.0).

## [0.189.0] - 2026-12-15

**Every page's panels share one frame, and Settings is tidier** (your screen note of 15 Dec 2026 on Settings: "I feel that this
page can be made tidier and possibly other pages in a similar vain", and your four cards that day).

### Changed

- **Every panel on every page has the same frame**, drawn once in the program's shared styles (`app.css`'s `.panel`) and by a
  small shared `Panel` component for new panels. Before, each panel drew its own: some were boxes and some bare words, their
  headings came in two sizes and their padding in four. Since 0.183.0 eight bare ones also wore a page-coloured bar with no box
  under it, the lines floating over Language and Your code editor in your pictures. 73 files moved onto it, about 500 lines fewer.
  A part inside a panel, such as How much colour, is one shared `.panel-part`; a panel's words stop at 80 characters, so a wide
  window never makes a line too long to follow. A new check in the gate refuses a panel that draws its own frame again.
- **The theme cards are smaller, show each name once, and have one main button.** **Use this** stays on the card, and **Make your
  own from this**, **Save a copy…** and, for a theme of yours, **Remove** fold under **More**. About five cards fit a row in a wide
  window, and no button breaks onto two lines. The preview inside each card no longer wears the page-coloured bar meant for panels.
  "Bush night is in use now" and the like now show under the cards rather than at the foot of the panel.
- **Your code editor moved from Look and keys to Setup**, where the Companion's other programs are found: Settings already had nine
  tabs, the most a page may have, and you chose Setup over a tenth. An older link to it still lands there. Only the editors on
  this computer are buttons; the rest are named under one folded line, **Not on this computer (6)** on your PC. The add-ons list
  does the same, and its button sits beside each editor's words rather than across the window. One **Look again**, at the panel's
  foot, looks for the editors and their add-ons both, where there were two.

## [0.188.0] - 2026-12-15

### Added

- **A Workshop tile whose every try you turned down can be asked for again, from the Pictures tab.** You turned down 8 of night
  31's tiles on the Picks page on 15 Dec 2026, and for Ships on a chart you wrote "this can be done better with the use of
  actual, charting tools in the mix". Before, the tab still showed such a tile as having tries to pick, with no way to send it
  again. Now it says **Every try turned down: ask again**, shows your words, and gives the tile a box for new words. **Send the
  tiles to the night queue** then asks for it on the next night. The words whose tries you turned down are refused, so a send
  always asks for something new. The host still sends only the tiles the kit's reading allows.

### Changed

- **Tool kit 1.262.0, from 1.261.0.** Its `workshop-cards gaps` reads your "none of these" as a fifth state, declined, and
  `request` asks for a declined tile again; when several nights name one tile, the latest is read.

## [0.187.0] - 2026-12-15

**A long page's picture comes in readable parts, and agent sessions are told of your screen notes** (the two faults with Something's
off you chose to fix, 15 Dec 2026: "Sessions don't see notes" and "Long pictures unreadable").

### Fixed

- **A long page's picture is saved in parts, top to bottom, each sharp enough to read**, by Save a picture, Something's off and
  Tell the Companion's makers. Before, a page past 16,384 pixels was shrunk whole to fit one picture: your note of the Mods page
  was 2,741 by 16,123 pixels, unreadable once anything fitted it to a window. The page is drawn once and cut into even parts about
  as tall as it is wide; a short page is one picture, as before. Parts are named "part 1 of 3" and on in your Pictures folder, and
  `picture.png`, `picture-2.png` and on in a screen note. A picture in parts is saved but not copied, since the clipboard holds
  one picture; the dialogs show the first part and say how many there are, and a report's issue asks for every part to be dragged
  in.

### Changed

- **Tool kit 1.261.0, from 1.260.1.** Its `screen-notes brief` tells an agent session at its start which open notes concern its
  repository's game, as a start-up hook (the Guide's Something's off page now says so), and its notes read a picture's parts in
  order.

## [0.186.0] - 2026-12-15

**A reworded changelog no longer fills the Mods page with entries taken away and given** (your screen note of 15 Dec 2026, "Meep
o..o;;", and your word: "I just want the page to look 'normal' again").

### Changed

- **A mod whose changelog was only reworded says "Only its changelog's words differ: no entry is new or gone"**, in quiet colours,
  in place of red marks such as "Each has entries the other lacks". After its changelogs were reworded for players, Factory
  Additions 0.20.0 read as taking away 14 entries and giving 5 when installed over itself. Now the rewordings and any **lines
  trimmed** from older versions are each folded away under their own heading, and nothing shows as gained or lost. With **Show
  quietly** chosen under When only a mod's docs differ, such a mod no longer asks to be installed. Checked with the kit's `installs
  status` on both repositories that keep installs, phobos-rimworld (seven mods only reworded, none losing an entry) and
  phobos-rimworld-private (all up to date); no other game's repository keeps installs yet, and the kit's own tests name no game.
- **Tool kit 1.260.1, from 1.256.2.** It brings the pairing behind the change above (1.259.0 and 1.260.1), news pages written for
  players (1.256.3 to 1.258.1), uploads that commit their own records where a repository's catalogue asks (1.257.0), and the code
  viewer finding the commit that wrote a change even after its entry was reworded (1.260.0).

## [0.185.0] - 2026-12-15

**A new theme, Bush night** (your idea of 15 Dec 2026: "Moonlight grey-blue ... with overtones of Green here and there along with
some whites").

### Added

- **Bush night**, a Gippsland bush by moonlight: grey-blue backgrounds, gum-leaf green for focus, moss and lichen greens, moon-white
  words, and ghost-gum silver as a page group's colour, with moss into eucalyptus into moonlight as the band. It passes every
  contrast check.

### Changed

- **Tool kit 1.256.2, from 1.256.0.** Only the shared rules changed: a repository gets the decisions brief start-up hook in the
  commit that gives it its first decisions file. Nothing in the program changes.

## [0.184.0] - 2026-12-15

**Four new themes: Dragonself, Radio shack, Open sea and Black lacquer** (your choice of 15 Dec 2026, all four).

### Added

- **Four new dark themes**, each passing the same contrast checks as the others:
  - **Dragonself**: your Dragonself's colours, with ember-red backgrounds, crest purple, amber eyes and golden wings, and the
    tail's green into teal into blue as the band.
  - **Radio shack**: a radio desk at night, with warm black, valve amber and phosphor green, and an SDR waterfall's blue into
    yellow as the band.
  - **Open sea**: night on the water, with deep navy, sea-foam, a lighthouse's amber for focus, and port red and starboard green
    for what went wrong and what worked.
  - **Black lacquer**: black lacquer, crimson and gold, with steel-blue lines, after House Kurita's colours (BattleTech's
    faction name stays out of the theme's own).

## [0.183.0] - 2026-12-15

**More colour in the themes and the window** (your answers of 15 Dec 2026: the themes felt "too monochrome"; "Both", and High
contrast "keep it stark").

### Changed

- **House D'thorga and Phobos D'thorga wear their colours on every surface.** House D'thorga's near-greys are now deep aubergine
  (the background `#150A1F`, from `#0E0B10`), and Phobos D'thorga's a deeper crimson, with their dividers and quieter words taking
  the same hue. Every colour still passes the contrast checks. High contrast is unchanged.
- **Panels take their page's colour.** From Medium, each panel has a bar of its page's colour along its top; at Bold, the panel is
  washed with that colour too, and its table heads sit on a shade of it. A theme whose backgrounds are all greys, as High contrast's
  are, keeps none of it ([the guide](guide/task-change-theme.md)).

## [0.182.0] - 2026-12-15

**Search finds the methods in your performance recordings, and the Pictures tab shows each tile's tries** (your answers on the
Decisions page, 15 Dec 2026; tool kit 1.256.0, from 1.253.0).

### Added

- **Search looks through your performance recordings.** A new source, **Methods in your performance recordings**, holds every
  method each kept recording saw while it ran, counted by mod, in Play and Everywhere, so "which recording had RadioTick in it?" is
  one search. Each match says how long the method was on the stack and when it was recorded, and opens Performance on that
  recording, at who called the method. Only a method's name is searched, never the recording's label, so a word in a label doesn't
  match every method in it. On your recordings that is 80,448 methods, indexed in about 10 seconds, built again only when you keep
  or remove a recording.
- **The Pictures tab shows each tile's tries** (your answer: "Show them on the tab too"). A tile with tries made shows them as
  thumbnails; open one to see it whole. **Pick on the Picks page** opens that tile's pick, once its tries are offered there; until
  then the tile says a session has yet to put them there. Night 31's 108 tries are not on the Picks page yet. A request still goes
  into the next free night, shared by every mod, as you chose.

## [0.181.0] - 2026-12-15

**The Decisions page groups each repository's questions by the record that asked them** (your go-ahead of 15 Dec 2026, after
answering cards with no idea which session they belonged to).

### Added

- **Each record's questions together, open and answered**, under "Asked in" and the record's path. Under the answered ones, a line
  says they belong to the record, not to one session: the next agent session in that repository is told of them as it starts (the
  tool kit's decisions brief, run by a start-up hook) and acts on them.

## [0.180.0] - 2026-12-15

**Workshop picture tiles with no picture go to the night queue** (your cards of 14 Dec 2026: "Send gaps to the night queue",
shipped textures first and only the rest to a night run; tool kit 1.253.0, from 1.252.0).

### Added

- **Tiles with no picture, on the Pictures tab.** Each grid tile with no picture is listed with where it stands: **Not asked
  for**, **Waiting for a night run**, **Tries to pick** (pick one on the Picks page) or **Picked: ready to go in**. For a tile not
  asked for, type what is seen in it, by its plain shapes, materials and colours rather than its name, and press **Send the tiles
  to the night queue** (Shift+Q). After a yes, the tools add them to the next night's request file. **Nothing is drawn then**: the
  night run waits for your go, with the game closed, as before. A tile already in a request is never asked for twice, and an entry
  already in a request file is never changed. **Put the picks in their tiles** names each picked, shipped picture as its tile's
  icon; draw the pictures again to see them on the page. The RimWorld repository says how its requests are made in its new
  `config/workshop-night.json`, taken from night 31's entries. All 27 of its tiles with no picture are in night 31, which has run,
  so today they all show **Tries to pick**. A next game needs that one file and a night runner of its own that reads the entries.

## [0.179.0] - 2026-12-14

**The text under each Workshop picture, written from its card** (your word of 14 Dec 2026, "the text under each picture"; tool kit
1.252.0, from 1.250.0).

### Added

- **The Pictures tab shows the text under each picture.** A grid's or figures card's words are on the Workshop page twice: drawn
  into the picture, and as text under it, which can be searched and translated. Each card now shows that text as its card makes it,
  and whether the page has it: **Matches its card**, **Differs from its card** (with **What the page says now**) or **Not on the page
  yet**. **Write this text**, or **Write the text under the pictures** (Shift+X), writes it on the page after a yes, keeping any
  caption you wrote under a picture. **Use the new pictures** now writes each picture's text with it, so the two change together. A
  bold opening longer than 48 characters is refused, since the mod's setup card would wrap it. Every one of the RimWorld pages'
  35 grid and figures cards already matches.

## [0.178.0] - 2026-12-14

**Edit a mod's Workshop picture cards in a form** (your word of 14 Dec 2026, "the tile editing form"; tool kit 1.250.0, from 1.249.0).

### Added

- **Edit the cards, on the Pictures tab.** Each card's headline and line, each tile's label, line and picture, and each typed
  figure, in fields; **Move up**, **Move down**, **Remove**, **Add a tile** and **Add a figure** by button. **Choose a picture**
  offers the mod's own files, filtered by any words of their path, each as a thumbnail you can open whole. Tiles painted from
  layers and figures counted from the repository are kept as they are. **Save the card list** writes it only when the tools find
  the whole list sound; the cards whose words changed then show as out of date, ready for **Draw new pictures**.

## [0.177.0] - 2026-12-14

**Redraw your Workshop page pictures on the Publish page** (your cards of 14 Dec 2026: "the full tab"; tool kit 1.249.0, from 1.247.2).

### Added

- **A Pictures tab on each mod's Publish card.** It lists every picture in the mod's Workshop description, drawn from the card
  list beside its page, each marked **Out of date** or **Matches its card**, with what moved since drawing (a picture it uses
  changed, its words changed, a figure moved) and, as hints, tiles without a picture and the versions since. **Draw new pictures**
  (Shift + D) draws them all into the tools' own folder, each beside the one you have now; **Use this one** or **Use the new
  pictures** (Shift + N) puts them in the repository on your yes, only while each still matches its card. Commit them before
  you prepare an upload. The Guide's new task, "Redraw a mod's Workshop page pictures", walks through it. Editing a card's tiles,
  the text under each picture and sending gaps to the night queue come next.
- **The installer carries the image library Pillow** (12.3.0, MIT-CMU) in its own Python, so the tab draws on a PC with no Python
  of its own.

## [0.176.3] - 2026-12-14

**Uploads carry setup cards made the right way** (tool kit 1.247.2, from 1.246.1).

### Fixed

- **A Workshop page's bullet with no bold lead no longer becomes a setup card feature** in what an upload sends (Water Tap's page
  had whole sentences as labels). The `show` report's "Welcome kit" section also ends with a first-steps line now: when the mod's
  first steps last changed, and how many Added entries came since.

## [0.176.2] - 2026-12-14

**Every tool runs again in the installed Companion** (tool kit 1.246.1, from 1.245.0).

### Fixed

- **The tools no longer need Pillow to load.** Since kit 1.241.0 the Workshop picture drawer imported Pillow as the kit loaded,
  and Companion's own Python has none, so with 0.176.1's kit every tool would have failed; its checks on GitHub caught it, and it was
  never released. Only drawing Workshop pictures needs Pillow now, and it says so in words when it is missing.

## [0.176.1] - 2026-12-14

**Uploads run the tool kit's newest publishing code** (tool kit 1.245.0, from 1.240.0).

### Fixed

- **An upload from the Publish page freezes its page's pictures at a tag of the version sent, and carries the welcome kit.**
  Companion's pinned kit was older than both, so your uploads of 14 Dec 2026 (Framework 0.681.1, Signals and Society 0.469.1) went
  without the tag `<Mod>-v<version>` (kit 1.243) and without the in-game news and setup cards (kit 1.244.0), and their upload
  history was filled in afterwards. Preparing now also refuses a page picture not committed as it is on disk, and measures the page
  budget on the page as Steam gets it.

## [0.176.0] - 2026-12-14

**A renamed mod keeps one history** (your answer of 14 Dec 2026: join a renamed mod's history "by product ID").

### Changed

- **The Timeline keeps a renamed mod in one lane, under its newest name.** Its lanes were made by name, so D'thorga Radio
  Framework's past and D'thorga Signals and Society's present showed as two mods. Lanes now join by the product's fixed ID, and
  older lines written before IDs were kept join by the name the newer lines used for that ID. Picking the lane shows both.

## [0.175.0] - 2026-12-14

**The Picks page shows the try you chose** (your screen note of 14 Dec 2026: "the wrong picture shows").

### Added

- **Two pictures of different sizes say so** wherever pictures are compared: the Picks page, the code viewer, the Mods page. A note
  above them names each one's size, since one is then drawn larger or smaller than it really is. Tries exported at an item's size
  beside a full-size picture now show at once that they need exporting again.

### Fixed

- **A try exported again shows its new picture.** Art tools write a new export under the same name, and the small pictures of the
  tries were kept by name for as long as the program was open, so they showed the old picture beside the new one. They are now read
  afresh whenever the page reads its list again: on opening it, after a pick, and on Look again.

## [0.174.1] - 2026-12-14

**Test rows carry their versions again**: the tool kit is phobos-modkit 1.240.0 (from 1.233.0).

### Fixed

- **A repository's products file is read again.** The kit pinned here could not read a products file that lists each product's
  source paths (phobos-modkit 1.236.0), and treated it as missing. So test rows showed no versions, verdicts were kept without
  them, the claims board could not match a product's other names, and the batch upload's verdict check found no rows to hold back.
  All of these work again. Checked with phobos-rimworld, whose products file has the paths, and phobos-modkit itself.

## [0.174.0] - 2026-12-14

**What the tools said is laid out for reading** (your screen note of 14 Dec 2026, "can be improved visually and this is across
the Companion app too").

### Changed

- **A tool's printed lines come in parts**, one for each mod or piece of work it names, each with its name as a heading, on
  the Publish page (a single upload and Send several at once) and under What the install printed on the Mods page. Labels such
  as Item, Receipt and Next stand in a column of their own, short steps of work such as Uploading the files run together on one
  quiet line, and web addresses and paths show as code.
- **Warnings and failures are counted and marked**: the fold says how many before you open it, each part says how many it holds,
  and the line itself is edged and tinted, its own words saying what it is.
- **Plain text shows every line exactly as printed**, and **Copy all** copies them. Nothing is left out or reworded either way.
  One component draws them all (`src/lib/shell/ToolLines.svelte`), so any page showing a tool's lines later gets the same layout.
  It reads only the shape of a line, so it serves any game's tools; warnings are found by the tool kit's English words.

## [0.173.0] - 2026-12-13

**The Publish page is easier to take in** (your screen note of 7 Dec 2026, "we could improve this page and its layout,
visually, by quite a fair margin", and your go-ahead of 13 Dec 2026).

### Changed

- **Send several at once takes the place of the mod list and the mod in view** while it is on, instead of sitting above them
  ([design record](docs/publishing.md#the-pages-layout-01730)).
- **How uploads reach Steam is one band in two groups**: Sending through, and Is it still on Steam?. Its two long explanations
  fold into How these work.
- **Each mod's card is three lines**: its name and next step, the versions, and its item and visibility.

## [0.172.0] - 2026-12-13

**The Chat page reads like a conversation** (your screen notes of 9 Dec 2026, "needs to be improved, visually, by a great deal"
and "DEFINITELY needs a visual upgrade", and your go-ahead of 13 Dec 2026).

### Changed

- **The agent's answer is drawn, not printed**: its headings, bold, code, lists and tables show as they should, where the raw
  marks showed before; its words are still only ever read as text, so nothing in them can run. Your messages sit on the right.
- **Its steps fold into one line**, such as 3 steps, one still going, which you open to see each command, shown without the
  repository's cd "…" && and a trailing 2>&1 | head -40, and each file it read through the Companion. A speaker is named only when
  the conversation turns to them, and the message box stays at the foot of the window.
- **Claude is listed as Claude**, not "Claude (Claude Agent)", like the other agents' plain names.

### Fixed

- **Every text box takes your theme**: the Chat page's message box showed the system's own light grey.

## [0.171.0] - 2026-12-13

**The Publish preview shows your page's pictures** (your screen note of 7 Dec 2026, and your choice of 13 Dec 2026 to fix this
first). Tool kit 1.233.0 (from 1.231.2).

### Fixed

- **As Steam will show it printed every picture as its bare [img] address.** A picture kept in the repository now shows there,
  from the repository's own copy, even before it is pushed; a picture from anywhere else is named in a dashed frame, since the
  Companion fetches nothing from the internet. The host hands over only a file the page's last reading named, inside the
  repository ([design record](docs/publishing.md#the-previews-pictures-01710-kit-12330)). Read on phobos-rimworld (all 31 pictures
  on its ten pages) and phobos-ostranauts (no imageBase, and its Framework page has no pictures).
- **Mods → Textures no longer asks again and again to encode a picture that can never be encoded** (your screen note of 11 Dec
  2026), from the tool kit's 1.232.1: a damaged picture, such as RimSimManagementFramework's CustomSignBase.png, is listed as
  broken, for its author to fix.

## [0.170.0] - 2026-12-10

**D'thorga What If, a plugin: change a rule's figures over your save's whole past and keep the ones you like** (your answer of 10 Dec
2026 on the living economy: "Yes, sliders over my save, but all of this will be a plugin so that those without this mod don't get
confused"). Tool kit 1.231.2.

### Added

- **D'thorga What If 1.0.0**, an own plugin (`own-plugins/what-if`): for any repository that offers a replay, its rule's figures as
  sliders that stop at round values, the newest save's whole past read once, and two runs side by side, at the figures in use and with
  yours changed: the share of each state, charts, and each period's places with those that turned. **Keep these figures as mine**
  writes them into the file the repository names for your figures, as a plan you approve; for phobos-rimworld they reach the game at
  your next install. A repository without a replay never shows it.

### Fixed

- **A plugin allowed to run programs could not run .NET's build**: it stopped at once with "Value cannot be null", as Windows' own
  program folders (ProgramFiles and the rest) were not handed to it. They are now, with the other places a program needs.

## [0.169.2] - 2026-12-10

**Clean up says what it really cleared, and repeating looks no longer pile up as jobs** (your screen notes of 9 Dec 2026, "it
says I cleared 0 bytes" and "Why is it queuing so many jobs").

### Fixed

- **Clean up said "Cleared 0 B"** after clearing gigabytes (Settings → Backups and space): the tool kit answers a clean-up with
  the things it deleted, and the window read that as what was left. Clean up now reads the folders again afterwards, so it says
  how much went and shows what is left; anything that could not go is still named, once, first.
- **Repeating looks piled up as dozens of jobs** on the activity strip (85 and more on the Mods page). The window asks some
  things every second or few (the activity meters, whether a program is running, memory, the records timer); when an answer was
  slow, the next ask started anyway, and the asks queued behind each other. Each now waits for its last answer before asking
  again, and the activity meters' ask no longer waits on the window's own work. This is the likely cause, not a proven one.
- **The activity strip lists what its jobs are**: with more than one job running, **What they are** opens a list of each kind
  of work and how many, commonest first, so a pile of jobs shows which work it is.

## [0.169.1] - 2026-12-10

**The Changes page shows the newest versions' entries again** (your screen note of 10 Dec 2026, "Where are all the CHANGELOGs?").

### Fixed

- **Versions 0.166.0 to 0.169.0 said "No entries"** on the Changes page, with only a cut-off first line: they were written as
  paragraphs, and the tool kit read only bullets. It now reads each paragraph as an entry, and Show the code finds its commit.
  Includes phobos-modkit 1.225.1.

## [0.169.0] - 2026-12-10

**What was left, how long ago, and by whom, on Home → Recent work** (your "Absolutely!" of 9 Dec 2026, after a ChatGPT session's
work was found half-done). **Left unfinished** now says when each repository's uncommitted work was last changed, and, where you
work with agent sessions, which session claims it on the board, or that none does (a ChatGPT session, or one that ended, takes no
claim). The new **Handoffs waiting** lists every handoff still in a repository's `docs/` (not yet moved to `docs/history/`), with
when it was written and its own "Where it stands" line, quoted, so a handoff whose work is done, or one forgotten, is seen.
Whether its work is built is the handoff's own word; the Companion does not guess it. See [the Home guide](guide/page-home.md).

## [0.168.0] - 2026-12-10

**Text size, 100 to 200%** (later.md's T8; your "Agreed" of 9 Dec 2026). **Settings → Look and keys → Appearance → Text size**:
100%, 125%, 150%, 175% or 200%, for every theme, at once, and kept for the next start; 100% is the default and looks as before.
The room around words grows with them, and the window rearranges as they grow: the list of pages and the details beside the page
widen, and on a narrower window, or with bigger words, the details move under the page, then everything goes to one column. Every
page's own narrow layout now follows the words the same way. Charts and diagrams draw their words at the size too, the next time
they are drawn; the connection maps and a flame graph's boxes keep theirs, as their pictures are laid out around them. See
[the theme guide](guide/task-change-theme.md#text-size).

## [0.167.0] - 2026-12-10

**How much room each mod takes in a save, and what fills it** (your ask of 6 Dec 2026, "more fine-grained"; built into the Save
explorer, all four parts in one release, as you chose). **Each mod in this save** now has **Size**, **Share of the save** and
**Of it, storage filters**, biggest first and sortable by any column; a mod opens to its kinds by size, with the size of one and
its kept state. The new **What fills this save** lists the save's biggest parts, whose each is and what it holds, then opens it a
level at a time. Sizes count each byte once: a person's gear counts in the person. **On your PG19 (367 MB): VFE Factory takes
45.9%, 154.5 MB of it its 767 conveyors' storage filters, each saving its full list of allowed items; the game 26.6%; all nine
D'thorga mods together 2.9 MB.** Hospitality's guest beds no longer show as left behind. Every save is read again once, as the
tools now measure it. Only RimWorld's tools read saves; another game's page says so, as before. Includes phobos-modkit 1.225.0.
See [the Save explorer guide](guide/page-saves.md).

## [0.166.1] - 2026-12-09

**A stale gallery plan can be discarded even when its first reading fails.** If a Workshop item number changes while a plan
is waiting, the recovery button now stays available beside the refusal, so the Gallery tab can read the new item afterwards.

## [0.166.0] - 2026-12-09

**Workshop gallery pictures on Publish.** The Gallery tab adds from Steam screenshots, game screenshots, accepted screen
pictures or a chosen file, with keyboard and drag reorder controls. Prepare and inspect copies and their byte counts, then send
pictures alone or with a version through the Steam client; originals are preserved and changed Steam galleries are refused.
The local gallery command was checked against RimWorld and Ostranauts; browser and host checks use stand-ins, with no Steam upload.
See [the gallery guide](guide/task-publish-gallery.md). Includes phobos-modkit 1.222.0 and its optional FFmpeg path setting.

**Explorer fixture scenarios take turns around their shared fake snapshot.** Two parallel checks could otherwise clear each
other's fixture and fail the gate; no running-game behaviour changed.

## [0.165.2] - 2026-12-08

**Settings → Setup reads its programs again, the Publish cards stop crying wolf over release notes, and the batch logs are a
press away.**

### Fixed

- **Settings → Setup, "What the pages need", said "The tool kit started but stopped with an error"** (your screen note of 7 Dec
  2026, "An error that needs to be looked at?"). The page asked the tool kit for `status` without the tool's own name, `programs`,
  so the kit didn't know the command, printed its list of commands and stopped. It now asks for `programs status`. This was also
  the unknown cause noted under 0.137.1.
- **A mod card no longer says "Not ready to send" when its only problem is release notes to write again** (your screen note of 8
  Dec 2026). Prepare writes them, and so does Send several at once, so the card now says that calmly instead.

### Added

- **Open run logs** (Publish, Send several at once): opens the folder where each batch run writes its log as it goes. It works
  while a batch is running too, so a run that seems stuck can be read.

## [0.165.1] - 2026-12-08

**Send several at once no longer stalls in silence** (your screen note of 8 Dec 2026, "It keeps stalling here").

### Fixed

- **Send several at once** (Publish): before its first upload, the batch rebuilt every project in the repository, showed
  nothing while it did, and had no time limit, so a build waiting on another build looked like a frozen bar. Now:
  - It builds **only the batch's own mods**, once.
  - The bar says **each step**: building, writing release notes, preparing, and waiting for Steam.
  - A build that takes **over 10 minutes is stopped**, and its mods fail with the reason; the rest of the batch carries on.
  - Every run is **written to a log as it goes**, so a stopped or closed run can still be read:
    `%LOCALAPPDATA%\phobos-modkit\batch-runs` (the newest 30 are kept). The run's first line names its file.

### Changed

- The tool kit is phobos-modkit 1.221.0 (from 1.220.0): the batch changes above.

## [0.165.0] - 2026-12-08

**Mark as read on the Patch watch page**, and the GitHub release that also carries 0.163.0 to 0.164.0.

### Added

- **Mark as read** (D'thorga Patch Watch 1.1.0): a watch showing **A sign appeared** or **Updated since last checked** has a button.
  It is a job you approve: in that repository's `config/patch-watch.json`, the watch's checked date moves to today, and the matches
  it saw are set aside, so it reads **Waiting** again until the mod changes. Before, you edited the file by hand.

### Changed

- The tool kit is phobos-modkit 1.220.0 (from 1.219.0): `patch_watch.mark`, and the shared rule that agents publish GitHub releases
  themselves.

## [0.164.0] - 2026-12-08

**Patch watch, an own plugin** (your answer on the Decisions page, 8 Dec 2026, to `patch-retirement-watch`: "Build the page").

### Added

- **D'thorga Patch Watch** (`own-plugins/patch-watch`, 1.0.0): the page **Patch watch**, under Plugins, lists each patch of yours that
  exists only because another mod can't yet say something in data, from each allowed repository's `config/patch-watch.json`: the mod,
  the feature it waits for, and whether a sign of that feature appeared in the mod's own files, or the mod changed since you last
  checked. **Home says when one wants reading**, once you let the plugin run by itself (off at first). It only reads, and a sign is a
  lead, never a verdict. phobos-rimworld watches its two VehicleRaid Framework patches.

### Changed

- The tool kit is phobos-modkit 1.219.0 (from 1.218.0): `patch-watch`.

## [0.163.1] - 2026-12-08

### Fixed

- **VehicleRaid lists take upgrade node keys with spaces** (D'thorga VehicleRaid Lists 1.0.1), such as GTek's MaxxPro's "CROWS M2HB".
  Before, checking or exporting a list with one stopped, saying it was not a Def name. Found while making D'thorga Vehicles' second
  list.

## [0.163.0] - 2026-12-08

**VehicleRaid lists, an own plugin** (your cards of 8 Dec 2026 in phobos-rimworld, VR7: "Also a Companion page", then "The Companion
page should be a plugin").

### Added

- **D'thorga VehicleRaid Lists** (`own-plugins/vehicleraid-lists`, 1.0.0): the page **VehicleRaid lists**, under Plugins, builds
  VehicleRaid Framework's `NaturalRaidPresets` file for RimWorld from picks: factions, the four lists (Raids, Settlements, Outposts,
  Ambush) with their budgets, and each vehicle's points, raid sizes, fuel, flight and upgrade loadouts, ticked from the vehicle's own
  upgrade tree. **Prerequisites are added by themselves**, first, and nodes that switch each other off are named. It opens a preset
  file from your repositories to edit it, and **Export** is a job, shown whole before your yes, writing that one file. What it offers
  comes from the tool kit's Defs index of your active list, as the mods wrote them: an upgrade another mod adds by an XML patch is not
  listed.

## [0.162.0] - 2026-12-08

**Mod review reads each mod's Defs and gives tie-in hints** (your "you are welcome to complete the three, remaining, things", 8 Dec
2026: the review design's steps 3 to 7, in phobos-modkit 1.217.0 and 1.218.0).

### Added

- **Mod review shows each mod's Defs** (D'thorga Mod Review 1.1.0), switched-off mods too, read from a copy of your list in the tool
  kit's cache, never your game's own: the Defs yours define too and which loads, the XML patches between it and yours, and how many
  of its Defs the game last wrote. **Tie-in hints** come from the repository whose `config/mod-review.json` names topic tags: the topics
  a mod touches, **Already tied** when your code reads its types by name (VehicleRaid Framework, tied only in C#, now says so), and its
  **namesakes**, its own copy of a type your code reads from another mod. A hint is a lead to read, never a verdict. The first look
  reads every mod's Defs, about a minute on a large list.

### Changed

- The tool kit is phobos-modkit 1.218.0 (from 1.216.0): the review's Defs, by-name readers and `mod-review record`.

## [0.161.0] - 2026-12-08

**Mod review: which mods are new, switched or updated since you last looked, and whether each is safe** (your request of 7 Dec 2026
for the review you ask for every few days to be one command, "possibly a Companion plugin", and your word of 8 Dec 2026: "tool by
the Companion session").

### Added

- **D'thorga Mod Review, an own plugin** (`own-plugins/mod-review`, 1.0.0): the page **Mod review**, under Plugins, shows each mod
  new, switched on or off, updated on Steam or gone since your last review, for every game you allow whose mods the tool kit reads
  (RimWorld and Project Zomboid). **Each mod is judged as if it were switched on**, and only the problems it would add are shown: its
  needs, load order, clashes and the known problems the feeds name. **On RimWorld it reads each mod's Harmony patches too**,
  switched-off mods included, and names every method it patches that one of yours patches, a patch that may skip the original
  marked (the first look needs the .NET SDK). **Ask Steam** asks the Workshop whether each still exists and when
  it was updated. **Accept the review** is a job, shown whole before your yes, and changes only the tool kit's record of your last
  review. **Home says how many mods wait**, once you let the plugin run by itself (off at first). Your own mods are listed apart, by
  the prefixes in a repository's `config/mod-review.json`. It only reads your game: it never changes your mod list or subscribes.
- The Guide: **Review the mods you added or switched since you last looked**.

### Changed

- **Tool kit moved to 1.216.0**, which adds `mod-review` (1.215.0, and its Harmony reading in 1.216.0) and reads a bool prefix
  applied by hand with `harmony.Patch` as able to skip the original ([LTS]Furnishing's freezer prefix, which the first review missed).

## [0.160.0] - 2026-12-07

**Search, overview first** (your request of 21 Nov 2026 for "some sort of global, search functionality", your cards of the same
day, and your go-ahead of 6 Dec 2026). Type a word once and see where it lives across everything the Companion reads, counted by
source and by mod before any single match.

### Added

- **The Search page** (**Shift + S**): counts first, by source and then by mod or repository, a quarter of a
  second after the last key; a mod opens its matches, a match opens on its own page (a Def on Reports' Look up as patched, a
  person or thing in the Save explorer, a fault on Logs, a setting in your editor at its line, a kind in the Explorer). Sources on
  RimWorld: the Defs as patched, the save (the newest, or one chosen), the log, our mods' settings, the snapshot the Explorer holds
  (only while it holds one: Search never takes one), and everything Go to anything finds. **Whole words** or **Any letters**
  (**L**), contexts **This page**, **Play**, **Code**, **Help** and **Everywhere** (starting where you came from; **Widen to
  everywhere**, **E**, says how many more lie outside), filters `mod:`, `kind:`, `in:`, `id:` and `def:`, and **Every match in one
  list** (**A**). The words found are marked in place. A source a game lacks says so in words: on Farming Simulator 25, its data
  files and saves cannot be read yet, and no log or settings table was found. The indexes are built ahead by the tool kit in its own
  cache, and say how old they are; **Build again** (**R**). Measured on your RimWorld: the first build took about 2 minutes, then an
  overview answers in about half a second from the last key ([search](docs/search.md)).
- **Go to anything's top row, Everything about "…"**, opens Search with the same words; **Enter** still opens the best thing found.
- **The Explorer's Find a kind by name**, on its overview: every kind in the snapshot whose name holds some letters, not only the
  largest.
- The Guide: **Search**, **Find everything about a word**, and the words **Context (Search)** and **Whole words and Any letters**.

**Credit:** filtering with `mod:`, `id:` and `def:`, and building the index once ahead, are ideas from ZIPender's Needle; none of
its code is used or read.

### Changed

- **Start the game is now Shift + G** (was Shift + S), wherever its button shows, as Search took Shift + S (your card of 7 Dec
  2026, "Search takes Shift+S"). The Guide's **Home** and **Mod list** say so. A key you set yourself stays as you set it.
- **Publish's Check Steam as you is now Shift + K** (was Shift + G in 0.159.0), so it never shares a key with Start the game
  (agent's choice: K for check). The Guide's **Publish** says so.
- **Tool kit moved to 1.214.0**, which adds `search` and the heap reader's search of kind names.

## [0.159.0] - 2026-12-07

**The Publish page knows when an item is gone from Steam, and starts it over** (you, 7 Dec 2026: "I deleted all of my mods from
Steam for Rimworld so I could start over with the CHANGELOGs ... But Companion seems to have no ability to detect when things are no
longer there on Steam! Please rectify this"). Tool kit moved to 1.213.0.

### Added

- **Check Steam as you** (**Shift + G**) asks your own Steam client, signed in on this PC, whether each item is still there. It
  sees your private items too, so it can say **Gone from Steam**. It asks first, because Steam shows you playing the game for those
  few seconds; it only reads. If Steam is not running it says so and reads the public pages instead.
- **Check public pages** reads Steam's public pages (while **Workshop pages** is on under Going online). They show no private item,
  so a card says **Not visible publicly: deleted, or private** rather than guessing.
- **Start over** (**Shift + O**, or **Start over every gone mod**): for a mod your Steam client named gone, on your yes, the
  repository forgets the old item number (the catalogue and the game's item-number file) and its uploaded version, keeping a copy
  in `.local/workshop-start-over`, so the next upload, alone or with **Send several at once**, makes a new private item. Changelogs
  keep their Released marks. The Guide's **Publish** entry and a new **Start a mod over after deleting its item from Steam** say how.

### Changed

- **Each card says what Steam last said of its item**, and who said it; a gone mod's next step is **Gone from Steam: start it
  over**. **Home's "versions waiting" no longer counts an item your Steam client named gone**, and a batch leaves it out until it
  starts over ([design record](docs/publishing.md#gone-from-steam-and-starting-over-0159-kit-12130)).

## [0.158.0] - 2026-12-07

**Choose how many slow readings run ahead at once** (your card of 7 Dec 2026, "As a setting"). Two now run together by default,
which finished the four start-up readings in about half the time of one at a time.

### Added

- **Settings → Games → Slow readings ahead at once**: **1**, **2** or **3**, **2** by default, shown while **Read the slow pages
  ahead** is on. Anything you press, and the page you open, still never wait behind them. Measured on phobos-rimworld and its
  private repository: all four done in 15.8 s at two, against 28.0 s at one and 13.2 s at three
  ([design record](docs/design-record.md#start-up-fewer-slow-readings-at-once-built-7-dec-2026-01570)). The Guide's **Settings**
  and **The last reading, and reading ahead** say so.

### Changed

- **The Mods page and the look after a power cut are much faster** (phobos-modkit 1.211.0 and 1.212.0; tool kit moved to
  1.212.0). The kit remembers each repository's install status by commit, so the Mods page reads in about 3 to 4 s rather than
  14 s when nothing changed, with the same answer; the look after a power cut checks only files near each cut (778 s to 18 s).

## [0.157.0] - 2026-12-07

**Start-up: fewer slow readings at once** (your card of 7 Dec 2026). The readings the Companion makes by itself now run one whole
reading at a time, in the order asked; anything you press, and the page you open, still go first.

### Changed

- **A reading ahead holds its turn until it is done.** Before, the four start-up readings (Mods, Tests, the mod list check and
  your mods' settings) took turns kit run by kit run, so all of them finished near the end. Measured on phobos-rimworld and its
  private repository: they now land at about 14, 21, 24 and 33 s, against 21, 25, 34 and 34 s before (all four still take about
  33 s). ([design record](docs/design-record.md#start-up-fewer-slow-readings-at-once-built-7-dec-2026-01570))
- **The page list's sort and its watched reports wait with the other readings ahead**, rather than running beside them.
- **A scan never starts twice for the same game at once**: showing the game again, Look again or switching agent features on while
  it still reads lets it finish, and its numbers still land.
- **A page never reads twice what is already being read ahead**: opening Mods, Tests or Mod list while the same reading runs ahead
  takes that answer; one still waiting its turn is read at once for the page and its answer used for both. The Guide's **The last
  reading, and reading ahead** says so.

### Also

- The owner's answer to the Decisions question batch-new-items-ticked, "Tick it" (already how it worked), is written into
  [docs/publishing.md](docs/publishing.md) and the question removed.

## [0.156.0] - 2026-12-07

**Send several mods to the Workshop at once** (your request of 7 Dec 2026, "publishing and updating ALL or MULTIPLE mods in one
go, with appropriate warnings and such", and your cards of the same day). Tool kit moved to 1.210.0, which plans and sends a batch.

### Added

- **Publish → Send several at once** (Shift + A) replaces **Update all waiting**. Every mod has a tick, those with a version waiting
  ticked first; the plan shows what goes up, libraries first, how (a new item, private; an update keeping its visibility; or made
  public with **Make them public too**), and every reason a mod is left out: work not committed or pushed, or a library Steam has
  older that isn't ticked. The yes lists every mod and names each hold; going public asks a second yes naming every item, its
  version and everyone. If one fails, only the mods that need it are skipped, and a table says what happened to each.
- **Settings → Publishing → Sending several at once**: **Leave out a mod whose installed copy differs from the repository** (on by
  default) and **Leave out a mod whose test rows for its version have no verdict** (off by default).
- The Guide's **Send several mods to the Steam Workshop at once** says how. Checked with plans and what-if runs (nothing sent) on
  two games' repositories, phobos-rimworld and phobos-ostranauts ([design record](docs/publishing.md#several-mods-at-once-01560-kit-12100)).

## [0.155.0] - 2026-12-06

**Flame graphs on the Performance page** (your card of 6 Dec 2026, "Both": a whole recording per thread, and Callers drawn as
one). **Not tested on screen.** Tool kit moved to 1.204.0, which makes them.

### Added

- **Look closer → Flame graph**: the main thread's time as stacked boxes, each a method as wide as the time in it and in everything
  it called, coloured by whose code it is (a mod's, the game's, the engine's). **Press a box to see who calls that method**; press a
  thread's name in the list under it to draw that thread instead. Boxes too narrow to tell apart are gathered into one fainter
  "*n* smaller" box.
- **Who calls a method draws its paths as a flame graph too**: every way the thread's time reaches the method, above its table.
- **Show the numbers** under a flame graph lists every box with its owner, time and share, each linked the same way as the picture,
  so the keyboard reaches every box.
- The Guide's new **Flame graph** entry says how to read one, with a diagram.

## [0.154.0] - 2026-12-06

**Diagrams, and Markdown files read as pages** (your cards of 6 Dec 2026: Mermaid diagrams in the Companion, "Code viewer + Guide").
**Not tested on screen.**

### Added

- **Read it as a page** in the code viewer, for a changed Markdown file (a README, a guide, a design record): the whole file as it
  stands after the change, with its headings, lists, tables, quotes and code, instead of its changed lines. **What changed** goes back;
  **Shift + R** switches between them.
- **Diagrams are drawn**: a block written for Mermaid (` ```mermaid `) shows as a picture in your theme's colours, both in a file read as
  a page and in the Guide, drawn again when you change the theme. **Show the source** shows the words it was drawn from, and a diagram
  that cannot be drawn shows them instead, with the reason. A diagram's own `accTitle` and `accDescr` lines are read out in place of
  the picture.
- The Guide's **See the code behind a changelog entry** says how, with a diagram of its own.

### Safety

- **A file is shown as words, never as part of the page**, and each diagram is a picture that cannot run anything or reach anything.
  Mermaid runs at its strictest. Its optional "elk" layout is left out, because the library behind it is copyleft: a diagram asking
  for it says so and shows its source.


**Make this a question** (your answer on the Decisions page, 6 Dec 2026: "The Companion keeps the question; a session writes it").
Needs tool kit 1.199.0. **Not tested on screen.**

### Added

- **Make this a question** on Code health, beside each rule's new copies and in an opened family of repeated code, where you work
  with agent sessions. A press keeps the finding as a question in the Companion's own folder (the kit's `decisions raise`), and the
  **Decisions page lists it at once**, marked as yours, with two choices: put it right, or leave it and say why. The next agent
  session in that repository writes it into the repository with the same id and acts on your answer. **Nothing in a repository
  changes on the press.**

## [0.152.0] - 2026-12-06

**Follow along on every page** (you, 6 Dec 2026: "We can also follow along on every page"). **Not tested on screen.**

### Changed

- **Follow along is at the top of the panel on the right, on every page**, not only the Code map: the file and line your editor is
  at, the method, class or Def that holds it, its connections, test rows and history, for whichever game the file belongs to.
  **Show it on the Code map** goes there from any page; **Pause** works as before.

## [0.151.0] - 2026-12-06

**The D'thorga add-on for your editor, ready to install with one press** (you, 6 Dec 2026: "Let's put pygls into the installer ... If
possible, we package it as a ready-to-go, installable thingy, maybe even as a plugin"). **Not tested on screen.**

### Added

- **Add-ons for your editors**, in Settings → Look and keys under Your code editor: each editor that takes the D'thorga add-on (VS Code,
  its Insiders build, VSCodium, Cursor, Visual Studio), whether it is here, which version it has, and **Install the add-on** (or
  Update, or Install again). Visual Studio opens its own installer, which you answer there.
- **The installer carries what the language server needs**: pygls and the four packages it uses, each checked by its checksum, and both
  add-ons. **The add-ons use the Companion's own Python** when your editor's Python has none with pygls, so nothing else needs installing.
- **Code editors, a plugin of its own** (Settings → Plugins): Open in your editor, Follow along and the add-ons, together. It starts on.

### Changed

- **The tool kit is 1.198.0** (from 1.197.0): it builds what the installer carries, and **Visual Studio's add-on has buttons for
  everything** (a D'thorga toolbar, the right-click menu, Extensions → D'thorga, and a D'thorga: Here window).
- **The Shift keys stay as they are with Easier keys**, as you answered on the Decisions page; the question is settled.

## [0.150.0] - 2026-12-06

**Game runs: what the game found, and a picture of each of your screens beside the one you accepted** (you, 6 Dec 2026: "The very
latest save should be good enough, and let's proceed with these slices"). It is a plugin of its own, **D'thorga Game Runs 1.0.0**, in
`own-plugins/game-runs`, which you add from a file. **Not tested on screen, and the screens run has not run yet.**

### Added

- **Each run the tools started the game for**, when it last ran, and each finding of yours with the mod it is put on.
- **Pictures of your screens beside the accepted ones**: those that changed come first, and one that changed while its code did not
  stands out. **Look** shows both and flicks between them; **Accept the chosen** and **Flag it** are shown whole before your yes.
- **Put accepted pictures in the docs** puts them in your repository, for you to commit; Put back undoes it.
- Home says when a run found something of yours, or a screen changed with no change to its code.

### Changed

- **The tool kit is 1.197.0** (from 1.193.0): it copies a save as the screens run's standard, compares screens, and **the Publish page
  now holds back a Workshop upload of a mod whose start-up check found a problem in that version** (1.194.0 onward).

## [0.149.0] - 2026-12-06

**Home's look after a power cut finds every kind of damage the tool kit knows** (you, 6 Dec 2026: "Yes, have Companion auto-run it
after a cut"). Home already looked by itself once after each unexpected shutdown, and did on 6 Dec, 40 minutes after the seventh cut;
it now runs the tool kit's power-cut look (phobos-modkit 1.193.0) instead of the narrower one. **Not tested on screen.**

### Changed

- **The look after an unexpected shutdown finds empty files and PNGs cut short too**, not only files wholly of zeros, and files with a
  stretch of zeros inside. It reads more places: each repository's worktrees and submodules, the games' own folders where the tool kit
  knows them (for RimWorld: installed mods, Workshop copies, saves and settings), the tool kit's cache, and agents' notes, besides the
  repositories, the build folder and the Companion's own records as before. It takes a few minutes, in the background, once per cut.
- **Each file found says what is wrong** ("all zero bytes", "empty (0 bytes)"), and **a file an agent session claimed on the claims
  board names that session**, which was writing it.
- **Put back writes back any damaged file git keeps a whole copy of**, not only wholly zero ones; still only after your yes.
- Checked on the repositories of every game on the games list (RimWorld, Ostranauts, Kenshi, Project Zomboid, Farming Simulator 25,
  Workers & Resources); only RimWorld's tool kit names its game folders yet, so the other games' installed mods and saves are not
  read until theirs do.

## [0.148.0] - 2026-12-06

**Easier keys: no F-keys, no Ctrl, and never two held keys** (you, 6 Dec 2026: a usual set and an easier one, switched in Settings; by card, "Alt + a
near letter"). The design is in `docs/design-record.md`, "Easier keys". **Not tested on screen.**

### Added

- **A new setting: Keys**, in Settings, Look and keys, beside Change keyboard shortcuts: **Usual keys** (the default) or **Easier keys**.
  The easier set gives every key that needs an F-key, Ctrl, two held keys or a far key with Alt a single press of Alt with a key near it
  on the left: **Alt + G** for the Guide (F1), **Alt + F** to filter (Ctrl + F), **Alt + S** and **Alt + Z** to save and undo on the Mod
  list, **Alt + C** to pick a try, **Alt + Q**, **W**, **E** and **R** for tabs six to nine, and from inside the game **Alt + B** to mark a
  memory watch and **Alt + X** to record. Every other key stays as it is, Shift + W and Shift + E included.
- **Your own key changes win over either set**, and stay when you switch; turning a key off still works in both.

### Changed

- **The page list, the ? list, the Guide and the filter boxes name the key in use**, so they follow the set you chose and your own changes.

## [0.147.0] - 2026-12-05

**The Companion and your code editor work together** (you, 5 Dec 2026, of VS Code and Visual Studio: "I really like how VS Code ... ties-in
its informational services with everything else", and by card, all four parts). The whole design is phobos-modkit's `docs/editors.md`.
**Not tested on screen, and no editor was opened by it on your computer.**

### Added

- **Open in your editor** (**Shift + E**) opens a file at its line in your own editor, wherever the Companion shows one: the code viewer, a
  name's declaration, the Code map, Code health, Texts, a test row's code, and a step of a fault's stack that is your own code. It opens
  only files inside your repositories, and never runs one.
- **A new setting: Your code editor**, in Settings, Look and keys: VS Code, its Insiders build, VSCodium, Cursor, Visual Studio, Rider,
  Zed, Sublime Text, Notepad++ or your system's own choice. Until you choose, the first one found is used, VS Code first. **Visual Studio
  opens the file at its top**: it can't be sent to a line from outside, so the button says which line.
- **Follow along**: with the D'thorga add-on in VS Code or Visual Studio, the Code map shows the place your editor is at, with what
  holds the line, its connections, the test rows that name it and its history. **Pause** keeps it still. From the editor, **Open in
  D'thorga Companion** brings the Companion to that place. **A new setting: Follow along**, in Settings, Look and keys, **On** by
  default; it only reads.

## [0.146.1] - 2026-12-05

**What a mod needs is listed on Steam from its first upload** (you, 5 Dec 2026, after your first nine uploads: "Are we able to create a fix for
the dependencies too?"). **Not tested on screen, and nothing was sent to Steam in making it.**

### Fixed

- **Upload no longer leaves a mod out of Required items because it had only just gone up itself.** If a mod was prepared before one it needs had
  its Steam number, the upload now asks you to **Prepare** again.
- **Your own mods a mod needs are read from the mod's own file** as well as the Workshop catalogue, so one can't be forgotten. RimWorld's are read
  today; another game's file needs one line.
- **Update all waiting writes each mod's release notes itself.** It stopped at the first mod with a new version unless you had pressed Prepare
  on it.
- **If Steam turns a Required item down, Publish says which**, and how to add it by hand.

### Changed

- **Update all waiting builds once**, where one build makes every mod, so it is several minutes shorter for RimWorld.

## [0.146.0] - 2026-12-05

**A page that checks what your players read** (you, 5 Dec 2026: "translatable strings are verified for their accuracy, notability, etc.",
and by card: "A page in Companion"). `docs/texts.md` has the whole design. **Not tested on screen.**

### Added

- **Texts** (**Shift + T**), under Code: every text your mods show, the ones most likely to be wrong first. Each stands beside the code or
  data that decides it, and you say whether it is **true**, **worth saying** and **plain**. It works for RimWorld (about 13,200 texts) and
  Ostranauts (about 5,000) today; for another game, the page says what is missing.
- **It points at what looks wrong by itself**: a text nothing uses, a button or setting that has another name now, a figure nothing beside
  it has, a promise, the same words twice. That is a reason to look, never a verdict.
- **Nothing wrong? One press** (**Y**), and the next one opens. Say what is wrong instead, and a session can put it right. Nothing in your
  mods changes on a press, and you are asked again once the text, or the code that decides it, has changed.
- **Sessions read the texts about what they change** from now on (your card: "Sessions, as they touch them"), and keep their answers here too.

### Fixed

- **Prepare no longer stops on a version that was renumbered** (your screen note: "It's still not working :("). The old version's change
  note was left behind, and Publish refused the mod every time. Prepare now clears it.

## [0.145.0] - 2026-12-05

**What the pages say of a mod is true first**: the first slice of joined statements (you, 5 Dec 2026, by card: "Build slice 1 whole").
`docs/joined-statements.md` has the whole design; its other slices wait for your word. **Not tested on screen.**

### Changed

- **Changes lists each test under the mod it is for** (tool kit 1.177.0). 423 waiting tests of the radio's were listed under versions of
  D'thorga Framework they never name. Radio Framework, Vehicles, Patches and Chemistry now show theirs, and 304 waiting tests that could
  never be listed under a version are.
- **A verdict keeps the versions it was given on.** Pass or fail a test, and which version of each of your mods is installed is kept beside it,
  so a later page can say whether you passed it on the version you have now. Nothing shows it yet. If the versions cannot be read, your
  verdict is kept without them. Verdicts you have already given have none.

### Added

- **This program and its plugin have one fixed ID each** (you, 5 Dec 2026, by card: "Yes, a fixed ID each"), in `config/products.json`, and the gate
  checks the list. You never see an ID: pages show the newest name.

### Fixed

- **D'thorga Art and Sound has its name on Changes.** It was listed as "art-and-sound", as its changelog's title did not name it.

## [0.144.1] - 2026-12-05

**A mod that is held back can be uploaded privately** (your screen note, 5 Dec 2026: "Why can't I upload to Steam, even privately?"). **Not
tested on screen, and nothing was sent to Steam in making it.**

### Fixed

- **Upload privately works for a held mod.** The page offered it, but never told the uploader that you had seen the hold and said yes, so it was
  always refused. The question now names what holds the mod back, and your yes goes along. **Making it public is still refused** until the hold is
  lifted.
- **Send the update and Update all waiting** do the same for a held mod that is already up and private.

### Changed

- **A mod that Needs fixing first says what to press** when it is only its release notes that are stale: **Prepare**, which writes them again.

## [0.144.0] - 2026-12-05

**Ask the AI about what a page says, without saving a note** (you, 5 Dec 2026: "I had to save a note with Companion. It might be worthwhile
providing AI integration there too"). It uses the AI you chose in Settings → AI. **Not tested on screen, and no real question was sent in making
it.** [How it works](docs/ai.md).

### Added

- **Ask the AI**, in the window **Ask a session** opens, and under **A question** in **Something's off**. It answers there, from your question and
  the text of that part. You see all of it, where it goes and whether it is charged before **Send**. The picture never goes.
- **The same buttons without agent sessions**, named **Ask the AI**, once an AI is chosen.
- **Copy the answer**, on every answer an AI gives on a page.

### Changed

- **Send stays in view** while you read what would be sent, however long it is.
- **A question's picture is smaller in that window**, to leave room for the answer.

### Fixed

- **The check on GitHub that kept 0.143.0 from coming out**: one of the art plugin's tests counted on a folder only this computer had.

## [0.143.0] - 2026-12-04

**Your art and sound plugin: steps 1 to 3** (you, 4 Dec 2026: "Let's go ahead with Steps #1 through #3"). **Not tested on screen, and no paid
picture was asked for in making it.** It is a plugin of its own, **D'thorga Art and Sound 1.0.0**, in `own-plugins/art-and-sound`, which you add from a
file. `docs/art-and-sound.md` has the design and what each repository needs.

### Added

- **Ask for a picture or a sound without a session.** Say what it is in your own words and choose what kind it is, or press one a session left
  waiting. You see the whole request and the most it can cost before your yes.
- **The tries come to Picks as they would be in the game**: pictures cut out, with how it was drawn beside each; sounds at one loudness, with **a copy
  whose high notes are moved down** and a picture of each.
- **A press puts your pick in its mod**, with its record. Home says when one is ready, with a button to the page. **Put back** undoes it.
- **Sounds are made on your own computer, on the processor**, and cost nothing ("My own system").
- **An example repository**, `examples/repository-with-art`: the least a game's repository needs for the plugin.

### Added, for any plugin

- **A note on Home can open one of the plugin's own pages.**
- **What a plugin's last job came to stands on its page**, with **Choose on Picks** when it offered something, and the way to all it did.
- **Picks shows other files beside a try**, to look at or hear: they never go into the game.

### Changed

- **A plugin may put a file up to 15 folders deep in a repository**, where it was 7: RimWorld's own folders are deeper than that.
- **The tool kit is 1.176.0.**

### Fixed

- **A pick offered again waits again.** It came back with the answer you gave to its earlier tries.

### Good to know

- **Your pictures are drawn by OpenAI's GPT Image 2.6 Sunburst from now on**, as you left to me: the one you use ends on 10 February 2027. Ask for one
  small picture first and judge its look. The old one and fal's stay a press away, on the same page.
- **Buttons wait for step 4**, the night runs on your graphics card, and say so.

## [0.142.2] - 2026-12-04

**The check after an update works while other tools read too, and an update shows how far it has come.** The tool kit is 1.175.1. The clash was
made again with the real RimPacts build and is gone. **Not yet seen on screen.**

### Fixed

- **Check what they mean for ours no longer stops with "being used by another process"** (your screen note, 4 Dec 2026: "Another problem with
  file-locking"). Two tools were turning the same mod's new build back into readable code in one folder, and the second deleted it under the
  first. Now one does it and the other waits for it (tool kit 1.175.1).
- **An update is no longer said to have removed code that is still there.** After such a clash the tools could keep a copy with files missing and
  take it for whole: yours of RimPacts lacked 38 of 1,196. **Each kept copy is made again once, so the first check takes longer.**
- **Closing the Companion while it reads no longer holds up the next reading.** What the closed one was making is cleared at once.
- **Newest, Newer, Older and Oldest** under a long list keep their words whole.

### Added

- **A progress bar while a newer version is fetched**, on About ("There should be (a) progress bar(s) offered here when it comes to the download"),
  with how many megabytes have come, of how many. It fetches by itself a few seconds after the Companion starts, so open About then, or press
  **Check now**, to see it.

## [0.142.1] - 2026-12-04

### Fixed

- **An update no longer sits waiting for a report nobody will read** (your screenshots, 4 Dec 2026). When the Companion closes, it now ends
  its own reports that only read. Yours was working out which game methods our mods patch. A tool that builds, installs or writes is never
  ended this way: it goes on until it is done.
- **The installer asks sooner**: if a tool is still working, its question comes after ten seconds, where it took a minute ("it needs to have a
  shorter timespan"). After **Yes** it asks again each minute.

**The sooner question already works for the update to this version. The first needs the one after it**, since the version you have now is the one
that closes. **Not yet seen on screen.**

## [0.142.0] - 2026-12-04

**A plugin's job can use AI services, asked by the Companion** (you, 4 Dec 2026: "let's go with AI asked through the Companion"). **Not tested on
screen, and no real request was ever sent or paid for.** The plugin never sees a key. `docs/plugin-abilities.md` has the design, with the
choices that are mine for you to revise.

### Added

- **A plugin's plan may ask for words, pictures and sounds.** The plan shows every word, every picture sent with it, and who it goes to. Once you
  say yes, the Companion asks, and hands the plugin only the answers.
- **The most it can cost, worked out by the Companion itself** from each service's own price list, and shown in the yes: **Yes, do this once, for
  up to …**. What it knows no price for is refused before you are asked.
- **Pictures and sounds for plugins**, a new part in Settings, **AI**: OpenAI, fal and ElevenLabs, what each makes, and its key. Words go to the
  service you already chose there, so a model on your own computer does them for nothing.
- **What came is kept**, even when the job then fails or is stopped: **Show the answers**, under **What plugins did**. Each request says what came
  and about what it cost.
- **This month**, in Settings, AI, now adds up what your answers came to, for help on pages too.
- **An example plugin that asks AI services**, `examples/plugin-asks-ai`: ten names, and three pictures to pick from.
- **The guide for authors** has a part on it, and the Guide has **Let a plugin's job use AI services**.

### Changed

- **The tool kit is 1.175.0**, whose `plugins check` and `plugins try` know such requests. Trying one asks nobody and costs nothing.

### Good to know

- **Only GPT Image 2's price was compared with real pictures**, from your own records. The others are worked out from the price lists as read on
  4 Dec 2026, and say so in the plan.
- **OpenAI's newer picture models show a higher "most" than they will often cost**: OpenAI doesn't say how much each quality writes, so the
  highest is counted.
- **AI services in Going online must be on** for anything but a model on your own computer. It starts off, as before.

## [0.141.0] - 2026-12-04

**Slice 8 of the plugins: plugins without code** (you, 4 Dec 2026: "Go ahead with slice 8, please ^ ^"). **Not tested on screen.** Nothing of
such a plugin runs, so there is nothing to allow and no warning to read. `docs/plugin-abilities.md` has the design, with the choices that are
mine for you to revise.

### Added

- **A plugin may bring charts**, each a question on Reports. The Companion works them out from its own reports, with the plugin's sums.
- **The Companion can be used in another language**, when a plugin brings one. **A new setting: Language**, in Settings, Look and keys. It starts
  as **English**. What a language lacks shows in English, and its line says how much it has. Warnings, and questions whose answer can cost you
  something, stay in English unless somebody trusted signed the plugin.
- **A plugin may say where a game keeps its files**, for Game files, Logs and Add a game. Your own games list always comes first, and nothing is
  ever written there.
- **Logs reads any game's log it can find.** Before, only a game with tools of its own had one. It finds levels, times and errors, and says that
  it can't tell which mod a message is about.
- **Charts can be areas**, for shares that add up over time.
- **An example plugin with no code**, `examples/plugin-without-code`: two charts of how RimWorld starts, the first words in German, and where
  Barotrauma keeps its files.
- **The guide for authors** has a part on all three, and the Guide has **Use the Companion in another language**.

### Changed

- **The tool kit is 1.173.0**, whose `plugins chart` works out a chart, and whose `game-files log` reads any game's log.

### Fixed

- **Two lines that showed as code now read as words**: the one under the folders on Game files, and the one after you change **How much colour**.

## [0.140.1] - 2026-12-04

### Fixed

- **An update no longer stops at "Error opening file for writing"** (your screenshot, 4 Dec 2026). When the Companion closes to update, a
  tool it had started may still be working, and Windows won't write over a program that is running. The installer now waits for it, and
  says so. After a minute it asks whether to keep waiting or to end the tool. It never ends one without asking, as it may be building or
  installing a mod. (An install run with no windows can't ask, so it ends the tool after that minute.) The fix is in the installer, so it
  already works for the update to this version. Tried with a small test installer; **the question itself is not yet seen on screen**.

## [0.140.0] - 2026-12-04

**Slice 7 of the plugins: part of the Companion, and at work by itself** (you, 4 Dec 2026: "you are welcome to go ahead with slice 7 as
well"). **Not tested on screen.** `docs/plugin-abilities.md` has the design, with the choices that are mine for you to revise.

### Added

- **A plugin you added may put notes on Home.** They are on **Needs you**, with the plugin's name and when it looked, and a button to its
  report.
- **A plugin may put places and lines on the Atlas.** Each has a button over the map, under **From your plugins**. Nothing is read until you
  press it.
- **A plugin may have settings**, on its own panel in Settings, Plugins. The Companion draws, checks and keeps them. Each is kept as you
  change it.
- **A plugin may look again by itself, once you say how often**: **Never** (how each starts), **Each hour**, **Every 6 hours** or **Once a
  day**, under **By itself** on its panel. It only reads, and never changes a file or spends money that way. If a new version would do more,
  it stops until you choose again. **Do it now** has it look at once.
- **Your plugins at a glance**, under the plugins' panels: what each is allowed, whether it works by itself, and what happened.
- **The example plugin, Repository sizes, is 1.3.0**: two settings, and a note on Home when a repository takes more room than you want.
- **The guide for authors** has Home and the Atlas, settings, and working by itself. The Guide has **Choose what a plugin does, and whether by
  itself**.

### Changed

- **The tool kit is 1.172.0**, whose `plugins` commands know all of this.
- **Your two answers on the Decisions page are recorded** in `docs/plugin-abilities.md`: the Companion asks an AI service for a plugin, so
  your key never leaves it, and your art and sound tools are your first own plugin. Both come after slice 8.

### Fixed

- **An added plugin's report that counts what waits ran by itself** whenever the Companion looked again, since 0.134.0. You had said "Off
  until you switch it on". It no longer does.

## [0.139.1] - 2026-12-04

### Fixed

- **The Mods page says which DLLs would change, even before they are built** (your note, 4 Dec 2026: "I'm quite sure that there are DLL
  file changes involved with Radio Framework yet it doesn't mention such in the files sub-menu?"). You were right. The list compares
  files, and until a mod's code is built its DLL is still the old one, so there was nothing to see. Under the count of files there is now
  a line such as "One DLL would change too", with its name and why it isn't counted. **Not tested on screen.**
- **The small "new" beside a file's kind no longer breaks in half** at the end of a line.

### Changed

- **Each version is published as soon as every check on GitHub has passed, without asking you** (you, 4 Dec 2026: "I thought I gave you
  authorization to self-publish with regards to GitHub?"). You had; an agent wrote it down as needing your word for each version. This is
  only for the Companion's own versions on GitHub. `docs/releases.md` has the steps.

## [0.139.0] - 2026-12-04

### Added

- **A plugin can do jobs, and each one waits for your yes** (you, 4 Dec 2026: "I want to expand on the plugin system, especially from past
  work in older repos", and by card: all four new abilities, "What your art plugin needs" first, and "Every time, shown whole"). A job can
  put files in your repositories, offer tries on Picks, or use a paid service. **Not tested on screen.**
  - **You see all of the plan first**: what it would do, every file and which of them replace one you have, the longest it may take,
    whether it goes online, and the most it says it could cost. **Yes, do this once** is for that plan only, and runs out after 30 minutes.
  - **The Companion puts the files in place itself**, only those in the plan, and only when the whole job ended well.
  - **It goes on whatever page you open**, with how far it is under the top of the window. **Stop** ends it.
  - **What plugins did**, at the bottom of Settings, Plugins, lists each job, and puts back what one of the newest 20 changed.
  - **It can't check what a job really costs**: that is the plugin's own word, and the plan says so.
- **For anyone who makes plugins:** `jobs`, `asks.changes` and `asks.money` in `plugin.json`, and `companion.plan` in a page. Nothing that
  worked before changed. `docs/plugin-authors.md` says how, and the example plugin, Repository sizes 1.2.0, has a job to copy.
- **A question for you on the Decisions page**: whether a plugin's job may use an AI key you keep in the Companion. Today it can't.

### Changed

- **Work that goes on for more than two minutes is shown in minutes** in the line under the top of the window.

## [0.138.0] - 2026-12-04

### Changed

- **Backups of the Companion's own records are part of the plain Companion again** (you, 3 Dec 2026, on the Decisions page: "Move it back
  into the Companion"). **Back up your records** in Settings, its reminder on Home and the copy every 6 hours are always there, whichever
  plugins are on. Nothing is copied until a folder is chosen; yours stays as it was. **Not tested on screen.**
- **The plugin is called Safe copies now**, and holds only the Safe copies page and its note. Anyone who had switched the old plugin off
  with a backup folder chosen gets their backups back by themselves.
- **Safe copies is also on by itself where a repository has a `config/safe-copies` folder**, which holds a game's own lists. A backup
  folder for the records no longer switches it on.
- **An agent can publish a version for you, when you say to publish that version** (you, 3 Dec 2026: "make it the rule for the future").
  Each version is still a draft first, and nobody gets it until you say so or press Publish yourself. `docs/releases.md` has the steps.

## [0.137.1] - 2026-12-03

### Fixed

- **Your mods, games and repositories show again in a version you published** (you, 3 Dec 2026: "Howcome I cannot see my own mods
  anymore?"). 0.137.0 was the first version published on GitHub, and a version GitHub built doesn't know where your repositories are.
  It looked only in its own folder, found no games list there, and started an empty one. It now uses **Your games list** from Settings,
  as the tools always have, while that file is there. Nothing of yours was lost. **Not tested on screen.**
- **A tool that stops with an error always says something under Technical details** (you: "It looks like their was a tool failure?").
  One that gave no reason showed nothing there. It now names the tool, how it ended and what it printed. **What stopped the Setup tab
  that time is not known**: the same command worked every time it was tried afterwards.

## [0.137.0] - 2026-12-03

### Added

- **RimWorld's own tools come as a package, apart from the installer** (you, 3 Dec 2026: "Slice #5", and by card "Fetched when wanted").
  Someone who mods another game never gets them. Someone with RimWorld on their list has them fetched by themselves. **Not tested on
  screen.**
  - **The game's pages say they are being fetched**, and read everything again once they are here. If they can't be fetched, the page
    says why, with **Try again** and **From a file…** for a computer that is never online.
  - **Only the very file this version was made with is taken**, known by its hash, so it needs no plugin key.
  - **Your own PC is not affected**: beside its repository the Companion uses the whole tool kit there, and fetches nothing.
- **They can be updated between versions of the Companion** (you: "Yes, on its own"). You sign a newer package with your plugin key, it
  goes on the public list, and Companions that use it have it within about a day. Each package names the versions it was tested with,
  and joins no other. **It waits for your plugin key.**
- **A game's own tools is a new kind under Going online, on by default.** Switching it off asks first.

### Changed

- **The public list is also read while a game's own tools are in use**, about once a day, so that a withdrawn package stops.
- **Each release has one more file**, `DthorgaRimWorldTools-<version>.zip`. **RimWorld's tools can be fetched only once you press Publish
  on that release**; for a draft, use **From a file…**.

### Fixed

- **An update now clears the tool kit of the version before it**, so nothing left over from an older one is ever used.

## [0.136.0] - 2026-12-03

### Added

- **Anyone's plugin can be installed now, signed or not** (you, 3 Dec 2026: "Go ahead with slice 4, opening it to everyone"). It needs no
  plugin key, so you can try the example today. **Not tested on screen.**
  - **An unsigned plugin that runs anything shows the full warning first**, in the words you chose ("Plain and full"): what could
    happen, who is responsible, a tick, then **Allow it at my own risk**. The yes is for that one file, so every new version asks again.
  - **One with only themes and Guide entries** shows a plain card that says it is unsigned.
- **A public list of plugins, in the Companion's own GitHub repository** (you: "automatic updates/downloads for the public, central, list
  too, all from our GitHub repo"). On **Settings**, the **Plugins** tab, **Plugins anyone can add**. It is empty until you sign the
  first one.
  - **Show the list** shows what is on it, and **Look at** fetches one and shows its card. Looking still installs nothing.
  - **Signed plugins you have keep themselves new**, about once a day, if the newer one asks for nothing more. One that asks for more
    waits for you, and Home says so. Unsigned ones never update by themselves, and nor does one you went back from.
  - **A plugin can be withdrawn.** It stops, its page closes, and Home and its panel say why.
- **The public list of plugins is a new kind under Going online, on by default.** The Companion reads the list by itself only while you
  have a plugin installed. Switching it off asks first.
- **Authorised authors.** You can sign a small card for someone else's key. Their plugins then count as signed, and say who vouches for
  them. They can sign only plugins whose ids are theirs.
- **A guide for people who make plugins**, `docs/plugin-authors.md`, and commands in the tool kit (1.167.0) to start one, try it, check it
  and pack it. The format may still change until 1.0, as you chose, and the guide says so.

### Changed

- **A plugin is replaced only by one from the same signer.** Someone else's of the same name is refused until you remove the one you have.
- **Plugins are packed with the tool kit's `plugins pack`**, which checks far more. `scripts/pack_plugin.py` is gone.

### Fixed

- **Small dialogs are as tall as what they hold**: Something's off and the new warning no longer stretch down the whole window.

## [0.135.0] - 2026-12-03

### Added

- **A plugin can bring pages of its own** (you, 3 Dec 2026: "Go ahead with slice 3, the plugins' own pages"). They are listed under
  **Plugins**, at the bottom of the page list, and found by **Go to anything**. **Not tested on screen, and they still wait for your
  plugin key.**
  - **The plugin draws only inside a frame.** The heading and buttons above it are the Companion's, and say whose page it is.
  - **A page can ask for its own plugin's reports, and nothing else.** It can't reach your files, the internet, the clipboard or the
    Companion's own buttons.
  - **It is given your theme's colours**, and told which game is shown.
  - **Escape brings the keyboard back out.** Leaving the page ends what it was running.
  - **Allowing a plugin now names its pages** on the list of what it asks for.
- **A trial that tries to break out of that frame, each time the checks run.** It attacks from inside the real window engine, about sixty
  ways. With no locks, more than forty things got out, the Companion's own commands among them; with the locks, none did.
- **The example plugin has a page** (1.1.0): your repositories by size, and what takes the room in each.

### Changed

- **The Companion's window can't reach the internet at all now.** It never needed to: everything online is done by the program behind
  it. Two ways out that a page could have used are closed by this.

### Fixed

- **A plugin's report that said too much** could give the wrong reason for stopping.

## [0.134.0] - 2026-12-03

### Added

- **Plugins can be installed from a file** (you, 3 Dec 2026: "Go ahead with slice 2, the installable plugins"). On **Settings**, the
  **Plugins** tab, **Plugins you add**. A plugin may add questions to **Reports**, entries to the **Guide** and themes. **Not tested
  on screen, and nothing can be installed until you make the plugin key**: the three steps are in `docs/plugins.md`.
  - **Three presses, each only its own step.** **Look at a plugin file** shows who made it, what it adds and what it asks for, and
    installs nothing. **Install** runs nothing. **Allow all of this and switch it on** stands under the list of what is allowed.
  - **What it may ask for:** to run its own programs, to know where your games or repositories are, a folder of its own, to go online
    (each address named), to run other programs (each named). The Companion tells it only what you allowed.
  - **A newer version** stays on if it asks for nothing new, and waits for you if it asks for more. **Use … instead** goes back to the
    other version kept. **Remove** asks whether what it kept goes too.
  - **Only signed plugins install**, and one whose files were changed afterwards does nothing.
  - **Its tools only read**, stop after five minutes, and end on **Stop** or when you close the Companion.
- **Plugins is a new kind under Going online, on by default.** It holds back every plugin's report that goes online.
- **A plugin to copy from**, `examples/plugin-repository-sizes`: how much room each of your repositories takes. `python
  scripts/pack_plugin.py` packs a plugin's folder, and signs it with your key when you ask.

### Changed

- **Settings, About and the privacy page say which two kinds of going online send more than a page request**: AI services, and now
  Plugins.

## [0.133.2] - 2026-12-03

### Fixed

- **The code behind a changelog entry no longer shows half a sentence under its heading.** You spotted it on screen, on D'thorga
  Radio Framework 0.158.0: an entry written "**Opening**, with more" showed ", with how many cells away it stands". Where the
  sentence runs on past the bold opening, the whole entry now stands under the heading, as it was written. Entries whose opening
  ends its own sentence look as before. **Not tested on screen.**

## [0.133.1] - 2026-12-03

### Fixed

- **GitHub builds each version's draft release again.** Every one from 0.117.1 to 0.133.0 failed, because the tool kit now needs
  Python 3.14 and GitHub's machine started with 3.12. Those versions have no draft; this one holds everything in them. Nothing
  else in the Companion changed.

## [0.133.0] - 2026-12-03

### Added

- **Plugins: four groups of features can each be switched on or off** (you, 3 Dec 2026, so that what you want for yourself is kept
  apart from a plainer Companion for everyone). They are on **Settings**, on the new **Plugins** tab, which takes the place of
  **Agent sessions**. **Not tested on screen.**
  - **Agent sessions**: Something's off as a note, Ask a session, Decisions, Picks and the claims board.
  - **Workshop publishing**: the Publish page.
  - **Safe copies and records backup**: the Safe copies page and backups of the Companion's own records.
  - **RimWorld tools**: what only RimWorld has, such as reading its saves and its log.
- **Each is on by itself where something on your PC uses it**, so yours keeps everything and a stranger's starts plain. **When
  something uses it**, **Always** and **Never** change that at once, and each panel says what it found.
- **Off means off.** A plugin's pages, keys and notes go, and the Companion refuses to run its tools. A page reached by an address
  says its plugin is off, with a button to switch it on. Nothing a plugin kept is deleted.
- **The design for what comes next** is in `docs/plugins.md`: plugins installed from a file, signing so that yours skip the
  warnings, plugins with their own pages, and opening it to everyone. None of that is built.

### Changed

- **With Safe copies and records backup off, the Companion makes no backup by itself.** A daily run you set up in Windows keeps
  going until you stop it on the Safe copies page.

## [0.132.0] - 2026-12-03

### Added

- **Ask a session is on Memory, Tests and everywhere else it has a reason to be** (you, 3 Dec 2026: "Add it to Memory and Tests too,
  and anywhere else that it would find reason to be there"). **Each starts with a question that fits**, there to send or type over.
  **Not tested on screen.**
  - **Memory**: a kept watch's report, and the watch running now.
  - **Tests**: every row, which starts by asking how to test it, what its warning means, or, once you have marked it as failed, what
    went wrong; and every note with no row.
  - **Anything that fails, on any page**: beside **Try again**, with the failure's details.
  - **Mod list**: each thing under What's wrong.
  - **Home**: a crash, the files a sudden shutdown left empty, a failed check on GitHub, and another author's changed code.
  - **Decisions**: each one, to have its choices explained before you answer.
  - **Reports, Save explorer and Explorer**: each answer, and one thing opened in full.
  - **Changes, Code map and Code health**: a version, the thing in the middle, what an update changed in other authors' code, a new
    copy, and a family of repeated code.
  - **Publish and Safe copies**: the mod in view, and the copies as they stand.

## [0.131.0] - 2026-12-03

### Added

- **Ask a session is on Logs and Performance too** (you, 3 Dec 2026: "Add it to Logs and Performance too"). On **Logs**, beside
  Read the log again, it asks about the whole log, and inside an opened message it asks about that one, with its stack and the
  message as written. On **Performance**, it asks about the whole recording, naming it so a session can open the same one, and
  about a Look closer answer. **Each starts with a question that fits**, there to send or type over. A very long part's text is
  cut at 8,000 characters, ending in "…"; the picture has the rest. **Not tested on screen.**

## [0.130.0] - 2026-12-03

### Added

- **Ask a session: send a panel's answers to an agent with one press** (you, 3 Dec 2026, of Before you play: "There should be an
  easier way for me to report that back to you from Companion as well"). **Ask a session**, at the foot of **Before you play**,
  keeps a picture of the panel and its text, folded-away lines included, with your question ("Is this all good?" to start with),
  and puts a line on your clipboard: **paste it into the session you have open**, and it knows the rest. With none open, the next
  one reads it when it starts. **On any other page, ! now offers A question** beside Something's off, and copies the same line.
  Home shows the answer beside your question. It only shows where features for agent sessions do, and names no game. Tool kit
  1.166.0. **Not tested on screen.**

### Fixed

- **The check after an update no longer calls a patch broken when it asks first** (your picture of 3 Dec 2026: the Chinook's and
  the Caracal's flares, "could not be found"). The patch looks for its place and has another way when it is not there, so nothing
  was wrong. From tool kit 1.165.1; on your mods all 605 are now found.

## [0.129.0] - 2026-12-01

### Added

- **Code health: rules kept in one place, and code repeated across files** (your cards of 1 Dec 2026: "a Companion page showing
  them"). A new page (**Shift + H**, under Code) shows, for each repository, any new copy of a rule its code keeps in one place,
  with the rule and what to use instead, then each guard, its excused matches and stale exceptions; and every family of repeated
  code, drifted copies first, each opening to its places and the differing lines side by side. It only reads, and shows the last
  reading at once while it reads again. A repository without `config/code-guards.json` is told guards are off and how to turn
  them on. Checked against phobos-rimworld and phobos-ostranauts. Turning a finding into a question is not built yet: it waits
  on your answer on the Decisions page. Tool kit 1.164.0. [Design](docs/design-record.md#code-health-built-1-dec-2026-01290-kit-11640).
  **Not tested on screen.**

## [0.128.1] - 2026-11-30

### Fixed

- **The code behind a changelog entry no longer starts its description with a colon** (you spotted it on screen, on D'thorga
  Framework 0.393.1): an entry written "**Opening**: the rest" showed ": the game measures…". The colon or dash joining the two
  is dropped, and the description starts with a capital.

## [0.128.0] - 2026-11-30

### Added

- **The Atlas draws with the game's own pictures** (your card of 30 Nov 2026, "the game's own, read locally"): each biome
  in its own texture, the game's large-scale texture over the land, hills and mountains scattered as the game scatters them,
  and each place as its icon in its faction's colour, inside the ring for how it stands with you. They are read from your own
  install, never shipped, and come in a moment after the globe; **The game's pictures** and **Hills and mountains** under Show
  turn them off. They belong to the Biome view. Tool kit 1.162.0. **Not tested on screen.**

## [0.127.0] - 2026-11-30

### Changed

- **The Atlas looks like the game's own world map** (your cards of 30 Nov 2026, "What can be done to make the Companion's Atlas
  look more like Rimworld's own global map view?"): seas shade from shallow coasts to deep water, no hex edges until you ask for
  them, stars and a pale glow behind the planet, the tile under the pointer marked, and region names that grow with their region
  and fade with the zoom. Rivers and roads are soft, winding ribbons styled from the game's own Defs (modded ones too, such as
  railways), each place is marked in its faction's colour inside a ring for how it stands with you, and **Day and night** lights
  it from the sun at the hour you saved. Biome textures, hill pictures and the game's icons come next, once UnityPy is installed.
  Tool kit 1.161.0. [Design](docs/design-record.md#the-atlas-as-the-game-draws-it-asked-30-nov-2026). **Not tested on screen.**

### Fixed

- **The Atlas showed the planet as its mirror image**: the game's coordinates are left-handed and were drawn as they came, so
  east lay to the left. It is now the game's way round, and turning east turns east.
- **"A few words to find it by" is a tidy box again** (your screen note of 29 Nov 2026 on the Performance page): it had grown
  280 px tall with its words in the middle. On the Performance, Memory and Explorer pages it is now two lines deep, its words
  start at the top and wrap, and Enter adds no new line.

## [0.126.0] - 2026-11-29

### Added

- **More colour, throughout** (your colour round of 29 Nov 2026): each page takes its group's colour (**Play blue, Code lilac,
  Tools green**) as a stripe in the page list, a line under its title and its tabs' underline; a **band across the top** in the
  Dragon's tail's green, teal and blue; and, from Medium, tinted buttons, counts, keys, messages, tables, the top of each page and
  everything marked with a coloured edge. **Settings → Appearance → How much colour** chooses **Gentle**, **Medium** (the default)
  or **Bold**. Themes gain three optional band colours, which the theme maker edits. **Not tested on screen.**

### Fixed

- **The Mod list's place numbers and sources are dimmed again**: they named a colour that does not exist, so showed at full
  brightness.

## [0.125.0] - 2026-11-29

### Added

- **Save against save** (your yes of 29 Nov 2026): on the Save explorer, **Compare it with** another save shows what changed
  between them, opening on who arrived and left, what came and went and health gained and healed, each person and kind a press
  away. **The Timeline lists each day's saves**, each with **What changed since** the save before it. Tool kit 1.159.0. **Not
  tested on screen.**

## [0.124.0] - 2026-11-29

### Added

- **Each mod in this save, on the Save explorer** (your card of 29 Nov 2026, "Save explorer: each mod in a save"): what every mod
  left in a save (things, people, animals and vehicles, health conditions, traits, memories, places on the world map, factions,
  kept state), most first, with what removing it would lose, and the kinds no installed mod defines any more, **not in your mods
  now**. Press a mod for its kinds, and a kind to find it in the save. The first look reads your mods too, about a minute and a
  half. Tool kit 1.158.0. **Not tested on screen.**

### Fixed

- **The Save explorer's The whole save, The newest save and Back to every mod do what they say**: each kept what was chosen
  before.

## [0.123.0] - 2026-11-29

### Added

- **Put back, on Home's note after a crash** (your answer on the Decisions page, "A Put back button, after a yes"): the files a
  crash left filled with zeros that git keeps are written back from the last commit, after you say yes; the note then says what
  was put back. Nothing else is touched. **Not tested on screen.**

### Fixed

- **The Mods page notices RimWorld closing** (your screen note of 28 Nov 2026: "It keeps saying to wait ... even though it is
  [closed]"): while it says the game runs, it looks every few seconds and reads again once the game has closed. A tab's mark ("1 to
  do") no longer breaks over two lines.
- **The Code map's "What the last update changed in ..." reads again** (your screen note: "Is this supposed to be?"): the tool
  kit answered every comparison as another tool since 1.49.0. Tool kit pin moved from 1.156.0 to 1.157.0.

## [0.122.1] - 2026-11-28

### Fixed

- **Home, the Mods page, Edit the list and the Code map no longer break before the first recording** (a review of 0.118.0 to
  0.120.0 the owner asked for, 28 Nov 2026): the tool kit's "no recordings yet" answer was read as costs, and every cost tag
  threw. A refusal is now a failure the page says in words, and no costs show until a recording names some.
- **Cost tags update when a recording ends**, everywhere they show, and an older reading can no longer bring back the costs from
  before it.
- **The key that records from inside the game says when it cannot be taken** (another program may hold it), on the Performance
  page; Settings no longer lets it share a key with the Memory page's mark from the game; a game whose tools cannot record it is
  told so at once, never "recording" first; and a key pressed while the page records never ends the page's recording early.

## [0.122.0] - 2026-11-28

### Added

- **The Save explorer: what your saves hold, a part at a time** (the owner's question of 20 Nov 2026 and their card of 28 Nov
  2026, "Save explorer, first slice"; `docs/save-explorer.md`): open any save (the newest, or **Explore** beside one on Game
  files), find anything by name, kind or ID, and open one thing in full: its kind as your mods label it and the mod that defines
  it (or **not in your mods now**, what a removed mod left behind), what holds it out to the map or the world, what it holds,
  and every value it saved, each a press from the next. It only reads. **Shift+V** opens it (your choice: "Keep V on the
  Explorer"). Tool kit 1.156.0. **Not tested on screen.**

### Changed

- Tool kit pin moved from 1.153.0 to 1.156.0 (1.154.0's test-pass rules, 1.155.0's save reports and 1.156.0's fixes from the
  review of rimworld-perf).

## [0.121.0] - 2026-11-28

### Added

- **The active mods, costliest first, beside Edit the list** (the owner's card of 28 Nov 2026, "Sort the Mod list by cost"): a
  list that opens under the board, each mod with its share of ticking in the newest recording; choosing one shows it in the list.
  The load order itself is never changed by it. **Not tested on screen.**

## [0.120.0] - 2026-11-28

### Added

- **Whose code it is, on the Performance page** (the owner, 28 Nov 2026: "Build the author activity link too"): each mod a
  recording's findings name, with **What players say** for another author's Workshop mod (when it was last updated and the
  uploader's latest replies, from Steam's public pages on your press: is it theirs to fix, and will they?), its place in the Mod
  list, or our own mod's changelog. Workshop pages in Going online switches the reading off. **Not tested on screen.**

## [0.119.0] - 2026-11-28

### Added

- **What each mod costs, wherever the mod is shown** (the owner's card of 28 Nov 2026, "Build slice two now"): the Mods page
  tags each of our mods, and Edit the list each mod's row and its info panel, with its share of ticking in the newest recording
  and how it moved against the earlier ones; the tag opens that recording. The Code map shows a method's share beside its patch
  badges, and on another author's code. Tool kit 1.153.0's `costs`. **Not tested on screen.**
- **Home says when the newest recording found a risk, or our own mods' share rose**, with Open it to the Performance page.
- **Recordings and memory watches on the Timeline**, recordings in Go to anything, and on Tests each row's recordings (those
  labelled "row 785"), each opening on the Performance page.
- **More links from a recording**: a message the game logged while recording opens on the Logs page; one of our mods opens at its
  changelog; the thread holding a lock links to the method it was running. Comparisons say when mods' settings or our versions
  changed. The Guide explains a finding, a stall, a lock wait and milliseconds a tick.

### Changed

- Tool kit pin moved from 1.152.0 to 1.153.0.

## [0.118.0] - 2026-11-28

### Added

- **The Performance page: where the running game spends its time, and whose code it is** (the owner, 28 Nov 2026: "I only wish
  to provide users with relevant, compiled, condensed, information and how it relates to everything else"; their cards: a page of
  its own, the page with its findings and links first, a key in the game, and the watch reading the game's counter). Record for
  15, 30 or 60 seconds, asking first every time; each recording opens on at most five ranked findings (a lock the game waits on,
  the longest stall and who caused it, the busiest mod, a busy thread, garbage collection) and the game's own figures, then every
  table. **Every mod, method and type in a finding or a table is a link**: a mod to the Mod list, a method to the Code map, a type
  to the Explorer. Look closer at who calls a method, one mod, a comparison or our own mods' trend; Around this recording opens
  that day's Timeline and the Memory page. **Shift+F** opens it; **T** asks to record. Tool kit 1.152.0. **Not tested on screen.**
- **Ctrl+Alt+P records the running game from inside it**, at once and for 30 seconds, while the program runs (the owner's card
  "Yes, while Companion runs"): the press is the go-ahead, so no card asks first. One recording runs at a time; when it ends, the
  Performance page opens the recording it made. Changeable in Settings. **Not tested in game.**
- **Every report can link its rows** (phobos-modkit 1.152.0's refs): a page that knows where a mod, a method or a type opens shows
  them as links, and a report's findings show first, each with its links.

### Changed

- **The Memory page's watch also reads the game's own pace** (tool kit 1.152.0; the owner's card "Yes, always"): with D'thorga
  Framework running, its report, and the running watch on the page, show ticks and frames a second and the longest frame beside
  the memory. Tool kit pin moved from 1.150.0 to 1.152.0 (1.151.0's recordings, heap snapshots by default, and 1.152.0's
  findings).

## [0.117.1] - 2026-11-28

### Fixed

- **The Timeline no longer stalls on its bar** (the owner's screen note of 28 Nov 2026: "stalled for 10+ minutes"). The tool kit
  had begun writing three kinds of fact the page had no words for (backups packed, safe copies made, a mod list changed), and
  drawing one threw, leaving the bar where it stopped. The page now names all three, shows any kind it does not know plainly, and
  says so with Read again if its answer ever cannot be drawn. **Not tested on screen.**

## [0.117.0] - 2026-11-28

### Added

- **Start the game from Home and from every view of the Mod list** (the owner, 28 Nov 2026: "There should be a way to launch games
  via the Companion, to lessen user confusion, especially if they are moving away from tools like RimSort"). It was only on Edit
  the list's bar. **Shift+S** starts it wherever the button shows (the owner's card "Yes, a key").
- **Arguments for the game** (the owner's cards: "Always the game's program", one line per game, both in Settings and on the Mod
  list): Start now runs the game's own program, as RimSort's Run game did, with a line such as -harmony-detours, kept per game and
  changed on the Mod list or in Settings → Games, Starting each game. It says when Steam is not running. Tool kit 1.150.0.
  **Not tested on screen.**

## [0.116.1] - 2026-11-28

### Changed

- **Records copies keep each file once, compressed** (tool kit 1.149.1; the owner's choices by card, 28 Nov 2026: "Store-once",
  "Convert, checked first", "Compress them too"). A copy is now a small list beside one shared store, so 24 copies take about
  10 MB instead of 155 MB; the tool kit's `records restore` writes one out to look inside. The kit also keeps game recordings and
  heap dumps packed (539 MB to 125 MB) and copies only pictures and sounds out of zipped mod backups (195 MB to 4 MB). It needs
  Python 3.14, which the installer already ships. **Not tested on screen.**

## [0.116.0] - 2026-11-28

### Added

- **Slow pages open at once with their last reading** (the owner's speed round, 28 Nov 2026: "it's becoming quite a dire need";
  their card "Old at once, then fresh"). Tests, Mods, the Mod list and Home's settings count show what they found last time, say
  when, and read again behind it; buttons that change something wait for the fresh answer. Design and measurements:
  [docs/design-record.md](docs/design-record.md), "Speed".
- **Read the slow pages ahead** (Settings → Games, on by default; the owner's card "Yes, one at a time"). The page list's scan now
  reads those pages by itself, one at a time behind anything you ask, so they are fresh when opened; off, nothing slow runs by itself.

### Changed

- **Slow readings take turns** (the owner's card "Queue heavy work"): at most three at once, so a dozen no longer slow each other
  three to four times over; a bar says "Waiting for other readings to finish". Presses never wait.
- **A press no longer asks the tool kit for its manifest first** (the owner's card "Manifest kept in memory"): kept until the kit's
  files change, saving about half a second on most clicks.
- **Coming back to the window reads the Mods page again only when something changed** (the owner's card "Only if something
  changed"): the repository's last commit and changed files, or an installed mod's folder.
- **Tool kit 1.147.3**: the test list, the code map and the update reports read many times faster with the same answers (patch
  targets about 5 minutes to 21 s), and records leave the kept answers out. **Not tested on screen.**

## [0.115.0] - 2026-11-28

### Added

- **Help on pages through a program you log in to** (the owner's choices by card, 28 Nov 2026: "own program, tools off", for the
  cost of keys charged per use). Settings → AI services now lists three kinds, cheapest first: on this computer, programs you log
  in to (Claude Code, Codex, Gemini CLI: no key, nothing charged per question, using your own plan's limits), and services charged
  per use, marked as such. The Companion starts the program for each answer with its tools switched off, in an empty folder,
  without any key in its environment, and never sees its login; **Check the login and models** says whether it is logged in with
  your plan. The tool kit's reports still wait for Send this report each. How it works, and what is not yet verified (Codex's and
  Gemini CLI's own modes), is in [docs/ai.md](docs/ai.md), A4. **Not tested on screen, and no program has answered a real question
  yet.**

## [0.114.0] - 2026-11-28

### Added

- **Workshop updates waiting** (the owner's choice of 28 Nov 2026, the last piece of retiring RimSort). The Mod list's What's
  wrong now opens with the Workshop mods Steam has not brought up to date (a newer version waits, part downloaded, or subscribed but
  never downloaded), read from Steam's own record, and says when the game is running, since Steam usually fetches them once it
  closes. **Fetch them again** asks the running Steam client to download them now, refused while the game runs. From kit
  1.147.0's `mod-list updates`, now pinned. **Not tested on screen, and Fetch them again not yet against a real Steam client.**

## [0.113.0] - 2026-11-28

### Added

- **Start the game from the Mod list** (the owner's choice of 28 Nov 2026, "Save and start the game", as RimSort's Run game). Edit
  the list's bar has **Start RimWorld** beside Save: it asks Steam to start the game, as pressing Play in its library. With changes
  waiting it reads **Save and start RimWorld**, saves first, and starts nothing if the save is refused. Refused while the game
  already runs. From kit 1.146.0's `mod-list start`, now pinned. **Not tested on screen.**

### Changed

- **todds without RimSort** (kit 1.145.0): texture encoding finds todds on the PATH, then on its own in
  `%LOCALAPPDATA%\Programs\todds`, then in RimSort's install. Setup says which copy it found and where your own goes; the Guide's
  other programs page says how to keep one.

## [0.112.0] - 2026-11-28

### Added

- **The community lists and your rules, without RimSort** (the owner's choice of 28 Nov 2026, "Own data + your rules", the first
  piece of retiring RimSort). The Mod list's Sort view now ends with **Community lists**: the four lists the RimWorld community
  keeps on GitHub that the sorter and What's wrong read, whose copy is read (the Companion's or RimSort's, whichever is newer) and
  how old each is, with **Fetch them now**. Lists older than a week are fetched by themselves when the Mod list opens. Under your
  RimSort rules, **Bring them over** copies them into your own, with their notes, so they stay when RimSort goes. A new Going
  online switch, **Community lists** (raw.githubusercontent.com), on by default. From kit 1.144.0, now pinned. **Not tested on
  screen.**

### Changed

- **Workshop pages' words in Going online** now name What players say too (since 0.107.0 and 0.111.0).

## [0.111.0] - 2026-11-28

### Added

- **What players say about the game itself and each DLC** (the owner, 27 Nov 2026: "it'll just be reviews instead"). On the
  Mod list's Edit the list, the base game and each DLC in focus now have **What players say** too: Steam's reviews, how many
  recommend it all time and in the last 30 days, and for the game the newest reviews, those that do not recommend it first. A
  DLC shows its counts alone, since Steam keeps no written reviews on a DLC's page. Keyless, on your press, under **Workshop
  pages** in Going online, which now also names store.steampowered.com. From the kit's new `steam-reviews` (1.143.0), now pinned.
  **Not tested on screen.**

## [0.110.0] - 2026-11-28

### Added

- **Search everything with /, filter the page's list with Ctrl + F** (the owner's choice of 27 Nov 2026, "Both, one key each").
  Go to anything now also finds your mods (opening the Mod list's Edit the list with the mod chosen), each repository's recent
  commits (opening their code) and words anywhere in the Guide, and offers to **look up** anything typed like a definition's name.
  **Ctrl + F** puts the keyboard in the filter box of the page's long list: the Mod list, Reports, Changes, Tests, the Timeline,
  the Code map and the Guide, with new boxes on Reports, Changes, Tests and the Timeline that say how many are shown. One rule
  everywhere: every word typed appears. **Not tested on screen.**

## [0.109.0] - 2026-11-27

### Changed

- **Home in three tabs, with everything waiting on you in one list** (the owner, 27 Nov 2026: Home "is getting quite long", and
  the choice "Inbox + 2 tabs"). **Needs you** shows every note as one line with its button (a newer version, a missing program,
  settings to look at, the mod list, the save checks, a crash, decisions, picks, screen notes, records, publishing, room to clear),
  and says "Nothing needs you right now" when nothing does; its tab says how many wait. **Recent work** holds your games, the
  latest commits, what is unfinished, not released and open; **Repositories** holds the checks on GitHub, their code changed, safe
  copies, tool kit pins, claims and any repository that couldn't be read. Every note now draws with one shared row instead of a box
  of its own. The same for every game. **Not tested on screen.**

## [0.108.0] - 2026-11-27

### Changed

- **Edit the list, rebuilt with lessons from RimSort** (the owner, 27 Nov 2026: "the mod list page needs a total redo ... we
  are asking way too much of them", and the choice "Hold until Save"). Mods switched off on the left and on on the right, each
  with a filter; choose with a click, Ctrl + click or Shift + click; switch with Enter, a double-click or the buttons; move with
  Alt + the arrow keys, the buttons or by dragging. Each row says what its own files warn of as the list stands, and a panel shows
  the mod in focus. **Nothing is written until Save** (Ctrl + S), which writes the whole list at once after a backup, and refuses
  if the game or another manager changed the list meanwhile; Undo (Ctrl + Z) and Throw away changes touch only what is waiting.
  The carry mode, find-to-place and place numbers are gone. With tool kit 1.142.0. Checked on RimWorld and Project Zomboid lists.
  **Not tested on screen.**

## [0.107.2] - 2026-11-27

### Fixed

- **A full re-sort keeps your order wherever no rule decides** (the owner's choice of 27 Nov 2026, "Sort first", after a full
  re-sort left a game unable to make a map). It put such mods in order of their names: on the owner's RimSort-sorted list of 387
  it moved 135, ten UI Rethemed parts from about place 258 to 28. With tool kit 1.141.0, only rules and groups move a mod, and the
  same list re-sorts with none moved. The first step of the Mod list's redo. **Not tested in game.**

## [0.107.1] - 2026-11-27

### Fixed

- **Show in folder opens the folder, not Documents** (the owner's report of 27 Nov 2026: "it just takes you to the Documents
  folder, every time", since the earliest versions). A path with a space reached Explorer as one quoted `/select,` argument,
  which Explorer does not read, so it fell back to Documents; the path now has quotes of its own. On the Game files page (saves,
  screenshots) and for saved pictures. **Not tested on screen.**

## [0.107.0] - 2026-11-27

### Added

- **What players say, on the Mod list** (the owner's choice of 27 Nov 2026, "Workshop research on Mod list"). In Edit the list,
  a Workshop mod in focus has **What players say**: its last update, the newest comments that mention problems and the author's
  latest replies, read from its public Workshop page in a window over the list. It only reads, keyless, under **Workshop pages**
  in Going online, which now also names steamcommunity.com. Run on a RimWorld item (about a second); Project Zomboid's Workshop
  mods get the same button, not yet run. **Not tested on screen.**

## [0.106.0] - 2026-11-27

### Added

- **Look up one definition by name, on the Reports page** (the owner's choice of 27 Nov 2026, "Look up a Def page"). A new **Look
  up** tab (**Alt + 2**) takes a name such as C17_Globemaster and shows **Who defines it** (every mod and patch), **As written**
  (with its parents) or **As patched** (as the game reads it, and what the patches changed). It only reads. With tool kit 1.140.0,
  which also fixes **As patched** finding nothing unless a setting named the file. Checked on RimWorld and Phobos Ostranauts
  (its tools have no look-up, and the tab says so). **Not tested on screen.**

## [0.105.0] - 2026-11-27

### Added

- **Home notices after a crash, by itself** (the owner's choice of 27 Nov 2026, "Home notices by itself"). A note called **After
  a crash** names each program that crashed since you last looked, with **Why did it crash?** and **Got it**; and after Windows
  recorded an unexpected shutdown, it looks once, by itself, for files the shutdown left filled with zeros, and says what puts
  each right. It only reads. With tool kit 1.139.0. Checked on RimWorld and Phobos Ostranauts (the note is the same for every
  game). **Not tested on screen.**
- **Questions about this PC as a whole are on every game's Reports page** (the same day): **Why did this program crash?**, **Did
  a crash leave any files filled with zeros?** and **Did my PC shut down unexpectedly since the last look?**, from the kit's new
  `scope: machine`; Phobos Ostranauts, which had no reports here, now has these three. Other game-free reports stay
  off, since with no repository named they would read the wrong folder.

## [0.104.0] - 2026-11-27

### Added

- **I've read it, on a temporary patch an update touched** (the owner's choice of 27 Nov 2026, "Finish today's loop"). In Since
  you last played, each temporary patch the check asks you to read has **I've read it**: it leaves the list until its mod
  updates again, with **Undo** beside it. The mark is kept in the program's own folder (tool kit 1.137.0's `reviews`); nothing in
  the repository changes, and agent sessions' checks read it too.
- **The update check says when its own answer may be out of date** (the same choice). A line says when the tool kit that ran it
  is older than the one the repository uses, and when the file of every definition as patched was written before the moment
  compared with, with the repository's own words for writing it again. With tool kit 1.137.0. Checked on RimWorld and Phobos
  Ostranauts (no update check, told so as before; its marks list reads empty). **Not tested on screen.**

## [0.103.1] - 2026-11-27

### Changed

- **A temporary patch whose update was read stops asking to be read** (the owner, 27 Nov 2026: "mark the jet rows as
  reviewed"). The update check's temporary patches can now say their newest build was read (kit pin to 1.136.0): such a row is
  reviewed, so Since you last played no longer lists it among the patches an update touched.

## [0.103.0] - 2026-11-27

### Added

- **The Explorer browses with the game frozen** (the owner's choice of 27 Nov 2026). On a machine with no room for a snapshot,
  **Browse with the game frozen…** asks once, then reads each view with the game frozen: what is in memory and who it belongs to,
  any kind's first page, and the checks, about half a minute each. Nothing is held between views, so things cannot be opened in
  full or followed. Key **B**. With tool kit 1.135.0. Checked on RimWorld and Phobos Ostranauts (no look inside, told so as before).
  **Not tested on screen.**

## [0.102.1] - 2026-11-27

### Fixed

- **The update check reads what an earlier patch adds** (the owner's screenshot of 27 Nov 2026). Its XML part flagged
  phobos-rimworld's C-17 airdrop patch as finding nothing, though the same file adds the missing node first; the kit (pin
  1.132.0 to 1.133.1) now reads earlier patches' values, so **Check again** shows every patch found.

## [0.102.0] - 2026-11-27

### Added

- **The Explorer runs the checks with the game frozen** (the owner, 27 Nov 2026: "Build the freeze button for Companion's Run the
  checks"). When Windows has no room to copy the game for a snapshot (error 1450, as on the owner's machine: the game held 21.3 GB
  and Windows had 19.6 GB free), **Run the checks with the game frozen…** reads it in place instead, after its own confirmation
  card: the game stands still for the whole read (28.6 s on the owner's colony), two minutes at most, then runs on. The answer shows
  in the same checks view as a snapshot's; nothing is held afterwards, and any snapshot held is let go first. A snapshot refused
  with error 1450 now says why and points to it. Key **F**. With tool kit 1.132.0 (`look-check --freeze`), whose live checks also
  stop refusing a check file over its save checks. Checked on RimWorld and Phobos Ostranauts (no look inside, told so as before).
  **Not tested on screen.**

## [0.101.0] - 2026-11-26

### Added

- **The save checks run by themselves, and Home says when they find something** (the owner's choice of 26 Nov 2026, "#3").
  Each scan of the page list (on showing a game, on Look again, on coming back after five minutes) runs every report the tool kit
  marks as counting what waits on you; for RimWorld, the save checks on the newest save. Their count shows beside Reports and
  beside the report, and Home's note **The checks found something** opens it. On the owner's PG23 it found 6 jets saved with
  another jet mod's guns, saved before the fix that repairs them on load. Checked on RimWorld and Phobos Ostranauts (no such
  report, so no number). With tool kit 1.129.0, whose save checks can also note figures for the Tests page. **Not tested on
  screen.**

## [0.100.1] - 2026-11-26

### Fixed

- **The update check's answer always shows** (the owner's screen notes of 25 and 26 Nov 2026, on the Mods page). When one of our
  XML patch files had several patches naming a missing Def, the page stopped drawing and the bar stayed on "Checking our XML
  patches". Those patches now show as one line with how many there are, and an answer that cannot be drawn says so, with Check
  again. With tool kit 1.128.1, two checks at once no longer fail with "being used by another process". **Not tested on screen.**

### Changed

- **Five choices about the code viewer are the owner's now** (by card, 24 Nov 2026), each as it was built, so nothing in the
  program changes: a brought-in colour too faint to read is replaced, the four kinds of name keep one colour, the picture sits
  above the lines, a plain string that is a key's or a Def's name can be pressed, and so can a name of nothing here. They leave
  the Decisions page; `docs/code-reading.md` and the design record say whose they are.

- **The README is a front door, and the Guide is the manual** (the owner's docs rewrite, step 7, 24 Nov 2026). The README says
  what the program is, what it needs before the window opens, how to install it and its first steps, then "press F1"; its "Read
  this first" bullets moved into the Guide's entries for their pages, or were dropped where the Guide already said them.
- **The design record is a decision log** (the owner's docs rewrite, step 7, 24 Nov 2026). Each section keeps the request, the
  owner's choices, the agent's choices and the risk; its tables of how each part works moved to `docs/architecture.md`, "How each
  part works", and "Who chose what" points at the sections instead of stopping at 19 Nov.
- **Finished plans move to `docs/history/`** (the owner's docs rewrite, step 7, 24 Nov 2026): the mood report handoff and the
  shared code audit whole, and the built parts of the cross-links proposal, the debugging design (the probe and layer 1's plan)
  and the publishing plan. `cross-links.md` keeps the ids and each page's address keys; stale status lines are brought up to date.

## [0.100.0] - 2026-11-26

### Added

- **Something's off makes a GitHub report for anyone without agent sessions** (the release audit's C5; the owner's choices by
  card, 25 Nov 2026). Press **!**: the page is drawn with your home folder's name hidden, you add a few words, **Show the report**
  shows it whole (your words, the page, and the Companion's, the tool kit's and Windows' versions), and **Open on GitHub** saves
  the picture in your Pictures folder and opens the Companion's new-issue page in your browser, filled in, to read and submit
  yourself. The Companion sends nothing. Where agent sessions are at work, ! still makes a screen note. **Not tested on screen.**

## [0.99.0] - 2026-11-25

### Added

- **The Code map and the code viewer read TypeScript, Svelte and Rust, and join the window's asks to the host's commands** (the
  owner's answer on the Decisions page, "All three"; tool kit 1.128.0). The Companion's own code now shows on the Code map:
  functions, components (U) and Rust types (T), imports, and calls by name; and every window request is joined exactly to the
  Rust command that answers it (all 177 of the Companion's). Pressing a name in those files finds it by name. **Not tested on
  screen.**

## [0.98.0] - 2026-11-25

### Added

- **While a memory watch runs, Ctrl+Alt+M marks the moment from the game** (the owner's answer on the Decisions page, "Add a
  key that works in the game"), without leaving it: "Marked from the game", at that moment, with words to add on the Memory page
  afterwards. The key is the system's only while a watch runs, and can be changed in Settings (Look and keys: "Mark the moment
  from the game, while a watch runs"); one the game uses alone is refused. Tauri's global shortcut plugin 2.4.1 (MIT or
  Apache-2.0). **Not tested in game or on screen.**

## [0.97.0] - 2026-11-25

### Added

- **Make-up shows each mod's size as installed** (the owner's answer on the Decisions page, "Add it"; tool kit 1.127.0): what it
  takes in the game's Mods folder, encoded textures and all, beside its folder in the repository, for a repository whose
  installs.json says where its mods install. **Not tested on screen.**

### Changed

- **Choices for the owner to revise go in every repository's `config/decisions.json`**, a shared rule now (the owner's answer on
  the Decisions page, "Yes, every repository"; tool kit 1.126.0), so the Decisions page gathers every repository's. It was this
  program's own rule. Nothing changes on the page, which already read every repository on the games list.

## [0.96.0] - 2026-11-25

### Added

- **Picks: cards made for the same file are one pick, and picks already in the game settle by themselves** (the owner's four
  answers on the Decisions page, Picks round two; tool kit 1.125.0). A slot's cards show as one pick with every try of every
  card, marked "… cards, one file", and picking one answers them all. Reading the page settles any answered pick whose try is
  already the file in use, and says which. **None of these** with no words asks **What was wrong with them?** first, with quick
  reasons and **Skip**. Until phobos-rimworld's art tools give each card its file, every card is still its own pick. **Not tested
  on screen.**

## [0.95.0] - 2026-11-25

### Changed

- **Safe copies has a page of its own** (the owner's answer on the Decisions page, "A page of its own", and **Shift+B** by card,
  25 Nov 2026). Everything the card on Home did is there: each set's kind and state at every place, Copy now, Check the copies,
  Restore, Let go and the daily run. Home keeps one line, **Safe copies wait**, while a set has never been copied, has changed
  since its copy, or a copy isn't sent yet. **Not tested on screen.**

## [0.94.0] - 2026-11-25

### Changed

- **The page keys count along the page bar** (the owner's answer on the Decisions page, "Renumber them", and their layout by card,
  25 Nov 2026). **1** Home, **2** Mods, **3** Mod list, **4** Tests, **5** Logs, **6** Atlas, **7** Changes, **8** Timeline,
  **9** Code map; **S** Settings and **G** Reports. Memory (U), Game files (W), Explorer (V), Make-up (M), Decisions (D), About
  (I) and the Shift keys are as before. Keys you changed yourself in Settings stay as you set them. The Guide says the new keys.
  **Not tested on screen.**

## [0.93.0] - 2026-11-25

### Added

- **Your repositories offers three more starter files, each as a small form** (the owner's choice by card, 25 Nov 2026: "Yes,
  build forms"). `config/installs.json`: where your mods are, where backups go and the command that installs one, offered only
  for a game the tools can install mods for. `config/test-evidence.json`: your test list. `config/settings.json`: one setting your
  scripts read. Folders and files have **Choose…** beside them; **Show the file** shows it whole, and only then can it be ticked
  and written. The host checks every value and makes the file again itself. **Not tested on screen; nothing has been written
  into a real repository.**

## [0.92.0] - 2026-11-25

### Changed

- **Home names a missing .NET 10 runtime too, beside Steam** (the owner's choice by card, 25 Nov 2026: "Steam and .NET 10").
  Tool kit 1.124.0 marks it everyday. The owner also kept winget accepting its catalogue's agreements, and Setup only linking
  to the Chat page's switch. **Not tested on screen.**

### Added

- **On Linux, Setup can fetch git and .NET 10 from the distribution's own package manager** (the owner's choice by card,
  25 Nov 2026), once there is a Linux build: tool kit 1.124.0's commands run through `pkexec`, which asks for an
  administrator's yes in the system's own window, and the Companion lets `pkexec` start only `apt-get`, `dnf` or `pacman`.
  **No Linux command has been run.**

## [0.91.0] - 2026-11-25

### Added

- **Explorer: Run the checks on the snapshot held** (the owner's choice of 25 Nov 2026, of ways to automate an in-game test
  list). Every rule your repositories keep for the running game is asked of the snapshot you already hold, so the game is not paused
  again; the view shows how many ran, the faults and what is worth a look, then the tools' report. Key **C**. The request carries
  nothing from the window. RimWorld today (the only game whose tools look inside one); not yet run on the owner's game.
- **The Reports page offers the save checks** ("Is anything in my save in a state it should never be?"), through the tool kit's
  pin moving from 1.118.0 to 1.123.0, which also brings saved histories to the Tests page's evidence.

## [0.90.0] - 2026-11-25

### Added

- **Settings → Setup ends with "AI, if you want it": find a model or an agent already on this computer, and try it** (the
  owner's choice by card, 25 Nov 2026: an AI helper with "a 'try it' button that you press"). **Look for Ollama** or LM Studio
  says whether it is running and lists its models, and **Use** and a model's name chooses it for help on pages. Each chat agent
  says whether it is here; **Try** starts a found one for a moment, checks it answers (with its version and how it may ask you to
  sign in), and ends it, with no repository, commands or conversation. **Use it for chat** chooses it. **Not tested on screen;
  no agent has been tried on the owner's computer.**

## [0.89.0] - 2026-11-25

### Added

- **Settings → Setup lists your repositories, and can add the starter files the pages read** (the owner's choice by card,
  25 Nov 2026: "Starter files for a repository"). Each repository on the games list says whether it is kept with git and which it
  has: a changelog, the open-work list and, for agent sessions, the decisions file. **Add starter files…** shows each missing one
  whole; the ticked ones are written only where nothing is there, never over a file, and nothing is committed. **Not tested on
  screen; nothing has been written into a real repository.**

## [0.88.0] - 2026-11-25

### Added

- **A page that uses a missing program says so at its top, with a button to Settings → Setup** (the owner's choice by card,
  25 Nov 2026: "Say it on the page"). The Code map, Explorer, Memory, Game files, Mod list and Mods pages name what they use
  that isn't here and what for (the .NET 10 runtime or SDK, ilspycmd, Steam, a game's own program), instead of failing in a
  tool's words. Which page uses what is `config/setup-pages.json`. **Not tested on screen.**

## [0.87.0] - 2026-11-25

### Added

- **Settings has a Setup tab: every program the pages use, whether it is here, and a way to fetch a missing one** (the owner,
  25 Nov 2026, and their choices by card). git, the .NET 10 runtime and SDK, ilspycmd, Steam and each listed game's own programs,
  missing ones first, each with what uses it. **Fetch** shows the command whole (winget for git, .NET and Steam; .NET for
  ilspycmd) and runs it only on **Run it**, showing what it printed; a program is believed only once it is found, and Windows'
  search path is read again so it is found without a restart. **I don't need it** sets one aside. Home shows a line while an
  everyday page's program is missing, and the "git isn't installed" line has a button to fetch it. About's "Which other
  programs…" now opens this tab. Tool kit 1.118.0 says how each is fetched. **Not tested on screen; no fetch has been run.**

## [0.86.1] - 2026-11-25

### Fixed

- **Updates say "no version is published on GitHub yet" instead of a failure** (the owner's report of 25 Nov 2026, with a
  screenshot). While every release is still a draft, GitHub answers the updater "not found", which About showed as "could not
  fetch a valid release JSON". That is not a fault: nothing has been published to update to. A real fault, such as no network,
  still says why. **Not tested on screen.**

## [0.86.0] - 2026-11-25

### Added

- **The status bar shows what the computer is doing, and the Companion's part of it** (the owner, 25 Nov 2026, and their choices
  by card). CPU, memory, disk and network, read once a second, each with its value and a tiny graph of the last minute. Within
  each, the part taken by the Companion and every program it started (its reports, an agent and its commands) is drawn and named;
  network has none, since Windows can't say which program carried what. Hovering gives the details. Reading it costs about
  16 thousandths of a second a second on the owner's PC. A new Guide word, **System activity**. **Not tested on screen.**

## [0.85.1] - 2026-11-25

### Changed

- **The Companion carries the owner's public update key**, from their one-time setup the same day, so this is the first version
  built as a draft release on GitHub and the first that updates itself. 0.85.0 is installed by hand once, then every version
  the owner publishes arrives by itself. **Not tested on screen.**

## [0.85.0] - 2026-11-25

### Added

- **The Companion updates itself from GitHub** (the owner's choice of O1, 25 Nov 2026, and "I think we should integrate an
  auto-updater"; `docs/releases.md`). Once each time it starts it asks for the latest published release, fetches a newer version
  in the background, checks it against the owner's update key, and installs it when you close the Companion; **Install now** on
  About does it at once. Home says when one is ready. **Updates** has its own switch in Settings → Going online, on by default.
  **Waits on the owner's one-time setup** of the update key, and says so on About until then. **Not tested on screen.**
- **Each version tag builds a draft release on GitHub**: GitHub's Windows machine builds the same installer, signed for the
  updater, with the version's changelog section as its notes. Nothing reaches anyone until the owner presses Publish.

## [0.84.0] - 2026-11-25

### Added

- **An agent on the Chat page may run commands, sorted by what they do** (the owner's question of 25 Nov 2026, "There should be
  an automatic mode, perhaps? And for extra dangerous commands, we still refer to a query towards the user?", and their choices
  by card; `docs/ai.md`, "Commands"). Settings → AI, **Commands it runs**: Refused, **Ask every time** (where it starts), or
  Automatic, where a command that only reads, runs the tests or asks the tool kit's reports that read runs by itself. Anything
  else is shown whole on a card with what it does, and **Look twice** where it can delete or throw work away, to **Run it**, say
  **Not this**, or **Allow for this chat**. The agent's own permission questions that name a command are sorted the same way.
  What agents never do here (force-pushing, rewriting history, skipping checks, touching saves, Steam uploads, credentials,
  anything outside the repository) is refused in every mode, even with a yes. The sorting reads a command's words; it is not a
  sandbox. **Not tested on screen, nor with a real agent.**

### Changed

- **The decision `chat-commands` is answered**, and leaves the Decisions page.

## [0.83.1] - 2026-11-25

### Fixed

- **A commit's calls and rings are drawn at the page's own size, each name inside its picture** (the owner's report of
  25 Nov 2026, with a screenshot). On a wide window the calls under How it connects were stretched to fill it, nearly twice as
  large, a long method name spilled out of both sides of its box and long calls ran off the picture's edge. Each picture is now
  sized from its text, measured in the page's own font: the box as wide as the method's name (a very long one drops its
  parameters, the whole name shown on hover and above), the picture as wide as its longest call, scrolling sideways when wider
  than the viewer. A ring is widened until every step's name fits, and only ever shrinks, on a narrow window. Fit and the zoom
  buttons belong to the picture above, not these. **Not tested on screen.**

## [0.83.0] - 2026-11-24

### Added

- **Jumps between a game's data files and its code** (the owner's go, 24 Nov 2026: "go ahead with Step #7";
  `docs/code-reading.md`, step 7). In the code viewer a translation key in code opens its English line, a class, a Def or a
  parent in a data file opens what it names, a DefOf field says the Def it stands for, and a translation file's keys lead to the
  code that asks for them; translation keys and data objects are things on the Code map. The names are read by the tool kit's
  rules for RimWorld and Ostranauts, each counted on real mods before it was kept; a card says which rule found a name, and when
  nothing in the repository has it. A new Guide word, **Rule (for names between data and code)**. **Not tested on screen.**

### Changed

- **Every question about how code connects names the game**, so the Code map and the code viewer show the same things; a game
  with no rules is read as before. The tool kit pin moves to v1.117.0.

### Fixed

- **A tall name card no longer covers the code it is about.** The card keeps to half the height of its pane and scrolls within
  itself; in a narrow window, or with a declaration's lines open, it used to hide every name beneath it.

## [0.82.0] - 2026-11-24

### Added

- **What a commit did to its calls, and the rings of calls it made or cut** (the owner's go, 24 Nov 2026: "proceed with steps 5
  and 6"; `docs/code-reading.md`, step 6). Under the code viewer's How it connects picture, for a commit that changed C#: a ring
  of calls the commit **cut** is drawn dashed and one it **made** solid, each said in words round from the method it changed; and
  the calls of what is in the middle of the picture, **gone**, **new** and **kept**, with **Before**, **After** and **The change**,
  **moved to** where calls left one method whole for another, and **through base** and the assembly of a call that leaves our
  code. Pressing one of our calls puts it in the middle. A ring through the game's own code is seen by reading the game's methods
  a change hands on to, from its install, as files. On phobos-rimworld's stove-bills fix the kit finds the one ring cut, the loop
  behind the crashes of 23 Nov 2026. A new Guide word, **Ring of calls**. **Not tested on screen.**

### Changed

- **The kit pin moves from v1.115.0 to v1.116.0**, for `connections calls`.

## [0.81.0] - 2026-11-24

### Added

- **Names to follow in Lua, Python and XML, found by name** (the owner's go, 24 Nov 2026: "proceed with steps 5 and 6";
  `docs/code-reading.md`, step 5). In the code viewer, a word in a Lua, Python or XML file that names one of the repository's
  things (a function, a class, a Def, a C# class a Def names) can be pressed as in C#: the card says **Found by name**, and when
  the name may stand for several things it lists them to choose from, each with its file and line; the one chosen drives **Go to
  its declaration** and **How … connects**. Comments and strings are never read as names, and in XML only element text and
  attribute values. The kit's reading checked on phobos-rimworld (a Def file, a Python script) and Project Zomboid's PhobosLib (a
  Lua file). **Not tested on screen.**

### Changed

- **The kit pin moves from v1.114.0 to v1.115.0**, for `connections names` reading Lua, Python and XML by name.

## [0.80.0] - 2026-11-24

### Added

- **A choice of how a mod whose only changes are its docs is shown** (the owner's screen notes of 24 Nov 2026, Issues #1 and #2:
  every mod said "The repository has more" only because its README was slimmed; the owner's choice: a setting, as before by
  default). On Mods, Installed and backups, at the top: **Show as an update** (the default; nothing changes) or **Show quietly**,
  where such a mod's card says "Only its docs differ; nothing in play changes" and Before you play notes it instead of asking to
  install it. A mod counts only when every file that would change is a doc (the kit's new `docs` kind: Markdown, a README,
  changelog or licence), no build waits and the installed copy holds no entry the repository lacks. Kept in the window's own
  storage, as the theme is. Guide: "Choose how a change only to a mod's docs is shown". **Not tested on screen.**

### Fixed

- **Settings to look at no longer looks finished while it reads again** (the owner's screen note of 24 Nov 2026, Issue #3: Home
  counted three new settings, the Mods page showed two). The list kept from last time shows at once, as before, but now says in
  plain words that it may lack settings added since, with the read's bar, until the read brings the rest. **Not tested on
  screen.**

### Dependencies

- **Kit pin v1.112.0 to v1.114.0** (the `docs` kind of changed file; 1.113's docs releases change no command).

## [0.79.0] - 2026-11-24

### Added

- **Names to follow in C# code** (the owner's choice by card, 24 Nov 2026: "Roslyn for C#, by name elsewhere";
  `docs/code-reading.md`, step 4). In the code viewer, every name in a C# file becomes something to press, once the kit's names
  reader has read the file with Roslyn (a few seconds; the code shows at once, and a line says the names are being read). Press a
  name and a card says what it is (a class, a method, a field, a parameter…), its signature, where it is declared (a file and
  line of this repository, or the game's or another mod's assembly), and how often the lines shown name it, each use ringed.
  **Go to its declaration** moves to its line when the change shows it, or opens its lines on the card; **How … connects** opens
  its picture; **Read their code** opens the game's or another mod's code for it. With a name chosen, **←** and **→** move along
  the names, **↑** and **↓** between lines, **Enter** (or **F12**, as in VS Code) goes to its declaration, and **Escape** lets it go;
  **Step through the names** starts from the keyboard. The file is read as it stood at the commit; a removed line's names are not
  read. Other languages are not read this way yet (step 5). The kit's reader checked on phobos-rimworld (`FieldKitchen.cs`: 350
  names, 0 errors) and phobos-ostranauts (`StoryPack.cs`: 2,897 names, 0 errors). **Not tested on screen**, and not yet run
  through the window with the real reader.

## [0.78.0] - 2026-11-24

### Added

- **Lines and pictures lit together in the code viewer** (the owner's choice by card, 24 Nov 2026: "Lines and boxes lit
  together"; `docs/code-reading.md`, step 3). Above a file's lines, a button for each method, class or Def the commit changed in
  that file: press one and its lines are lit, with an accent bar at their end and their numbers in the accent; press again to put
  them out. **How … connects** then opens its picture with its lines in the commit beneath, picture first (the lean of your open
  decision `code-change-layout`). Putting something else in the middle of the picture chooses it, and its lines follow; one the
  commit did not change says so. Both views share one reading of what the commit changed. **Not tested on screen.**
- **The code as it was** (**Shift + N**), a fourth way to read a change beside What changed, The code as it now stands and How
  it connects: the lines as they stood before the commit, with their old numbers.

### Changed

- **The kit pin moves from v1.110.0 to v1.112.0**: `connections names` (1.111.0), which step 4 uses, and `connections changed`
  saying where each changed thing stood at that commit (1.112.0), which lights its lines.

## [0.77.0] - 2026-11-24

### Added

- **Bring in a VS Code theme's code colours** (the owner's choice by card, 24 Nov 2026: "Switch, plus bring in a theme";
  `docs/code-reading.md`, step 2). Settings → Appearance has **Code colours**: **Find VS Code's themes on this computer** lists
  the colour themes VS Code (and VS Code Insiders, VSCodium and Cursor) has installed, its own and its extensions', each with
  **Bring in**; **Bring in a VS Code theme file…** takes any other. A theme that builds on another, as Dark Modern builds on Dark+,
  is read with it, but only from its own folder. Code then takes that theme's colours everywhere code is shown, and **This theme's
  own** goes back. A sample of code shows the colours in use. **A colour that can't be read on your theme's background, or on
  removed and added lines, takes your theme's own colour for that kind of code, and the panel says how many did**: the lean of
  your open decision `code-colours-contrast`. Read by hand from VS Code's own themes on this PC: Dark Modern 65 rules (26 swapped
  on House D'thorga, nearly all Dark+'s blue, which falls short on a removed line by 0.01), Dark 2026 118 (32), Light Modern 64
  (61, as a light theme on a dark background). **Not tested on screen.**

### Changed

- **companion-core 0.22.0**: `code_colours` reads a VS Code theme (comments and trailing commas allowed, colours `#RGB` to
  `#RRGGBBAA`, see-through parts drawn solid and said so), keeps sets, checks them again when read back, makes them readable on
  the theme in use, and finds VS Code's installed themes with the labels VS Code shows.

## [0.76.1] - 2026-11-24

### Fixed

- **Your words on a pick are no longer lost** (the owner, 24 Nov 2026: of three comments on the Picks page, one never arrived). The
  keys that pick a try (**Ctrl + Enter**) and say none of these (**Shift + N**) sent an empty comment, and moving to another pick
  emptied the box. Your words now stay with each pick until it is kept, and go with it whichever way you pick.
- **The Picks page shows the words you kept**: the line at the top repeats them, and the list shows them beside each answered pick,
  read back from where they are kept. **Not tested on screen.**

## [0.76.0] - 2026-11-24

### Changed

- **Code is coloured as VS Code colours it** (the owner, 24 Nov 2026: "more inline with that of VS Code"; `docs/code-reading.md`,
  step 1). The code viewer and Their code read code with VS Code's own grammars, through Shiki, so keywords, flow words (`if`,
  `return`), types, methods, variables, constants, strings, numbers, comments and tags each take their own colour, where before
  five colours covered everything. House D'thorga uses VS Code's Dark+ colours, with keywords, tags and comments a shade lighter
  so they read on removed lines. Svelte files have their own grammar now. The reading runs off the window's thread, so a long file
  never stalls it; plain text still shows first. Checked on real files from phobos-rimworld (C#, XML), phobos-ostranauts (C#,
  JSON), Project Zomboid's PhobosLib and Chemistry Pathways (Lua), phobos-modkit (Python) and the Companion (Svelte, Rust,
  TypeScript, TOML, Markdown). **Not tested on screen.**
- **Every theme has twelve code colours** (keywords, flow words, types, methods, variables, constants, strings, numbers, comments,
  tags, operators and the rest), checked to read on the background and on removed and added lines. **A theme of yours made before
  keeps working**: without code colours it takes the ones code had before. Make your own has a **Code** group, and its preview
  shows a few lines of code, a removed and an added line among them.
- **companion-core 0.21.0**: `themes` gives the code colours (`CODE_ROLES`, `CODE_FROM`) and checks them.

### Removed

- **highlight.js**, replaced by Shiki 4.6.0 (MIT), which needs no WebAssembly (`THIRD_PARTY_NOTICES.md`).

## [0.75.0] - 2026-11-23

### Added

- **On the Chat page, an agent may change a file through the Companion, with your yes on each change** (the owner, 23 Nov 2026:
  "go ahead with slice 5"; `docs/ai.md`, A3). When the agent asks, a card shows the file and the change line by line, lines
  marked **+** added and **−** removed, the unchanged ones folded away; nothing is written until you press **Make this change**,
  and **Don't** tells the agent you said no. Only inside the repository it was started in, never inside `.git`, at most 2 MB, and
  checked again at the moment of writing; **Stop** declines every change still waiting. Running a command through the Companion
  stays refused: a question for you on the Decisions page (`chat-commands`). **Not yet tried with a real agent, and not tested on
  screen.**

### Changed

- **companion-core 0.20.0**: `acp` offers writing text files (`fs.writeTextFile`), each held until the person answers, with
  `write_target` checking where it would go. The Chat page's words and the Guide say what an agent may now do through it.

## [0.74.0] - 2026-11-23

### Added

- **The Chat page: talk to a whole agent while it works in one of your repositories** (the owner, 23 Nov 2026: "go ahead with
  A3"; `docs/ai.md`, A3). Claude, Codex, Gemini CLI, GitHub Copilot or Goose, installed and logged in with its own program, runs
  in the repository you choose, through the Agent Client Protocol. Before a first start the page says plainly that the agent is
  its own program and may change files by itself; through the Companion it may only read files in that repository (each one
  listed) and ask your permission, on cards with its own choices and **Neither**. Any change or command it asks the Companion to
  make is refused, and the page says so. It sees the tool kit's reports that read. **Stop** stops its turn; **End**, leaving the
  page or closing the program ends it with everything it started. Guide: "Chat" and "Chat with an agent in a repository".
  **None of the agents is on this computer yet, so no real agent has been started, and nothing is tested on screen.**
- **Settings → AI: Chat with an agent, Off until you turn it on**, and the agent it starts, each saying whether it is on this
  computer and where to get it. Off hides the page and ends any agent running. The Companion never installs an agent.

### Changed

- **One list of hidden pages** (`src/lib/navigation/hidden.svelte.ts`): the page list, Go to anything and the page keys now hide
  the pages for agent sessions and the Chat page from one function, rather than each checking on its own.
- **companion-core 0.19.0** gains `acp` (the protocol's client side, tested against a stand-in agent) and `process::own_group`,
  so ending a process ends everything it started on Linux and macOS too (written, not yet built there).

## [0.73.0] - 2026-11-23

### Added

- **The AI may ask the tool kit's reports while it answers** (the owner, 23 Nov 2026: "go ahead with the kit's tools for the
  model"; `docs/ai.md`, slice 3b). Explain this fault, Summarise this version and What does this mean for my mods? may now look
  further: the AI may ask the tool kit's read-only reports, at most six a question, through the same three tools and checks the
  kit's MCP server gives AI programs (only reports that read, repositories by name, no paths, home folders as `~`). **With a model
  on this computer** each report runs and is listed under **It asked the tool kit**. **With an online service each report runs
  on your computer first and waits on the card, shown whole, for Send this report or Don't send**, so nothing leaves the computer
  you have not seen. A model that cannot take tools answers without them, and the card says so. **Not yet tried with a real
  model, and not yet tested on screen.**
- **Settings → AI services: Let the AI ask the tool kit's reports, On or Off.** On by default; Off, the AI answers only from what
  it is sent. Kept in `ai.json` with the other AI choices.

### Changed

- **The kit pin moves from v1.109.0 to v1.110.0**, for `mcp tools` and `mcp call`, which answer one tool call at a time behind
  the MCP server's own checks. Nothing else the Companion runs changed.
- **The rule on the model's tools changes**: from "the model is given no tools" to "its only tools are the kit's three read-only
  ones, and an online model's reports wait for the person's yes". AGENTS.md, the architecture page and the Guide's AI entries say
  so.

## [0.72.0] - 2026-11-23

### Added

- **Summarise this version, on each version of the Changes page** (the owner, 23 Nov 2026: "You can proceed with the others";
  `docs/ai.md`, A2). Puts a version in plain words: what a player would notice, what they must do, and what the changelog says is
  not yet tested. The host builds the question from the changelogs it last read, by repository, changelog and version, and shows
  it whole before **Send**. **Not yet tested on screen, and no real question sent yet.**
- **What does this mean for my mods?, under a finished update check on the Mods page.** Puts the check (Check what they mean for
  ours) in plain words, most urgent first, with a next step for each problem. Offered only after a check this run made; the host
  sends that check's report as plain text. **Not yet tested on screen, and no real question sent yet.**

### Changed

- **The three AI buttons share one card**, so Explain this fault, Summarise this version and What does this mean for my mods? look
  and behave the same: what would be sent and where first, then **Send** or **Cancel**, then the answer as text with its tokens.
  The card's words now read for any page ("What is sent, from the page as last read", **Ask again**). Each button keeps its own
  instruction file in `prompts/`. The Guide's Changes, update and AI entries name the new buttons.

## [0.71.0] - 2026-11-23

### Added

- **Explain this fault: the Logs page asks an AI you chose what a fault means** (the owner, 23 Nov 2026: "go ahead with A2";
  `docs/ai.md`, A2). Open a fault and press **Explain this fault**: a card shows where it would go (the service and model), the
  instruction and the fault itself, word for word, and only **Send** sends it. The answer appears as it comes, as plain text,
  with the tokens the service counted and a reminder that an AI's answer can be wrong. The host builds the question from the fault
  it last read, by its id, so the window never adds words; the model is given no tools. The button shows only once a service and
  its model are ready. Guide: "Have a fault in the log explained". **Not yet tested on screen, and no real question sent yet.**
- **Settings → AI services: choose the AI, its model, its key and the answer length.** Ollama and LM Studio on this computer
  (free, nothing leaves it), or Claude, OpenAI and Gemini online with your own key. **Read the models** lists a service's own
  models; **Keep this key** puts a key in the system's own key store (Windows Credential Manager here) and it is never shown again;
  **Forget this key** removes it; a key in the service's environment variable is used first. **Short**, **Medium** or **Long**
  answers; **This month** counts answers and tokens. Guide: "Choose the AI that explains things". The services are data
  (`config/ai-services.json`), checked by the host. Checked against your running Ollama, whose 18 models it listed.
- **Going online gains a sixth kind, AI services, which starts off**, the only kind that does: it sends text you chose, with your
  key. A model on this computer is not going online and works either way.

### Changed

- **Two of the program's rules change, on the owner's answers of 23 Nov 2026**: it holds no credentials but keys for AI services
  the person adds, kept in the system's key store and never in a file (Steam passwords stay never held); and nothing is sent
  about the person by itself, except what they were shown and chose to send to an AI service. AGENTS.md, the architecture page,
  the release audit's privacy line and the Going online entry say so.
- **companion-core 0.17.0** carries the AI services (`ai`, `ai_client`, `ai_keys`) with two new libraries, `ureq` and
  `keyring-core` with a store for each system (`THIRD_PARTY_NOTICES.md`). The Linux and macOS stores are written but not yet built.

## [0.70.0] - 2026-11-23

### Added

- **Settings → AI: the lines that let an AI program ask the tool kit's reports** (the owner, 23 Nov 2026: AI "directly into
  Companion", all three parts of `docs/ai.md` chosen, and "go with your leans on all four and start building"). A new **AI** tab
  holds **AI programs**: the lines to paste into Claude Desktop, LM Studio, Gemini CLI and others, and Claude Code's one command,
  each with a Copy button. The AI program then starts the kit's MCP server by itself (phobos-modkit 1.109.0, `mcp serve`), which
  runs only the kit's reports that read, names repositories only from the games list, and shows home folders as `~`. The panel
  only reads; nothing here goes online. Guide: a new How do I…? entry, "Let an AI program ask the tool kit's reports", and the
  Settings entry names the eighth tab. Checked by tests and one real run of the server; **not yet tested on screen, and not yet
  tried from any AI program.**

### Changed

- **The kit pin moves from v1.105.1 to v1.109.0**, for `mcp` (1.109.0). It also brings each option's `metavar` and help text in
  the manifest (1.106.0), doc-tables (1.107.0, 1.108.0), the kit's architecture and library docs (1.108.1), and rimworld-perf's
  manifest naming only the reports that attach to the game as `runs` (1.107.0). The five the Memory page runs keep the effects
  it checks (watch `runs`, watch-status and watch-report `reads`, watch-stop and watch-mark `writes`), and the Explorer's
  look-serve stays `runs`.
- **The AI design record takes the owner's four answers**: keys for AI services only, kept in the system's key store; text
  shown first and sent on a press; a small MCP server of our own; and a chat agent changing nothing through the Companion at
  first. The four leave the Decisions page.
- **AGENTS.md names everything the program writes**, as the architecture page found it (the owner, 23 Nov 2026: "fix those
  AGENTS gaps too"): the Looked at marks, the Workshop uploads switch, Save a picture, First steps' new games list and the
  daily safe copies' scheduled task join the list; the five kinds of going online are named; the two commands sent raw bytes
  are the stated exception to one-line commands; and a test now holds the rule that only a desktopClient.ts imports Tauri.
- **The kit pin moves from v1.102.0 to v1.105.1, and the shared rules it brings replace this repository's copies** (the owner's
  docs rewrite, step 2, 23 Nov 2026: "Move all 12 now"). AGENTS.md drops what the kit's every-session, brand and changelog rules
  now say; publishing.md points to the kit's own publishing guide for how the kit publishes, and debugging.md to its heap reader
  guide, so each is explained in one place. The kit also brings steam-publish's build output on standard error (1.105.1).
- **The architecture page explains the codebase in one place** (the owner's docs rewrite, step 4, 23 Nov 2026):
  `docs/architecture.md`, written fresh from the code, traces a press from the window through the host to the kit, with one
  table of where every piece of state lives, the security gates, the tests and a checklist for adding a page. AGENTS.md keeps
  every rule, one bullet a page, and points there for how each works; the design record's "How it is built" points there too.

### Fixed

- **The README and the Guide describe the window as it is now** (the owner's docs rewrite, step 1, 23 Nov 2026). The README
  opens with F1 and the Guide, names the pages the 1 to 9 keys really open, has the page list down the left in place of the page
  bar, lists everything the program writes (picks and decisions, the Mod list, the Publish page) and says plainly what it deletes
  on Clean up; the Guide's Settings entry says seven tabs, not six. The design record's opening and its Limits no longer say
  nothing has been judged on screen or that it needs Python on the PATH.

## [0.69.2] - 2026-11-23

Two fixes from the owner's screen notes of 23 Nov 2026. Not yet tested on screen.

### Fixed

- **The Mods page's Textures tab can encode, as Before you play can.** It listed the mods whose textures want encoding but had no
  button, so the press was found only on the other tab ("How come I cannot encode the textures?"). **Encode their textures**
  now sits under the list, asks first, and waits while the game runs, as the one on Before you play does.
- **The Picks page lets go of the last "Kept" line when you open another pick yourself.** It went on saying "Kept: Try 83 for
  n11-window" while n11-suppression was open, which read as the wrong name tied to that sound. Every pick had been kept for its
  own name, and the sounds made from them were the right ones. The move to the next waiting pick after a press still shows
  the line, as it says what that press did.

## [0.69.1] - 2026-11-23

A fix from the owner's report of 23 Nov 2026. Not yet tested on screen.

### Fixed

- **Save a picture works on the Picks page.** It failed with "The picture could not be made: [object Event]": the tries are shown
  from addresses held in the window's memory, and the installed program's security policy let the window show them but not read
  them back, which drawing a picture does. The policy now lets it read them.
- **A picture on a page that cannot be read leaves a crossed grey box in the saved picture**, rather than failing the whole
  picture, and a failure that does happen says so in words, never as "[object Event]".
- **The browser checks can run a page under the installed program's security policy** (`useInstalledPolicy`), as they never had:
  the Picks page's picture is checked that way, with its tries readable and with them refused.

## [0.69.0] - 2026-11-23

A Publish page for the Steam Workshop, for any game. Kit pin v1.96.0 to v1.102.0.

### Added

- **Publish** (the owner, 23 Nov 2026: Ostranauts' publishing scripts brought over "in a visual way for the user to modify and
  upload their mods easily", "genericized as far as is possible"; the owner's choices on question cards: both senders chosen per
  upload, editing in the Companion, Workshop uploads starting on; `docs/publishing.md`). For every repository of the game that keeps
  a Workshop catalogue (`config/workshop-publishing.json`): a card per mod, dependencies first, with its item or **Not on Steam
  yet**, the version here against the one on Steam, its visibility, what holds it back and its one next step. The mod's own view
  has four tabs: **Workshop page** (the page's BBCode beside Steam's look, a byte counter against the budget, and every problem
  the tools find a moment after typing stops; **Save the page** writes the file only when it has none), **Change note** (exactly
  what Steam will get), **On Steam** (item, visibility, tags, Required items, cover, hold, what is still to do on Steam) and
  **Uploads** (each receipt). Keys: **Shift + W** opens it; **J** and **K** step through the mods.
- **Prepare** (**E**) writes the mod's release notes and stages a checked candidate, building it first unless **Build first** is
  unpressed; nothing reaches Steam.
- **Upload privately**, **Send the update** (**Shift + U**), **Make public** (**Shift + M**) and **Update all waiting**
  (**Shift + A**), each only after a yes; **making an item public asks twice**, the second naming everyone. The host runs them only
  while the kit's manifest calls them `owner-press` and the Workshop uploads setting is on. **How uploads reach Steam**: **The
  Steam client** (signed in, no password; sets tags and Required items) or **SteamCMD** in a window of its own, where you type your
  login. **Nothing has been sent to Steam from the Companion yet.**
- **Read Steam back** (**B**) reads each item from Steam's public pages, without an account, and marks its version Released in
  the changelog; **Open in Steam** (**O**) opens the item.
- **Workshop uploads**, a new setting on **Settings**, on the new **Publishing** tab: **On** (the default) or **Off**. Off hides
  Upload, Make public and Update all waiting, and the host refuses an upload; reading, editing pages and preparing stay.
- **Workshop pages**, a new kind under **Settings**, **Going online**: Read Steam back's call to Steam's public API. On by
  default, as every kind is.
- **Home says when Workshop updates wait**, read at most every half hour, with **Go to Publish**.
- **Guide**: the Publish page, and Put a mod on the Steam Workshop, or update one.

### Changed

- **The core can hand a tool text on its standard input** (`kit::run_with_input`), so a page's text never travels as an
  argument, and **checks a report is the owner's to press** (`kit::allowed_on_press`) before the program runs one.

Checked on two games' repositories, read only: the tools' `steam-publish status` at the new pin reads phobos-rimworld (8 mods,
every one held) and phobos-ostranauts (10 items already on the Workshop, 4 held). The page was checked in the browser against a
stand-in host. Not yet tested on screen, and nothing has been sent to Steam from it.

## [0.68.1] - 2026-11-23

### Fixed

- **A press on one sound no longer shows on every other** (the owner, 23 Nov 2026: picking one choice for a sound "picks all
  other of those same choices for ALL OTHER sounds too"). The sound panel's **Choose this one** said only which side the **Y** key
  plays, but the panel stays on screen from sound to sound and kept that side, so every later sound showed the same side
  "Chosen". Each new sound, try, file or screenshot now starts with **Y** on the after side: on Picks, the try in focus. Nothing
  was ever kept by that button: picks are kept only by **Pick Try …** and **None of these**, and the answers already kept were
  each their own.
- **The button no longer sounds like a pick**: **Have Y play this one**, and **Y plays this one** once pressed; the line above the
  players and the Z and Y shortcuts in Settings say "which one Y plays" too.
- **A band made with Play the band … alone is let go when the sound changes**, so it no longer plays under the next sound's name;
  one still being made when the sound changes is thrown away.
- **Guide**: Pick a picture or a sound and Compare a changed picture or sound say what Y and Z do, and that each sound starts
  again.

Not yet tested on screen.

## [0.68.0] - 2026-11-23

Backups kept as zips, and Save a picture takes the whole window. Kit pin v1.95.0 to v1.96.0.

### Changed

- **Each mod backup is one zip file** (the owner's choice of 23 Nov 2026, "One zip per backup"): **Back up the installed copy**
  writes one, checked file for file, and **Go back to this** unpacks it. Backups made before stay folders until **the next install
  or go-back packs them**, each checked first; its report says how much space that saved. On the owner's RimWorld backups that is
  4,254 MB as folders against about 855 MB as zips; the largest, 735 MB, became 95 MB in 7 seconds. Compare still shows a changed
  picture from a zipped backup, and Remove repeated backups finds repeats among zips and folders alike.
- **Guide**: the Backup entry says backups are zips, and when older ones are packed.
- **Save a picture takes the whole window** (the owner's choice of 23 Nov 2026): the bar on top, the page list and the details
  beside the page, as well as the page with its scrolled parts. Until now it drew only the page, which left out the pages' numbers
  and the game looked at. **Guide**: Save a picture of a page says so.

Not yet tested on screen.

## [0.67.0] - 2026-11-23

Scans in the background, for the page list's numbers (the owner, 23 Nov 2026: "a scan after updating to see if a sort is needed
and then ... some sort of sign/figure next to Mod List", with every other scan chosen by card).

### Added

- **A number beside Mod list**: the problems and warnings its check finds (a mod missing, listed twice, needing another, clashing,
  in the wrong order) plus how many mods a sort would move. No number means the list is sound and sorted.
- **A number beside Logs**: new errors the game's first run showed after your last change to the mod list.
- **Mods counts more**: what Before you play lists as to do (a build, changes not installed, textures to encode) and updates since
  you last played that changed a method your mods patch, added to the settings to look at.
- **A mark beside About** when a newer version of the Companion waits in its repository.
- **The scans run by themselves, and only read**: when the Companion starts, for each game you look at, on **Look again**, and when
  you come back to its window once the last scan is five minutes old, which is when an update may have arrived. A number already
  shown stays until its new answer arrives. On the owner's list the mod list check takes about 4 seconds and the sort preview
  about 2.
- **Guide**: Home's entry says what each number counts and when the scans run.

Not yet tested on screen.

## [0.66.1] - 2026-11-23

### Fixed

- **A tab's key stays on one line.** "Alt + 1" beside a tab's name broke after the plus, dropping the number beneath it (the
  owner's picture of the Mods page, 23 Nov 2026). The keys beside the pages on the left hold to one line the same way.

## [0.66.0] - 2026-11-23

A tidier window (the owner's choices of 23 Nov 2026, made on a mock-up first): the pages down the left, and Settings, Mods and
About in tabs. Kit pin v1.94.0 to v1.95.0.

### Changed

- **The pages are a list down the left side**, in place of the bar across the top that wrapped onto several lines: still grouped
  as Play, Code and Tools, each with its key beside it. **A number beside a page says how many things there wait on you**:
  decisions and picks to answer (while features for agent sessions show), test rows seen working that nobody has judged, and mod
  settings to look at. No number means nothing waits. Its rows are 40 px, so every page shows without scrolling.
- **One bar on top** where there were two: the brand, **the game you are looking at**, which opens your games with when you last
  worked on each, and Back, Forward, Go to anything and the rest. **[** and **]** still step through the games.
- **Settings is in six tabs**: Look and keys, Games, Folders and files, Going online, Backups and space, and Agent sessions.
  **Folders and files lists each setting on one line**, with its short name, its value and where the value comes from; press a
  line to open it. Buttons above choose every setting, those for every game, one game's, or **Needs you** (naming something not on
  this PC), and the tab says how many need you.
- **Mods is in three tabs**: Before you play (with Since you last played and Settings to look at), Installed and backups, and
  Textures. Before you play says how many things are to do; Textures how many mods want encoding.
- **About is in four tabs**: This version (marked when a newer one waits), Where it lives, What it asks the internet, and Built with.
- **Every tab is a place of its own**: a step of the trail, so Back returns to the tab you left, with its own address, and listed in
  Go to anything ("Settings › Folders and files"). Links that led to a part of these pages before (Home's notes, the Guide's Take
  me there) open its tab. Go to anything names each setting by its short name.

### Added

- **Keys for tabs**: **;** and **'** step to the tab before or after, and **Alt + 1** to **Alt + 9** jump to a tab, on any page with
  tabs. Each can be changed in Settings, on Look and keys.
- **Your games, on Home**: every game with when you last worked on it, and **Look at this** to switch.
- **Guide**: Home's entry explains the page list, the counts and the picker; Settings, Mods and About describe their tabs and keys;
  every How do I…? that leads to them names its tab.

Checked with the kit's `settings list` on phobos-rimworld's and phobos-ostranauts' repositories: every setting the kit reads has
its short name; a repository's own settings without one (phobos-rimworld's five art and AI tool folders) show their full sentence.
Not yet tested on screen.

## [0.65.0] - 2026-11-23

The fourth slice of going online (`docs/online.md`, O4: report links; the owner's choice of the Logs page only). Kit pin
v1.93.0 to v1.94.0.

### Added

- **Report links on the Logs page**: under the mods a fault points at, for a mod of yours on GitHub, **Report this on GitHub**
  opens your repository's new-issue form in your browser, filled in with the fault, how often and when, the game version, the
  stack and the lines as written (a report too long for the address goes on your clipboard to paste). For another author's mod
  whose public source is known, **Their reports** lists their issues, those naming the fault's words first, and **Their
  new-issue form** opens it blank, as the reports rule asks. **The Companion never posts anything.** On the owner's PC, D'thorga
  Framework reads as yours; Vehicle Framework, Combat Extended and Adaptive Storage Framework as theirs. Not yet tested on
  screen.
- **Their reports, in Settings → Going online**: its own switch, on by default, contacting api.github.com only on a press.
- **Guide**: the Logs page and "Choose what the Companion asks the internet" name report links.

### Changed

- **One place hands an address to the system** (`companion_core::process::open_address`): the Mod list's Steam pages and the
  report links both use it.

## [0.64.0] - 2026-11-23

The third slice of going online (`docs/online.md`, O2: known problems; the owner's choice of "public, facts and links"). Kit pin
v1.92.0 to v1.93.0.

### Added

- **Known problems on the Mod list**: What's wrong warns when mods on your list are known to go wrong together, with what goes
  wrong, what to do, and when and against what it was checked, read from the known-problems feeds your repositories publish.
  phobos-rimworld publishes three (23 Nov 2026), each checked against the authors' newest source or Workshop build first:
  Adaptive Storage's empty Chunk A, Chunk B or Bundle D on 1.7; Mounted Weapons with Combat Extended's autoloaders; and UI
  Rethemed - Colonist Card's Tab buttons with Dubs Mint Menus. On the owner's list two show; the Colonist Card one shows though
  its setting is already off, since the check can't read a mod's settings. Not yet tested on screen.
- **Known problems, in Settings → Going online**: its own switch, **on by default** (the owner's choice), contacting
  raw.githubusercontent.com at most every six hours. Switching it off asks first. Not yet tested on screen.
- **Guide**: the Mod list and "Choose what the Companion asks the internet" name known problems.

## [0.63.0] - 2026-11-23

The second slice of going online (`docs/online.md`, O3's nightly watch). Kit pin v1.91.0 to v1.92.0.

### Added

- **Their code changed, on Home**: what the nightly watch on GitHub's own machine found in the public source of mods yours patch:
  each commit that touches a method your code names, newest first, with its date and words, the method, and your line that names
  it, before those authors' updates reach you. Read from each repository's results branch; a repository with no nightly run shows
  nothing. When GitHub can't be reached, Home shows the watch's last answer and says from when. phobos-rimworld's first nightly
  run (23 Nov 2026) found 16 such commits in 24 mods' source. Not yet tested on screen.
- **Nightly watch, in Settings → Going online**: its own switch, **on by default** (the owner's choice), contacting
  raw.githubusercontent.com at most every six hours, outside GitHub's hourly calls. Switching it off asks first: you would hear
  of such a change only after the update reaches you. Not yet tested on screen.
- **Guide**: "Choose what the Companion asks the internet" and Home's entry name the nightly watch.

## [0.62.0] - 2026-11-23

After the owner's full re-sort preview with 0.60.0 (23 Nov 2026: "Thoughts?"); the owner chose all three fixes on a question
card. Kit pin v1.89.0 to v1.91.0.

### Changed

- **When no rule needs any move, Not now comes first** in Sort's last step, and the other button reads **Use this order anyway**:
  a full re-sort stays there, without the page leaning towards it. Not yet tested on screen.
- **Only mods that pass a mod of another group are folded as moved into their group** (kit 1.91.0); one that only changes places
  inside its group joins the names fold. On the owner's list the five "moved into their group" were already in it: all 134 moves
  are now names moves.
- **A group move's reason follows the links back to the framework** (kit 1.91.0): "Combat Extended loads after it, and Vehicle
  Framework after Combat Extended", not only the nearest link. The Guide's Mod list page says both.

## [0.61.0] - 2026-11-23

The first slice of going online (`docs/online.md`, O4's gate lights; the owner's go-ahead and answers of 23 Nov 2026). Kit pin
v1.88.0 to v1.89.0.

### Added

- **Checks on GitHub, on Home**: for each of the game's repositories, commits not pushed, files changed, and whether its last
  push passed its checks on GitHub (passed, failed with which check, still running, no run yet for the last push, no checks), each
  with a mark as well as a colour, and any nightly run that has not run for two days. Home's own look asks GitHub only what may
  have changed since (after a push, while a check runs, or once a day); **Look now** asks at once. When GitHub can't be reached,
  the lights are its last answer, and Home says from when. Under it, how many of the hour's 60 keyless GitHub calls are left,
  shared by every tool. Not yet tested on screen.
- **Going online, in Settings**: every kind of call the Companion makes to the internet by itself, the address it contacts, and
  its switch, **on by default for the repositories on your list** (the owner's choice). Switching off one whose loss is severe
  first says what stops working, with **Switch it off** or **Keep it on**. Off means off: no call of that kind, by itself or on a
  press. The first kind is **Gate lights** (api.github.com). Not yet tested on screen.
- **What the Companion asks the internet, on About** (the release audit's C3): the same kinds, with whether each is on, and the
  Steam calls the Mod list makes. Not yet tested on screen.
- **Guide**: "Choose what the Companion asks the internet", and Home, Settings and About name the new parts.

## [0.60.0] - 2026-11-23

After the owner's first full re-sort preview with 0.59.0 (23 Nov 2026: "What are your thoughts here?"): all 146 moves on their list
were group or name-order moves, with no rule broken. Kit pin v1.86.0 to v1.88.0.

### Changed

- **When no rule needs any move, Sort says so**: "No rule needs any of these moves: your order already obeys every rule", with
  nothing to gain from using the order, in place of an empty list of rule moves. Not yet tested on screen.
- **Each group move shows its own reason** when the fold is opened ("a known framework, so it goes in the frameworks' group", or
  which mod loads after it), from kit 1.88.0, one to a line.
- **A mod others' code builds on is no longer pulled up with the frameworks** in a full re-sort (kit 1.88.0, the owner's choice of
  23 Nov 2026), and a mod whose place number stays is no longer listed as moved. On the owner's list a full re-sort now moves 134
  mods (5 into their group, 129 for names, none for a rule), with Vanilla Expanded Framework 13th, Combat Extended 18th and
  Vehicle Framework 21st, and Vanilla Vehicles Expanded, Dubs Bad Hygiene and Rimefeller no longer lifted.

## [0.59.0] - 2026-11-23

The Mod list's Sort after the RimSort study (the owner's choices on question cards of 23 Nov 2026: a full re-sort's moves
grouped, and the sorter's groups as RimSort's tiers). Kit pin v1.85.0 to v1.86.0.

### Changed

- **A full re-sort's moves are told apart**: moves a rule asks for are listed first, each with its reason, as before; mods moved
  only into their group, and those moved only to put names in order, are folded below in compact rows (from, to and name), to
  open when wanted. On the owner's list that was 146 moves: 23 into their group and 123 for names. A move from an older kit
  counts as a rule's. Not yet tested on screen.
- **The sorter sorts in groups, as RimSort does** (kit 1.86.0): the game's own and its loaders first, then frameworks and "load at
  the top" mods (each with what it must load after), then the rest, then "load at the bottom" mods. "Top" and "bottom" now mean
  the group, as in RimSort; frameworks' needs make no order rule; Workshop pages are the weakest rule. On the owner's list fewest
  moves finds none, and a full re-sort keeps Vanilla Expanded Framework 20th, Combat Extended 25th and Vehicle Framework 33rd.
  The Guide's Mod list page, Sort the mod list and Load order rule say so, and the loop words name Workshop pages as giving way
  first.

## [0.58.0] - 2026-11-23

### Changed

- **The zoom, the ground, the view, the tolerance, the side flicked to and the marks are kept between runs too** (the owner,
  23 Nov 2026: "save the view settings between sessions too"), each place its own, in the window's own storage. Every value is
  checked as it is read back, so one this version does not offer starts that place afresh. Not yet tested on screen.

## [0.57.0] - 2026-11-23

Picks made easier to compare (the owner, 23 Nov 2026: "the remembered image size, background colour, etc. should be remembered
between each pick. It makes it VERY HARD to compare otherwise", and on question cards, both altered forms of the compare tool).

### Changed

- **The zoom, the ground, the view, the tolerance and the side flicked to stay as you left them** when you move to the next pick,
  try, file or screenshot, for the whole run; each place (Picks, the code viewer, the Mods page, encoded textures, screenshots)
  keeps its own. **The last picture stays on screen while the next is read**, so nothing jumps. Not yet tested on screen.

### Added

- **Picks: Compare with** the one in use now or **any other try**: a new picture with nothing in use is compared too, and a
  correction try shows what the fix touched (flick with Z, side by side, or what changed). Not yet tested on screen.
- **Mark loose specks and fringes**, wherever a picture is compared: the edge check's loose specks, loose strokes, pale fringe and
  haze painted in the accent colour, counted beside the picture. The same figures as `edge_check.py`: equal on all 53 of your
  textures checked, 15 of them with something loose. Not yet tested on screen.
## [0.56.0] - 2026-11-23

Helpers for the player in the Mod list (the owner, 23 Nov 2026: "Is there anything more we can do, especially to help the
player?"; their choices on a question card: all four, with a caution on Full re-sort).

### Added

- **Mod list: did my change break it?** At the top of each list on What's wrong, the first game run after your last change,
  compared with the run before: its new errors with what the log points at, **Undo the last change** (asked first, in the note)
  and **Go back to a list that ran clean…**; a clean run, a change not yet run and a list changed outside the Companion are said
  in a line. Home's note also says when a change was followed by new errors. New since is not the same as caused by, and the
  note says so. Only runs that both loaded a save (or neither) are compared (kit 1.85.0). Not yet tested on screen.
- **Saved lists: Ran clean.** A list kept at a game start is marked **Ran clean** (or with its new errors) once the game has run
  on it and closed; **Go back to the last list that ran clean** compares the newest such list with yours, then **Use this list**
  loads it. Not yet tested on screen.
- **What's wrong, more notes**: a library several mods carry where an older copy loads first; mods that do not say they work
  with the game's version but likely do (a folder for it, their Workshop page, the community's list, or no errors from them in
  your last game) in one note, so only the doubtful stay apart; and a continued version of an old or missing mod from the
  community's Use This Instead list, with **Open in Steam** and **Subscribe**. Not yet tested on screen.

### Changed

- **Full re-sort says what it costs**: before Use this order, it says how many of your mods it moves, and that fewest moves only
  moves what a rule says is out of place.
- Tool kit pin v1.84.0 to v1.85.0.
## [0.55.0] - 2026-11-23

The Picks page (the owner, 23 Nov 2026: "Go ahead and build the picks page", after answering its design's three questions).

### Added

- **Picks** (Tools, **Shift + P**): every picture and sound the art tools made tries of, waiting for your pick, from every
  repository that keeps a list of them (`config/picks.json`, kit 1.83.0's `picks`). Each shows its tries small and side by side,
  and the try in focus against the one in use with the code viewer's views, on the game's own grounds too (Soil and Dark stone for
  RimWorld). **J** and **K** step through the tries, **Shift + J** and **Shift + B** through the picks; **Pick Try …** (**Ctrl +
  Enter**) or **None of these** (**Shift + N**), with words if you like, and the next waiting pick opens. Your pick is kept in the
  Companion's own folder; an agent session applies it and it leaves the list. Home says how many wait. Shown with the other features
  for agent sessions. phobos-rimworld's `review_cards.py` offers every card's tries here, and `sound_review.py --offer` its sounds.
  Guide: Picks, and Pick a picture or a sound the art tools made. Not yet tested on screen.

### Changed

- **Keys, now every letter is taken** (your choice of 23 Nov 2026): a key held with **Shift** before a letter is a key of its own,
  and a key may repeat where its two places are never on screen together, given a like move in each (**J** and **K** step through
  files in the code viewer and tries on Picks). Shift with a letter no longer does what the letter alone does.
- **Z, Y and = work wherever a picture or sound is compared**: on the Mods page and Picks too, not only in the code viewer and on a
  screenshot. They are listed under their own heading in Change keyboard shortcuts; a key you had changed for them before is back
  to its default.
## [0.54.0] - 2026-11-23

From the owner's log of 23 Nov 2026: after a Full re-sort, I Am Mother's compat code failed to load and a save's mechs went
missing, because the re-sort put Vanilla Expanded Framework and other frameworks far below mods that build on them without saying
so. Undo the last change put the list back; nothing was saved in between.

### Added

- **Sort reads what each mod's code builds on** (kit 1.84.0): a mod loads after any mod whose classes its own code builds on,
  read from the mods' assemblies, which catches what neither mod's files say. A new badge, **Its code**, names those rules, and
  their count shows beside the others; in a loop they give way only to yours. **What's wrong** shows a mod loading before what its
  code builds on as a problem. Guide: Load-order rule. Not yet tested on screen.

### Changed

- **Full re-sort puts libraries first** (kit 1.84.0): after the game's own, the mods others depend on come first, the most used
  first, then the rest by name, so frameworks stay near the top. Fewest moves is unchanged. Not yet tested on screen.
- Tool kit pin v1.82.0 to v1.84.0.
### Changed

- **The picks page's design has your answers** (`docs/picks-page.md`): picks listed from a file each repository keeps, a pick kept
  as an answer for the next session to apply, and keys that may repeat where never on screen together or be held with Shift, Ctrl or
  Alt, now the shortcut rule in `AGENTS.md`. Nothing is built yet.

## [0.53.0] - 2026-11-23

Pictures and sounds beyond the code viewer (the owner, 23 Nov 2026: "Can we introduce these new features anywhere else?", choosing
all four smaller places, the encoded texture check and the picks page as a design first, in one batch).

### Added

- **Mods page: Compare a changed picture or sound before installing or going back.** **Compare** beside each picture, texture or
  sound in **Show the files**: installed now against **In the repository**, or against one of the five newest backups, with the code
  viewer's views. Guide: the Mods page. Not yet tested on screen.
- **Mods page: Compare pictures with their encoded textures** on each mod: every picture beside the texture the game loads in its
  place, turned the right way up (RimSort's preset stores it upside down), with the stale, never-encoded and left-over ones picked
  out; What changed starts at 16 levels, since encoding shifts most pixels a little. RimWorld's tools pair them (563 for D'thorga
  Vehicles). Not yet tested on screen.
- **Changes: a repository with no changelog lists its commits**, twenty a page, each with **Show the code**, pictures and textures
  included: Workers & Resources' buildings (45 commits, 208 DDS textures) can be seen for the first time. Not yet tested on screen.
- **Mod list: The mod in focus** on Edit the list shows the picture of the mod last moved to or pressed, as the game's mod menu
  shows it (399 of your 407 RimWorld mods have one). Not yet tested on screen.
- **Screenshots: zoom, grounds, and Compare with the one before or after**, flicked with **Z** or with what changed marked. Not yet
  tested on screen.
- **What changed lets small differences pass**: **Exact**, **4**, **16** and **64 levels**, everywhere it is shown. Your screenshot
  of 23 Nov showed why: tanks exported again marked 92,971 pixels for a pale line round their edges.
- **The picks page, designed** ([docs/picks-page.md](docs/picks-page.md)): picture and sound picks inside the Companion. Three
  questions wait for you; nothing is built.

### Changed

- Tool kit pin v1.78.0 to v1.82.0. The installs read is unredacted, for each copy's folder.

### Seen working on screen

- **Show what changed** in the code viewer (0.50.0), at 1×: your screenshot of 23 Nov 2026.
## [0.52.0] - 2026-11-23

### Changed

- **Fit shows the whole picture in the code viewer.** It fitted the width alone, so a small icon (your 128 × 128 MealHalt, in your
  screenshot of 22 Nov) came out about 750 pixels square with its bottom half cut off. Now the whole picture fits its frame both ways,
  no taller than half the window: a small one is enlarged by a whole number so every pixel stays an even square, and a large one is
  shrunk to fit. Side by side fits each half the same way. 1× to 8× are unchanged. Not yet tested on screen.

### Seen working on screen

- **A new picture in the code viewer** (0.50.0), with its size and its Save a copy and Open with its own program buttons: your
  screenshot of 22 Nov 2026. Flicking, Show what changed, DDS textures, sounds and pressing the copy buttons are not yet tested on
  screen.
## [0.51.0] - 2026-11-23

### Added

- **Sort reads the Workshop's required items** (the owner, 23 Nov 2026: "add RimSort's Workshop database as a source"): a mod
  loads after each item its Workshop page lists as required, read from RimSort's Steam Workshop Database, which catches needs a mod
  never wrote into its own files. A new badge, **Its Workshop page**, names those rules, and the count of them shows beside the
  others. In a loop of rules they give way before needs, a mod's own and yours, after the community rules. Guide: Load-order rule.
  Not yet tested on screen.

### Changed

- Tool kit pin v1.78.0 to 1.79.0 (commit 665a602).
## [0.50.0] - 2026-11-22

Pictures and sounds in the code viewer (the owner, 22 Nov 2026: "We should support the ability to display multimedia in parts like
this", of the code behind Vehicles 0.105.2, which could only say a changed picture "isn't text").

### Added

- **The code viewer draws changed pictures and textures and plays changed sounds.** A picture: **Side by side**, **Flick between
  them** (**Z**), and **Show what changed** (every changed pixel marked in the accent colour, boxed and counted), at **Fit** to
  **8×** (**=**) on **Checks**, **Dark** or **Light**. DDS textures are decoded in the window: BC1 to BC5 (DXT1 to DXT5) and BC7,
  bit-exact with Pillow on every block kind, 60 Workers & Resources textures and 10 of your installed BC7 RimWorld textures. A sound:
  a player for each version (**Z** chooses, **Y** plays), its loudness (BS.1770, as ffmpeg reads it), peak, highs above 4 kHz and
  any steady whine (your sound review tool's search), its waveform and its spectrogram with 4 kHz and 15 kHz marked, and **the band
  alone, moved down** to 1 kHz at a steady loudness. Any other file shows its kind and its size before and after. Guide: Compare a
  changed picture or sound. **Not yet tested on screen.**
- **Save a copy of before or after**, for any file that isn't text, where you choose; **Open with its own program** for pictures,
  sounds, models, fonts, documents and archives (a copy, let go after a day), never for a program.

### Changed

- Tool kit pin v1.77.0 to v1.78.0 (each binary file's kind and sizes). The window may now play sounds it decoded itself
  (`media-src 'self' blob:` in its content policy).
## [0.49.0] - 2026-11-22

Step 5 of the program's own mod manager (the owner, 22 Nov 2026: "Start step 5, subscribing through Steam").

### Added

- **Mod list: subscribing through Steam.** **Subscribe** beside a missing mod on What's wrong (and a needed mod not on this PC, or
  one Steam no longer keeps for you), beside each missing mod in Saved lists with **Subscribe to all**, and **Subscribe by Workshop
  link or number** in Edit the list: Steam subscribes at once, a bar shows the download, then the page checks or compares again,
  or offers **Switch on**. **Unsubscribe…** in Edit the list asks first, switches the mods off (after a backup), then Steam deletes
  their files. Through the Steam client already running and signed in, borrowing the game's own Steam library for the seconds a
  press takes (Steam shows you as playing the game meanwhile); no password is asked for or kept. Guide: Subscribe or unsubscribe
  to Workshop mods without leaving the Companion. **Not yet tested on screen, nor against a real Steam client**: the first real
  subscribe is your own press.

### Changed

- Tool kit pin v1.76.0 to v1.77.0.
## [0.48.0] - 2026-11-22

Step 4 of the program's own mod manager (the owner, 22 Nov 2026: "Start step 4, saved lists").

### Added

- **Mod list: Saved lists.** **Save the list** keeps the game's list by name. Lists to load: **Saved by name**, **Kept at each game
  start** (a copy each time the game starts with a different list, noticed the next time the Companion reads it), **From your
  saves** (the mods each save was played with) and **RimSort's history**, or **Open a file…** (the game's own `.rml`, a save, an
  exported RimSort list). **Compare** shows how many mods would switch on, switch off and move, and names each mod not on this PC
  with why, with **Open in Steam** or **Find on the Workshop**; **Use this list** loads it, leaving those out, after a backup, and
  Undo takes it back. **Save as a file…** writes any list as the game's own `.rml`, which the game's mod menu loads too. Saves and
  RimSort's files are only read. Guide: Save a mod list, or load one from a save, RimSort or a file. Not yet tested on screen.

### Changed

- Tool kit pin v1.74.0 to v1.76.0.
## [0.47.0] - 2026-11-22

Step 3 of the program's own mod manager (the owner, 22 Nov 2026: "Start the sorter now", mods moved "more freely", the page tidied,
and "extra colours/shades ... as appropriate to each theme").

### Added

- **Mod list: Sort.** **Sort: fewest moves** keeps your order and moves only the mods a rule says are in the wrong place; **Full
  re-sort** rebuilds the whole order, as RimSort does. Each move shows from where to where, which way, and whose rule asked for it
  (your rule, its own files, needs, community); rules that go round in a loop are named, with the one set aside. **Nothing is
  written until Use this order**, after a backup, and Undo takes it back. **Your rules**: make one by finding the mods by name
  (after, before, at the top, at the bottom), take one away; your RimSort rules and the community rules are read as they are.
  Guide: Sort the mod list, and keep a rule of your own; Load-order rule. Not yet tested on screen.
- **Edit the list moves mods freely.** Choose any number of mods with Space or a click, then **Carry (Enter)** them with Up, Down,
  Page Up, Page Down, Home and End and put them down with Enter; or **Put after…** or **Put before…** a mod found by typing part of
  its name; or give a **Place**; or drag them. Mods switched off can be **Switched on after…** one found by name. Several mods
  moved together are one change. Not yet tested on screen.
- **Shades from each theme**: chosen and carried rows, the badges for where a mod comes from and whose rule, the sort's moves and
  What's wrong's problems and warnings take a soft shade of the theme's own colours; words always say the same. Both theme checks
  now hold words to the shades too.

### Changed

- **Edit the list is tidier**: one scroll instead of pages of 40, and one bar of actions for the chosen mods instead of six buttons
  on every row; the bar stays in view as the list scrolls.
- Tool kit pin v1.73.0 to v1.74.0.
## [0.46.0] - 2026-11-22

Step 2 of the program's own mod manager (the owner, 22 Nov 2026: switching mods on and off and moving them, each change saved at
once, from the keyboard).

### Added

- **Mod list: Edit the list.** Every mod on this PC, **Switched on** in load order and **Switched off** by name, with **Find a mod**
  (names, ids, authors) and **Show** and **From** filters. **Switch on**, **Switch off**, **Move up**, **Move down**, a place typed
  then **Move to**, or **Move…** then **Put it at**: each press is saved at once, after a backup of the list. Changes wait while
  the game or RimSort is open. The page's two views are chosen at its top: **What's wrong** and **Edit the list**; coming back to
  What's wrong checks again. Guide: Switch a mod on or off, or move it in the load order. Checked with the kit on RimWorld and
  Project Zomboid. Not yet tested on screen.

### Changed

- **Undo the last change walks back one change at a time**: pressed again, it goes back on the change before (kit 1.73.0).
- Tool kit pin v1.72.0 to v1.73.0.

## [0.45.2] - 2026-11-22

From the owner's screenshot of 22 Nov 2026: the Mods page stopped at "Matching … changelog entries to their commits" and never showed the mods. Not yet tested on screen.

### Fixed

- **The Mods page shows the mods again when one mod names a setting in two settings classes**, as D'thorga Medical now does for its three radiation settings. The page told each setting apart by its name alone, met the same name twice, and stopped drawing while the tools had long finished; it now tells them apart by class and name. Found by feeding your own Mods answers into the page; a test now holds a setting named twice.

## [0.45.1] - 2026-11-22

### Fixed

- **Starting up says "Reading your list…" again**, not "Reading Steam's games…": the word file held one key twice, and the second
  meaning hid the first. Add a game from Steam keeps its own words, and a test now refuses a key written twice.

## [0.45.0] - 2026-11-22

The first step of the program's own mod manager (the owner, 22 Nov 2026: "We actually should have our own, third-party, mod
managing", after RimSort said only "1 missing mod" for a patch its author had taken off the Workshop).

### Added

- **Mod list: what is wrong with a game's list of active mods, and why** (the **S** key; Guide: Mod list, and Fix a missing mod or
  another mod list problem). For each list the game loads: problems (a mod switched on but not on this PC, with the likeliest
  reason it went; a mod another needs that is off or missing; two that refuse each other; one listed twice), warnings (wrong
  order; a mod the Workshop no longer has, or Steam no longer updates for you) and notes (game versions, folded away; what the
  check could not see). A missing patch gets a clue when one of the mods it joined now names the other in its own files.
  **Each change it offers waits for a yes on its card**, keeps a backup of the list first, and **Undo the last change** puts it
  back; changes wait while the game or RimSort is open. **Open in Steam** opens a mod's Workshop page in Steam. **Ask Steam too**
  checks which Workshop items still exist. RimWorld and Project Zomboid; other games are told in words. Checked with the kit on
  RimWorld and Project Zomboid. Not yet tested on screen.
- **Home notes a mod list with problems or warnings**, read quietly at most every half hour, leading to the page.

### Changed

- Tool kit pin v1.71.0 to v1.72.0 (`mod-list`).

## [0.44.0] - 2026-11-22

Safe copies for every game (the owner, 22 Nov 2026: "work across as many individual games and their mods from the get go"). Not yet tested on screen.

### Added

- **The game's own files on its Safe copies card**: its saves and settings, from the list a repository keeps for the game (the tools keep yours for RimWorld, Ostranauts, Kenshi and Project Zomboid). Copy now, Check the copies, Restore… and Let go… work on it as on any list. A save that is a folder, as in Kenshi and Ostranauts, is copied, listed and let go whole.
- **Daily safe copies**, at the foot of the card: press **Every day at 03:00** (or 09:00, 13:00, 19:00) to run every list of every game once a day by itself, then check every copy; **Turn off** removes it. The card says when it runs next and how the last run went. It is one Windows scheduled task of your own, "D'thorga Safe Copies"; a run missed while the PC was off happens at your next sign-in.

### Changed

- Tools kit pin v1.70.1 to v1.71.0 (safe copies for every game, the daily run, and two shared rules: every game from the start, and what cannot be made again is listed when it is made).

## [0.43.0] - 2026-11-22

Safe copies' follow-ups (the owner's go of 22 Nov 2026). Not yet tested on screen.

### Added

- **Restore…** on each row of Safe copies: choose a folder in Windows' own picker, then **Copy it there**. Each file is checked against its fingerprint as it comes back. A different file already in the folder is left alone, and **Replace older files** is offered next; a file newer than the copy is never replaced from here. One installed style model comes back on its own.
- **Kept, no longer copied**: copies the tools keep of files they no longer take, such as a save that left your newest pair, with their size and older copies. **Let go…** removes one after **Remove the copy**; the file it was made from is never touched.

### Changed

- **A copy not sent to the private repository stays said** ("2 copies are committed but not sent yet") until a later Copy now sends it, and the card is outlined meanwhile. Before, only the run that failed said so.
- Tools kit pin v1.68.0 to v1.70.1 (not sent yet, kept copies and let-go, one file restored on its own, and the shared rule on reports to other authors).

## [0.42.4] - 2026-11-22

Two small fixes to Since you last played, from the owner's screenshot of 22 Nov 2026. Not yet tested on screen.

### Fixed

- **After a check, Since you last played no longer says no check has been made.** The line under the count was decided when the card opened, so it still said "No check has been made here yet" beside the check's own answers. Once Check what they mean for ours finishes, it now says the updates it looked at leave the list the next time Mods opens; the list itself stays until then, beside the answers.
- **The XML patches line has its space back**: "still there (7 of them only once other patches have run)" read "still there(7 …", because Fluent drops the spaces that open a variant. A test holds it.

## [0.42.3] - 2026-11-22

Safe copies now include your RimWorld saves (the owner's go of 22 Nov 2026): the newest pair, with five older copies of each. Not yet tested on screen.

### Changed

- **The card and the Guide say what may now go.** Nothing at its source is ever deleted; a set that keeps a set number of older copies, such as the saves, lets the oldest go. They said nothing was ever deleted.
- Tools kit pin v1.67.0 to v1.68.0 (the newest few files of a set, and a set number of older copies).

## [0.42.2] - 2026-11-22

Safe copies name the tools' new personal kind (the owner's go of 22 Nov 2026: notes kept about them and their game settings, on a private, local folder only). Not yet tested on screen.

### Changed

- **Safe copies say Personal** for the owner's own but private files: the notes kept about them, a game's settings. Before this, the card would have called them Made from a game's files. A kind the card does not know yet says Kept private, never Ours.
- The Tools game's Home now shows the notes kept about you, from the tools' own list.
- Tools kit pin v1.66.0 to v1.67.0.

## [0.42.1] - 2026-11-21

An update you have not checked no longer disappears from Since you last played (the owner, 21 Nov 2026: the Harrier update and Check what they mean for ours showed on the Mods page in the morning and were gone by the afternoon). Not yet tested on screen.

### Fixed

- **An update stays listed until Check what they mean for ours has looked at it.** Since you last played compared only with your last launch, so launching the game again after an update hid it, and the check with it. It now reaches back to your last check when that is earlier, and says so; before your first check it reaches back a week (agent default).
- **Check what they mean for ours is always there**, even when nothing is new. A check marks the moment it began, so an update arriving while it runs is still listed next time.

The last check is kept in the window's own storage, for each game; if that storage is cleared, the next look reaches back a week again.



Safe copies on Home (the owner, 21 Nov 2026: copies of "our training sets, models, etc." within the Companion). Not yet tested on screen.

### Added

- **Safe copies, a card on Home**: for each of the game's repositories that lists what cannot be made again (training sets, the style models made from them, the notes on which picture was picked), each set's kind and whether it is copied, changed since its copy, or never copied, at each place copies go (a folder, a private repository). The card is outlined when a set was never copied or has changed since.
- **Copy now** copies whatever changed and sends the repository's copy at once; **Check the copies** reads every copy again and says if one is missing or damaged. A bar shows the work, and the card reads itself again afterwards.
- **Made from a game's files** marks a set that goes only to a folder marked private and local; "Not kept here" shows where it may not go. Nothing is ever deleted.
- A game whose repositories list no safe copies says so in one line.
- The Guide: Keep safe copies of what cannot be made again, and the word Safe copy; Home's entry names the card.
- On the Decisions page: where the card should live (lean: Home, where it is now).

### Changed

- Tools kit pin v1.65.1 to v1.66.0 (its safe-copies command).

Checked with the tools on phobos-rimworld, whose trainings, models and notes are listed; phobos-ostranauts lists none yet.

## [0.41.1] - 2026-11-21

Removed code stands out (the owner, 21 Nov 2026: its contrast in the compare and view tools was "not nearly high enough"). Not yet tested on screen.

### Fixed

- **Removed and added lines are easy to tell apart.** In the code viewer (Show the code, What changed), a removed line now has a red-tinted background and an added line a green-tinted one, each with a wider bar at its start and a bold − or +. Before, both had the same faint background, so only a thin bar told them apart.
- **What did an update change? colours its comparisons** the same way. Its member-by-member diffs had been plain text, with a removed line marked only by a - at its start.
- The tints come from your theme (a fifth of its Something went wrong or It worked colour over its Background), so every theme gets them, and every colour of words still reads on them: at least 4.5 to 1 in all three of the program's themes.

### Changed

- A theme you make or bring in is checked on removed and added lines' backgrounds too, so it cannot make changed code hard to read; the maker names the pair when one fails. The Guide's theme entry says so.

## [0.41.0] - 2026-11-21

The Explorer looks inside your running game (the owner, 20 Nov 2026: debugging tools to see "variables in memory" and the relationships between things; look inside first was their choice). Not yet tested on screen.

### Added

- **The Explorer (key V, under Play): look inside your running game.** Press **Look inside the running game** and confirm; the game pauses for about half a second while a snapshot is taken, then runs on, and nothing in it is changed. Then see what is in its memory by kind and by mod, open a kind to see its objects (filter them, largest first), and open any object to see every value it holds, with each link a press to the next. **What holds it** lists what points to it; **Why is it still in memory?** draws the path from where the game keeps it down to it, or says nothing holds it: garbage not yet swept up, not a leak.
- A snapshot is held while you look and let go when you press **Let it go**, leave the page, close the program, or after ten minutes (your choice), because holding one costs memory while the game runs on. The page counts the time down.
- Keys on the page: **E** to look inside (it asks first), **Q** to let it go, **O** back to the overview; all can be changed in Settings. Go to anything offers **Look inside the running game**.
- Guide: the Explorer's page, "Find out what is using my game's memory", "Find why something is still in memory", and the words Snapshot and Garbage.

### Changed

- The shared pager gained First, Previous, Next and Last for lists that are not by date, and can page a filtered list whose length is not known yet; every page that used it before is unchanged.
- Your choices on the Decisions page about the Explorer (one page for saves and the running game; ten minutes) are acted on and gone from it; the page key is still asked.

### Dependencies

- Tool kit 1.64.0 to 1.65.1: the heap reader (Microsoft's ClrMD) and rimworld-perf's look commands; look-serve refuses in its own first line when the game is not running.

### Compatibility and limits

- RimWorld 1.7 only for now: the one game the owner plays on .NET's CoreCLR, whose install carries the library the reader needs. Any other game is told in words that its tools cannot look inside it yet. The reader itself was checked on a small made-up .NET program as well as on the owner's colony (from the command line, 21 Nov 2026), where it read 27.4 million objects in 17.6 s.
- Saves will open on the same page once the save explorer is built.
- How much memory a held snapshot costs over its ten minutes is not measured yet.

## [0.40.0] - 2026-11-20

Repeated backups no longer pile up: removing them is now part of every install and go-back (the owner, 20 Nov 2026). Not yet tested on screen.

### Changed

- **Every install and every go-back removes the mod's repeated backups**: a backup the same as the one before it, file for file, or only rebuilt from source code that had not changed, as Remove repeated backups does. The oldest of each run is kept, so nothing you could go back to is lost, and the report names each one removed. If the removal cannot finish, the install or go-back still stands and the report says why. The questions before installing and going back now say so, and the Guide's Backup, Go back, Back up a mod and Get ready to play entries match.
- Remove repeated backups stays, for repeats made before this version and for every mod at once.

### Dependencies

- Tool kit 1.62.0 to 1.64.0: installs restore removes repeated backups, and installs.tidy lets a repository's install command do the same (RimWorld's deploy.py does since this day's pin of 1.64.0).

### Compatibility and limits

- Tried on one game's repository only (RimWorld's). A repository's install command removes repeats only if it runs installs.tidy; going back always does.

## [0.39.0] - 2026-11-20

A mod your repository holds but you never installed is no longer easy to miss. Not yet tested on screen.

### Added

- **Before you play names every mod never installed, with Install for the first time**: a line of its own, marked as worth knowing rather than left to do, so Ready to play still shows beside it (a repository may hold mods you do not want). Its question says nothing is replaced and reminds you to turn the mod on in the game's mod list. Install everything that changed still installs only changes, and each card keeps its own Install.

### Changed

- **Installing several mods at once warns about uncommitted work**, naming the mods with files not yet committed, as a card's Install already did.
- Ready to play now says every mod you have installed is built and up to date, so it stays true beside a mod not installed.

### Compatibility and limits

- Tried on one game's repository only (RimWorld's), the only one with an install config today; the line reads only the tool kit's general not-installed state, so any repository that adopts one gets it.

## [0.38.0] - 2026-11-20

The third step of the release audit: its tools are ready to use (A4 and B7). Not yet tested on screen, and not yet tried on a clean PC.

### Added

- **The installer brings the tool kit's compiled tools ready-built**: reading a save no longer needs Rust installed, and the Code map's C# links need only the .NET 10 runtime, not its SDK.
- **Which other programs do the tools use, and are they here?** A button on About opens the answer on Reports: git, .NET 10, ilspycmd, Steam and a game's own (RimSort's texture encoder for RimWorld), each with whether it is on this PC, what needs it and where to get it. A new Guide entry says which page needs what.

### Dependencies

- Tool kit 1.62.0 (programs status and bundle; ready-built tools found first). Building the installer now needs Rust's cargo and the .NET 10 SDK on the PC that builds it.

## [0.37.0] - 2026-11-20

The second step of the release audit: it speaks to someone who isn't you (B1, B3 and part of B4). On your own PC nothing should look different. Not yet tested on screen.

### Added

- **Features for AI agent sessions are hidden unless switched on, or found**, as you chose: Something's off and its ! key, the Decisions page and its D key, the decisions and screen notes on Home, and the claims board show only when a repository on your list has an AGENTS.md, a CLAUDE.md, a .claude folder or a config/decisions.json, or the Companion already keeps notes or answers. Settings has a new panel, **Features for AI agent sessions**: When a repository uses them (the default), Always or Never, with what it found and whether they are shown now.
- **Make a repository ready for the Companion**, a new Guide entry: what each page reads from a repository, and which small files switch on Tests, Mods, Settings and Decisions. Changes, Mods and Tests, when they have nothing to show, lead to it.
- **The Guide marks its entries about agent sessions**, lists them in a group of their own at the end, and, while those features are hidden, says so with a way to show them.

### Changed

- **Words for anyone's PC**: the records backup speaks of "your backup" (a synced folder, a network drive or an external disk) instead of a NAS, and Waylith is named only when a mod's textures are affected by it, with what it is. Test verdicts are written into a test list by the tool kit's test-pass apply, run by you or an agent session, rather than "by an agent".
- Go to anything leaves out the Decisions page while it is hidden; the shortcuts list leaves out its keys.

## [0.36.0] - 2026-11-20

The first step of the release audit (A1, A2, A3 and A5), chosen by the owner on 20 November 2026 after saying the Companion is to be released for others, with Python and the tool kit bundled. Not yet tested on screen, and not yet tried on a clean PC.

### Added

- **The installer brings everything it needs**: its own Python (3.14.10, checked against python.org's own checksum when the installer is built) and the tool kit. On a PC without them, nothing else need be installed, except git. On the PC it was built on, it uses that repository's tools and the Python there, as before.
- **First steps**: the first time on a PC, Home welcomes you with two steps: where your mod projects are kept (or that they aren't in one folder), then your first game from Steam. Your games list is then kept in the Companion's own data folder, never beside the program. A new Guide entry says the same.
- **A missing git is said plainly**, above every page, with where to get it, instead of pages failing in git's own words.
- About says where the tools came from: installed with the program, or the repository it was built from.

### Fixed

- **Screenshots can be drawn in the installed program.** Its security policy refused the small pictures and the whole ones the Timeline and Game files show (from 0.32.0); the browser checks never saw it, since they run without that policy.

### Dependencies

- Python 3.14.10, the portable Windows build from python.org (Python Software Foundation License), carried by the installer.

## [0.35.0] - 2026-11-20

The owner asked whether the check run by hand after the updates of 20 November 2026 could live in the Companion, and chose all four parts it lacked. Not yet tested on screen.

### Added

- **Check what they mean for ours**, in Since you last played on the Mods page, after any update: one press asks the tools whether every method and field our code names is still there, whether an update touched the code behind one of our **temporary patches** (with **See what changed** to read whether the author fixed the fault), how big each update was and what new things it brought, and whether everything our XML patches name is still there. It shows a bar while it works (a couple of minutes the first time, while the tools read the new builds) and changes nothing.
- The Guide's **See what updated since you last played** and **Mods** entries explain it.

### Changed

- The tool kit moves to 1.61.1, which brings the check (rimworld-update-check).

## [0.34.0] - 2026-11-20

The owner asked for "documentation, or an encyclopedia, into the Companion, so I know what to do or how to find something" (20 November 2026), and chose the Companion's own guide first and F1 to open it. Not yet tested on screen.

### Added

- **The Guide**, under Tools in the page bar: **How do I…?** answers in steps (going back to an older version of a mod, getting ready to play, backing up your records, passing a test, adding a game, making a theme and more), an entry for **every page**, and the Companion's own **words** explained (backup, claim, seen working, install record…).
- **Press F1 on any page** and the Guide opens at that page's entry. F1 can be changed in Settings like every shortcut.
- **Take me there** on an answer opens the right page with the right part in view. Links between entries, and See also, lead on; **Back** (the , key) returns, one entry at a time.
- **Search the Guide** with the box at its top; **Go to anything** (the / key) finds the Guide's entries too.
- Settings can now be opened at Appearance and at Games on the list, for Take me there.

### Changed

- **The LICENSE adds two paragraphs** (phobos-modkit's shared licence rule, the owner's decisions of 20 November 2026): our own art and sound are CC BY 4.0, credited to House D'thorga, and the D'thorga names and preview images are not part of either grant, so a fork or reupload uses its own name. The code stays MIT; nothing granted before is withdrawn.

## [0.33.0] - 2026-11-20

The owner asked for themes (20 November 2026), with their OnAir WyrmGrid as the reference, and chose everything it has. Not yet tested on screen.

### Added

- **Appearance**, on the Settings page: choose how the Companion looks. Each theme is shown in its own colours; **Use this** changes the whole window at once and is kept for next time, drawn from the first moment the program opens.
- **Three themes come with it**: House D'thorga (as before, and still the default), **Phobos D'thorga** (oxblood with ember red and amber, after OnAir's of that name) and **High contrast** (black, white and bright colours, for tired eyes or a bright room).
- **Bring in a theme file…** and **Save a copy…** use Windows' own Open and Save dialogs, so a theme can be shared as a file. Your own themes can be removed (after a second press); the Companion's cannot.
- **Make your own from this**, on any theme: change each colour with a colour box or by typing its code, see a preview of the page in your colours, and see each pair that cannot be read as you go. **Keep and use** waits until every colour can be read; **Save as a file…** keeps a draft at any time.
- A theme is colours only: a file holding anything else (styles, fonts, pictures, addresses) is refused, and every theme is checked so its words, charts and lines can be read on every background. If the theme in use goes missing or fails, House D'thorga is used and the page says why.
- Your themes are kept in the Companion's own folder, which the records backup copies.

## [0.32.0] - 2026-11-20

Item 5 of docs/later.md, which the owner said yes to on 19 November 2026: a screenshot gallery, each picture placed on the Timeline on its day. Built overnight on the owner's go-ahead of 20 November. Not yet tested on screen.

### Added

- **Screenshots on the Timeline**: a Screenshots row in the overview marks each day you took pictures, and each day in the list shows its pictures, small (six, then Show all). A day when you only played and took pictures now has its place too. The game's own screenshots and Steam's are both read.
- **Press a picture to see it whole**, over the window, with when it was taken, where it is, and Show in folder. Back closes it, and Copy address keeps a link to it.
- The Game files page's screenshots are now the same small pictures, instead of a list of file names.
- Pictures are drawn small only when they scroll into view, two at a time, and kept until the program closes, so the page stays quick with hundreds of them. A picture that cannot be read says so instead of showing a broken image.

### Dependencies

- phobos-modkit v1.58.0 to v1.59.0: game-files screenshots, one game's pictures alone, quickly.

## [0.31.0] - 2026-11-20

Item 5 of docs/later.md, which the owner said yes to on 19 November 2026: adding a game from Steam, and better guesses at where a game keeps its files. Built overnight on the owner's go-ahead of 20 November ("proceed at your leisure and even agency"). Not yet tested on screen.

### Added

- **Add a game from Steam**, on the Settings page (Games on the list): every game Steam has installed, those not on your list first. Choose one, and its name, a short id, where it keeps its files and its repositories are filled in for you to check: the folder from the tools' guesses (each saying why it was guessed), Choose a folder… for Windows' picker, or none for now; the repositories are the folders under your root that no game names yet. **The entry is shown exactly as it will be written** before Add to the list writes it, and the game is in the game menu at once. A game already on the list shows which id it has and cannot be added twice.
- The list as it was is kept beside it (games.json.before-add) at each add, and the list keeps its own order and layout. Nothing already on the list is changed or removed.

### Fixed

- Where a game keeps its files is now found for Farming Simulator 25 and Project Zomboid too, and from where Windows keeps your Documents folder (yours is in SynologyDrive, so Documents\My Games was never looked in). From the tool kit.

### Dependencies

- phobos-modkit v1.57.1 to v1.58.0: game-files guesses a game's data folder where it really is, with up to three candidates for each Steam game.
- serde_json's preserve_order feature, so the games list keeps its order when a game is added.

## [0.30.1] - 2026-11-20

The owner, on the code viewer (20 November 2026): "It doesn't seem to be showing the full extent of the code that was/is involved? I've had this feeling for sometime now." Not yet tested on screen.

### Fixed

- **The code behind an entry not yet committed now includes new files.** They were left out, and a new feature is mostly new files: D'thorga Farming's first build showed 25 files and 104 lines before its commit, and 112 files and 5,408 lines after. New files now show whole, marked new. Once an entry is committed, the viewer shows its commit as before; one file's change still stops at 600 lines, and says so.

### Dependencies

- phobos-modkit v1.57.0 to v1.57.1: changes shows new files for an entry not yet committed.

## [0.30.0] - 2026-11-20

Your game runs on Waylith, which unpacks many mods' compressed textures at four times the memory: D'thorga Vehicles showed 2.0 GB in Graphics Settings' memory profiler. You asked (20 November 2026) for the fix to be part of the Companion's own install and encode steps. Installing already runs the repository's deploy, which now carries it, and encoding runs the tool kit, which does; but the texture check looked only at file dates, so those mods counted as up to date and were never offered. Not yet tested on screen.

### Added

- **The Mods page offers encoding for textures Waylith unpacks.** Before you play says how many mods have them and how many textures in all, with Encode their textures when nothing older needs encoding first; Textures to encode lists each such mod. Encoding trims only their smallest copies, used when zoomed far out, so they stay compressed; the pictures themselves don't change. A first check of your 358 active mods found 4,770 such textures in 116 mods, about 7.75 GB of what the profiler counts.

### Changed

- The encode confirmation names the first three mods and counts the rest, instead of listing every one, and says how many textures get trimmed.

### Dependencies

- phobos-modkit v1.55.0 to v1.57.0: rimworld-textures status counts the textures Waylith unpacks, remembering each file's verdict so only new or changed ones are read again (1.57.0); a shared rule for designing a new behaviour (1.56.0). It also corrects 0.29.0's note: encoding here did use 1.54.0's trimming from then on.

## [0.29.0] - 2026-11-20

The owner found backups still not working (20 November 2026): no folder had ever been saved for the records backup, and nothing ran by itself. They chose copies every few hours while the program is open, a missed one made at the soonest next chance, and Windows' own pickers wherever a folder is chosen, keeping the type-in box. Not yet tested on screen.

### Added

- **Your records now copy themselves**: every 6 hours while the Companion is open, into the folder you chose. A copy missed while the program was closed, or while the PC slept, is made within minutes of it opening or waking. The Settings page says how often, and when the last one was made; **Home says when one failed and why** (a drive not there, a NAS asleep), and it tries again within a few minutes. Back up now still works as before, and old copies are never deleted.
- **Choose a folder… and Choose a file…** beside every setting on the Settings page open Windows' own picker, where the setting's value is; what you choose is saved at once, the same way a typed path is. Closing the picker without choosing changes nothing, and says so. **Choose the folder** in Back up your records opens the picker too; **Type a folder instead** opens the box as before.

### Changed

- The Change button on each setting is now **Type a path**, beside the picker.

### Fixed

- A backup folder that cannot be reached is now refused in words (from the tool kit), instead of failing with the tools' own error.

### Dependencies

- Tauri's dialog plugin 2.8.4 (with its file-system plugin 2.7.1), for the pickers, used only from the host.
- phobos-modkit v1.53.0 to v1.55.0: records says when a copy is due and marks the copies made automatically, and an unreachable folder is refused in words (1.55.0); rimworld-textures shortens mip chains another mod would unpack (1.54.0, not used here).

## [0.28.2] - 2026-11-20

The owner's screen note on the Mods page (20 November 2026): "Why is it showing me as taking away nine entries?" Not yet tested on screen.

### Fixed

- **Entries the repository's changelog does not hold now are no longer called a loss.** Two sessions had both numbered their work D'thorga Framework 0.184.0, and the installed one was renumbered, so its nine entries read as "take away 9 entries" though their code was still in the repository. They now show under their own heading in Installed now, with why for each version: a number used twice, or installed from changes not committed then and not in the repository's changelog now. Either way the changelog cannot say whether the code went, and the page says so. A card whose only difference is these says "Installed copy has entries the repository's changelog does not hold now". An entry dropped from a version both copies share, and going back to a backup, still read as taking it away.

### Dependencies

- phobos-modkit v1.51.0 to v1.53.0: installs status sets those entries aside (unlisted, with unlistedWhy); 1.52.0 brought rimworld-save thing, which this program does not use yet.

## [0.28.1] - 2026-11-20

Loose ends the owner said yes to (20 November 2026). Not yet tested on screen.

### Fixed

- **A setting listed twice in Settings to look at shows once**: 18 settings of D'thorga Medical's Burns and Smoke part were each added in one commit by two settings classes (Medical's own and the part's), so each showed twice and marking one marked its twin. Marks already made are kept.

### Changed

- **The Decisions page holds six questions, down from 20**: the owner took the agent's lean on the 14 that kept things as they are (page sizes, the crowded-patch threshold, the activity strip's delay, Make-up's 30 days, sizes only for old game files, running elsewhere later, the ! key, the records reminder at 7 days, old claims after a day, memory watches only on a press, 15 minutes first, the Memory page's keys, Clean up's note from 5 GB, and install backups starting unchosen). Their answers are kept in the Companion's own folder. Left: renumbering the page keys, decisions from every repository, Size as installed, the last two cross-links, marking a memory watch from inside the game, and the Code map's readers for TypeScript, Svelte and Rust.

## [0.28.0] - 2026-11-20

The owner chose (20 November 2026) "Since you last played" as the next build: the question they have before launching, answered from parts the tools already had. Built on phobos-modkit 1.51.0. Checked on RimWorld, against the owner's real update of Vanilla Furniture Expanded - Factory, which changed methods D'thorga Factory Additions patches; not yet tested on screen.

### Added

- **Since you last played**, in the Mods page's Before you play: what updated since the session before (the game, and how many of your mods, with Which ones to unfold), then whether any of those updates changed a method our mods patch.
  - **A mod whose update changed something we patch is named, with the methods**, and **See what changed** opens that update's comparison on the Code map, method by method.
  - **A mod ours tie into whose new build the tools have not kept yet** is named too, since it could not be checked, with **Keep the new builds**: it keeps them in the tools' own archive (never the game's or the mods' folders) and checks again.
  - **While RimWorld runs, it compares with the launch before this one.** Steam records only the latest launch, so the tools now remember each launch they see; the very first time, it says it can only compare with this launch, and from your next launch it compares with the one before.

### Dependencies

- phobos-modkit 1.51.0 (launches remembered; when an update's build was kept, as data).

### Compatibility and limits

- The patch check reads every patch our code makes and compares the kept builds, which takes about a minute the first time in a session; the update list shows first, and the check follows.
- Only RimWorld's tools can say what an update changed in what we patch; other games show what updated, and say nothing about patches.

## [0.27.0] - 2026-11-20

The owner saw the Mods page's settings list sit on its bar for about a minute just after starting the Companion, and asked (20 November 2026) for the list to show at once, for the tools' cache to leave Windows' Temp folder for K:, and for "some kind of ongoing cleanup process", with their yes before anything goes. Not yet tested on screen.

### Added

- **Clean up**, on the Settings page: what the tools, builds and tests have left behind, by group, with how much each holds and why it may go (on your PC today: 33.7 GB, 29 GB of it the tools' development build). Choose the groups, press Clean up the chosen, and confirm; nothing goes before that, and nothing the list does not name. **Install backups start unchosen**: they are the Mods page's way back to an earlier version. Git's file-watcher daemons are a group too.
- **Home says when the tools could clear 5 GB or more**, with a button to Clean up. It looks quietly, at most every half hour.
- Two questions on the Decisions page: when Home should mention it, and whether install backups should start unchosen.

### Changed

- **Settings to look at shows its list at once**: the list from last time appears when the page opens, saying it is being checked for changes, and the fresh read replaces it when it comes. Right after the Companion starts, that read can take a minute while everything else starts too. A failed check keeps the list and says so.
- Sizes from 1 GB up read in GB (32.2 GB, not 32,972.8 MB), everywhere the Companion shows a size.

### Dependencies

- phobos-modkit 1.50.0 (cleanup by group).

### Compatibility and limits

- The tools' cache moved to K:\phobos-modkit\cache on 20 November 2026 (the setting modkitCachePath on the Settings page, set for you), copied across so nothing had to be rebuilt. The old copy in Windows' Temp folder (1.8 GB) is left where it was until you choose; Clean up does not list it, since it is no longer the tools' cache.

## [0.26.2] - 2026-11-20

The owner saw the Mods page for D'thorga Tools speak as if the tools were a game, and said yes to telling a set of tools it has no mods (20 November 2026). Not yet tested on screen.

### Fixed

- **The Mods page tells a set of tools it has no mods to install**, as the Atlas, Logs, Memory and Game files pages do, instead of "before you play" and "your installed mods". It points to About, with a button, for which version of the Companion you are running and whether a newer one is waiting. Its button in the page bar has a dashed edge while the tools are chosen. Games are unchanged.

## [0.26.1] - 2026-11-20

The owner could not make a backup of the Companion's records or choose the folder for it (20 November 2026). Not yet tested on screen.

### Fixed

- **A folder pasted from Explorer's Copy as path is accepted**: Ctrl+Shift+C puts quotes round the path, and the tools refused the quoted path as "not a full path". The quotes are now taken off before it is saved, for every folder on the Settings page.
- **Back up now turns on as soon as the folder is saved**: the backup panel read its folder only when the page opened, so the button stayed off until you left the page and came back.
- **Choose a folder opens the box to type it in**, already focused, instead of only scrolling to the setting.
- The note shown before a folder is chosen gives examples of a folder, says Explorer's Ctrl+Shift+C copies one, and that the folder is made at the first backup if it is not there yet.

## [0.26.0] - 2026-11-19

The owner chose (19 November 2026) "Read and compare, on your press" for how much of decompiling the Companion takes on: follow one of our patches into the method it patches, read other authors' code, and see what an update changed. Built on phobos-modkit 1.49.0. Checked on RimWorld, the only game whose tools can do it yet; not yet tested on screen.

### Added

- **Read their code**: on the Code map, a button beside each method our code patches (in its patches box) and beside any thing outside our code that you pick on the map. It shows that type's or method's code, numbered and coloured like ours:
  - **from the author's public source first**, saying which repository and file, since it has their own names and comments;
  - **else from a decompile already kept**, saying so: a decompile has no comments, and some names are the decompiler's;
  - **else it names the file and mod that hold it** and offers **Decompile**, on your press. A mod's file takes seconds; the game's own takes about five minutes the first time, and you can keep playing meanwhile. Only a file the tools named can be decompiled, and the result stays in the tools' own folder on this PC, never in a repository.
  - The first look searches every copy kept on this PC, which took about four minutes once on your machine; after that it is quick.
- **What did an update change?**: on the Code map, the game's file and the mods we tie into, newest update first, for every file kept twice or more. Choose one to see what its last update added, removed and changed, declaration by declaration; choose a declaration to see its change as a diff. A patch whose target the last update changed now has **See what changed**, straight to that diff.
- Both are steps on the trail: Back closes their code and steps out of an update.

### Changed

- The code viewer's colours for code now live in one place shared with Their code, so the two always look the same.

### Dependencies

- phobos-modkit 1.49.0 (rimworld-code; the archive's kept files as data).

### Compatibility and limits

- Only RimWorld's tools can find other authors' code and compare updates today; on every other game the Code map says so in words.
- A decompile of the game's own file is large (tens of megabytes of code); the tools keep the twelve most recently used decompiles and remove older ones by themselves.

## [0.25.0] - 2026-11-19

The owner asked (19 November 2026) for a proper About page: "I keep forgetting which version I have installed and I cannot find a version number anywhere." Not yet tested on screen.

### Added

- **The version is always in sight**: the status bar at the bottom of the window says D'thorga Companion and its version. Press it to open About.
- **An About page** (the I key, or its button under Tools):
  - **Which version you are running**, the commit it was built from and when.
  - **Whether a newer version is waiting in the repository**, with what each newer version brings and, when its installer has been built, the installer's full path to run. When you are up to date it says so, and how many commits the repository has had since that are not yet part of a version.
  - **What this version brought**: its changelog's opening words, with a button to read it all on the Changes page when your games list holds the Companion's repository (the D'thorga Tools entry does).
  - **Where it lives**: the program, the repository it was built from (where it finds the tool kit and your games list, wherever it is installed), its own records folder, the tool kit's version and the source's web address.
  - **What it is built with**: each library inside it and its licence, read from the third-party notices.

### Fixed

- The third-party notices now name html-to-image, the library behind Save a picture and Something's off since 0.21.0.

## [0.24.0] - 2026-11-19

The owner asked (19 November 2026) for three things: no more pages that are only a progress bar and empty space, which is also all Save a picture caught while a page loaded; a neater top to the Atlas page; and the Companion listed as its own game. They chose one entry holding all three tools (the Companion, the tool kit and the logger), with pages that say plainly when they have nothing for it. Not yet tested on screen.

### Added

- **Your tools beside your games**: an entry on your games list may say it is a set of tools ("kind": "tools"). It gets Home, Changes, Timeline, the Code map, Make-up, Tests and Reports like any game. **The Atlas, Logs, Memory and Game files pages say in words that a set of tools has no saves, log, running game or game files**, and their buttons have a dashed edge while one is chosen. An entry that says nothing is a game, as before. Checked on RimWorld (a game) and the tools entry.
- Two questions on the Decisions page: teaching the Code map to read TypeScript, Svelte and Rust, so the Companion's own code can be followed (today it reads the kit's Python only), and how much of decompiling the Companion should take on.

### Changed

- **Save a picture waits for the page to finish loading**: pressed while a page shows its progress bar, it says it is waiting and takes the picture once the page has loaded and stayed loaded for half a second. **Take it now** takes it at once; the close button lets it go, and so does changing page. The Memory page's bar for a running watch does not hold it up.
- **Pages show the shape of what is coming while they read**, beneath the bar, instead of empty space: the Code map, Reports, Settings and Tests now, as Changes, Logs, Make-up, Memory, Mods and Timeline already did. The Atlas page shows a globe.
- **A tidier top to the Atlas page**: the title and Read the newest save again on one line (the button says Reading the save while it works); what the map shows as the page's opening line; where it came from (save, when it was read, world seed, tiles) as a strip of small cards instead of a long sentence; the view and show choices in one panel with their labels lined up; and, where the window is wide, the tile you picked and the colour key beside the globe instead of below it, with Go to your colony above them.
- **Every report shows where it came from as a strip of facts** when the tools give them (save reports do from phobos-modkit 1.48.0).

### Fixed

- **No more empty band under the top bars while a page loads.** Since 0.21.0 the activity strip had no row of its own in the window's layout, so whenever a page was shorter than the window (always while it loaded) the strip stretched into a tall empty band and pushed the page down.

### Dependencies

- phobos-modkit 1.48.0 (report facts).

### Compatibility and limits

- **Install 0.24.0 before opening the Companion once your list has a tools entry**: 0.23.0 and older refuse a list with a field they do not know, and say the list could not be read.
- The Code map reads C#, XML Defs, Lua and Python, so for the Companion's own repository it says nothing was read; it follows the kit's Python. Readers for TypeScript, Svelte and Rust are a question on the Decisions page.

## [0.23.0] - 2026-11-19

The owner decided (19 November 2026) that memory profiling is done from the Companion rather than by asking agent sessions to run watches; the tool kit gained what a program needs to follow, stop and mark a watch (phobos-modkit 1.47.0). Not yet tested on screen, and no watch has been started from the window yet.

### Added

- **A Memory page** (the U key, or its button under Play): watch your game's memory for a few minutes while you play, without pausing it, and see whether it climbs steadily or in jumps, and whether it is .NET's (the game's and mods' code objects) or everything else (the engine, textures, drivers).
  - **Start a watch** (T, or the button): choose how long (5 to 60 minutes, 15 to begin with), whether to read .NET's figures too (it attaches to the game once, which can make it stutter for a moment) or Windows' figures only (attaches nothing), and a label. **It always asks first**, and says to save.
  - **While it runs**: a bar of how far along it is, the latest figures, the timeline so far, and **Stop the watch now** (X), which loses nothing. It carries on when you change page.
  - **Mark the moment** (B): type what you are doing, such as reloading now, and press Enter. The time is taken when you press B. Five quick marks mark at once: Reloading now, Loaded a save, Opened the world map, Back to playing, Paused the game.
  - **Every kept watch's report**, newest first. **The report now says what happened before any figure**: the saves the log shows loaded, or in bold that none was; your marks; and in bold, a marked reload that never reached the log.
  - A game whose tools have no memory watch is told so in words. Today that is every game but RimWorld.
- Kept memory watches join **Go to anything** (/).
- Four questions on the Decisions page: marking from inside the game with a two-key press, starting a watch by itself when the game starts, the first length, and the page's keys.

### Changed

- **Reports show bold text as bold** (on the Reports page and wherever a report is drawn), not with asterisks around it.

### Dependencies

- phobos-modkit 1.47.0 (watch-status, watch-stop, watch-mark and the memory-watch surface).

## [0.22.0] - 2026-11-19

The owner said yes (19 November 2026) to four new tools for working with agent sessions and to the game-files work; each is its own commit under this version, and anything not yet built is kept in docs/later.md. Not yet tested on screen.

### Added

- **Something's off** (the ! key, or the button beside Save a picture): when a page looks wrong, press it. It draws the page as it is, then asks what looks wrong (the words are optional; Ctrl+Enter saves). The picture, the page's address and your words are kept in the Companion's own folder, and the next agent session reads every open note when it starts, then says what it did. **Home lists the notes still waiting**, with Show the picture and Go to the page, and the newest ones dealt with, saying how.

- **Back up your records**, on the Settings page: your test verdicts, the history log, the settings you have looked at, screen notes, keyboard shortcuts and the central settings file live in this computer's local app data, which the NAS does not back up. Choose a folder it does keep (the new setting Where copies of the Companion's own records go), then **Back up now** copies them into a new dated folder there. Old copies are never deleted. **Home says when they have never been copied, or the newest copy is a week old or more**, with a button leading to the backup.

- **Who is working on what**, on Home: what each agent session holds on the claims board (a version number, a test row, a file being reworked), for how long and what for. A claim a day old or more is marked old: perhaps a session that ended without letting go. Sessions take and release claims themselves, under a new shared rule, so two never take the same version number again.

- **A Decisions page** (the D key, or its button under Tools): every choice an agent made for you to revise, and every question it needs your word on, gathered from each repository. Each shows its options as plain choices, with the agent's lean marked and chosen to begin with, so **taking the lean is one press of Decide**; Something else takes your own words. Answered ones wait below, with Change my answer, until an agent acts on them. **Home says how many wait.** Thirteen are waiting to begin with, from the choices made in this program so far.
- **The page bar is grouped**: Play (Home, Mods, Tests, Logs, Atlas), Code (Changes, Timeline, Code map, Make-up) and Tools (Reports, Settings, Decisions). No key changed: whether the number keys should follow the new order is the first question on the Decisions page.

- **A Game files page** (the W key, or its button under Play), for any Steam game:
  - **What changed**: whether Steam updated the game after you last played, and every Workshop item updated since, by name where its files give one. Look back to your last launch, the last day or the last week.
  - **Saves**, newest first, ten a page, autosaves marked, with Show in folder.
  - **Screenshots**, the game's own and Steam's, the newest listed with Show in folder.
  - **Where the space goes**: the game itself, its Workshop items and each folder of its data folder, largest first.
  - Folders are found from the game's name. **A game whose folders are named otherwise can name them** in its entry in the games list (places: data, saves, screenshots), and its Steam app ID (steam_app_id) when Steam knows it by another name; the page says which is missing, in words. Checked on RimWorld (all four parts), Farming Simulator 25 (Steam's records; its data folder was not found) and Project Zomboid (its saves and space, with its data folder named; it is not installed through Steam at the moment). Nothing is changed or deleted.

### Dependencies

- Tool kit 1.46.0, now pinned (1.41.0 brought screen-notes, which agent sessions use to read and resolve the notes; 1.43.0 the records backup and its setting; 1.44.0 the claims board and its rule; 1.45.0 decisions; 1.46.0 game-files).

## [0.21.0] - 2026-11-19

The owner asked (19 November 2026) for new mod settings to be tracked alongside the timeline, for paging further back, for repeated backups to be removable, for livelier progress, and for pictures of pages to share with friends; each is its own commit under this version. Not yet tested on screen.

### Added

- **Save a picture** (the button beside Copy address, or the P key): the whole page, the parts scrolled out of view included and wide tables opened out, drawn into a PNG, saved into a D'thorga Companion folder in your Pictures and copied, ready to paste into a message for friends. A note says where it went, with Show it in its folder. Only the page is drawn, never the bars around it. The Atlas's globe now keeps its last frame so it can appear in a picture.
- **Progress you can follow** (the owner's pick of all six ideas from the mock-up page):
  - **A trail of steps** above every progress bar: the steps already done, ticked, and the one underway glowing. Items of one count (comparing each mod in turn) stay one step.
  - **A sense of time**: a bar for work that cannot be counted fills against how long the same work took last time and says about how long is left, instead of only sliding.
  - **One activity strip under the page bar** for anything the window is waiting on, whatever page asked: what is being done, how many jobs, a thin bar and the seconds so far. When it ends it says how long it took, then clears itself. Quick work never shows.
  - **The page's shape while it loads**: soft blocks where the pictures and lists will be on Make-up, the Timeline, Changes, Logs and the Mods page, so nothing jumps when they arrive.
  - **Parts that arrive one by one** on Make-up: "3 of 5 parts ready", each part settling in as it comes.
  - **Figures that count up**: Make-up's totals of files and lines.
  - All of it stands still for anyone who asks their system for reduced motion.
- **Repeated backups can be removed**: on the Mods page, a backup that repeats the one before it says so (the same file for file, or only rebuilt from source code that had not changed), and **Remove repeated backups** under a repository's backups removes them all after asking, keeping the oldest of each run so going back loses nothing. Each is compared again just before it goes. It may run while the game is open, since it touches only the backups folder. On the owner's backups this found 37 of 99 (about 1 GB); the rest really differ, because the mod's code changed between them. The first read after this compares every backup once (about a minute), then only new ones.
- **Settings to look at**, on the Mods page under Before you play: every setting your mods ever added, removed or gave a new default, newest first, with its label in the settings window where known, its default and the change that made it. **Looked at** takes one off the list (it can be put back), and **Mark all as looked at** clears it, so from then on only new ones appear. Home says how many are new and leads there. **The same changes are on the Timeline**, one row a commit on each mod's lane. The marks are kept in the Companion's own folder. Needs phobos-rimworld's settings history (mod-settings.py history, cached per commit: about three minutes the first time, seconds after).
- **Paging further back**, the same Newer, Older, Newest and Oldest buttons everywhere a list was cut short. Changes now reaches every version of a changelog, six a page, and a page turn is a step Back returns from. The Timeline pages its days ten at a time (it used to add ten more), Logs its kinds of message twenty at a time (up to 500, where it used to stop at 60), a thing's history ten commits at a time (up to 200, where it stopped at 25), the Tests page 25 rows at a time, and a mod's backups eight at a time once you show them all. A link to a day, a message, a row or a backup turns to its page.

### Dependencies

- Tool kit 1.40.0, now pinned.

## [0.20.0] - 2026-11-19

The owner asked (19 November 2026) to show "how the contents of our mods, code, etc. is consisted of in a graphical manner", choosing all six views, lines as the first measure, and a new page with the code parts on the Code map. Not yet tested on screen.

### Added

- **A Make-up page** (the M key, or its button at the end of the bar), for any game's repositories. Measure everything in lines, size on disk or files:
  - **What it's made of**: blocks for each mod or part, then its folders, then its files, coloured by kind (code, tests, data and Defs, words and docs, pictures, sounds, build files, other) or by how often each changed in the last 30 days. Press a block to look inside. Show the biggest files lists them with their changes.
  - **Each part's mix**: one bar a mod or part, split by kind.
  - **How it grew**: one stacked band a kind, day by day since the first commit.
  - **Tested in game**: each mod's test rows passed, seen working and awaiting your word, waiting, or failed.
  - **What players get**: each mod's Defs by type, pictures, sounds and text keys.
  - Every picture has its numbers a press away, and its colours are one fixed colour a kind, checked for colour-blind readers.
- **Busiest code on the Code map**, before you search: the code files changed most often in the last 30 days. Press one to put what it holds in the middle.

### Dependencies

- Tool kit 1.39.0 (makeup), now pinned.

## [0.19.0] - 2026-11-19

The owner asked for the whole proposed order of docs/cross-links.md to be built overnight (19 November 2026): "Proceed with your entire proposed order, step-wise if necessary". Each step is its own commit under this version. Not yet tested on screen.

### Added

- **Back and Forward** across pages, games, choices and dialogs: buttons under the page bar, the , and . keys (one key each, changeable in Settings), and the mouse's side buttons. Closing a dialog is a step back, so Forward opens it again. A link to a dialog on another page arrives in two steps, so Back closes the dialog and leaves you on its page.
- **Go to anything** (the / key, or its button): one search over pages, methods, classes and Defs, changelog versions and entries, test rows, versions on the timeline, settings and reports, for the game shown. Enter opens the first result. Code is searched as you type, in every repository of the game.
- **Addresses**: Copy address puts where you are on the clipboard (dthorga://page/game?...), including the chosen changelog, method, test row, setting or report and any open code or as-it-stood dialog; pasted into Go to anything, it opens the same place. The code viewer and the changelog as it stood have their own Copy address.
- **What was I running then?** on every Timeline day: each mod's version installed at the end of that day, from this PC's history log (each mod's last install or go-back up to then), with Read it as it stood for each. Installs before the record began (19 November 2026), or made by hand, are not known.
- **The history of any method, class, Def or function**, under its connections picture (on the Code map and in the code viewer's How it connects): Show its history lists every commit that changed its lines, newest first, with the changelog entries each wrote. Press an entry, or a commit that wrote none, to see that commit's code; Back returns. It reads only when asked, since following a thing's lines back takes a moment. Needs tool kit 1.34.0, now pinned.
- **A Logs page** (the G key, or its button at the end of the bar): the game's last run as the tools group it, most serious first, with what is new since the run before, the mods each message points at, and its stack. **Find in the code** beside a step of the stack opens that method on the Code map; its history there leads to the change that touched it, and **backups from before this** on a change opens the Mods page at that mod's newest backup from before it, marked, ready to go back to. RimWorld's tools read its log today; a game whose tools cannot yet is told so. Needs tool kit 1.35.0, now pinned.
- **Test rows joined to code and changes.** On the Tests page, each row names the code that notes it (the method that writes its seen-in-play note), a press from the Code map. Under a connections picture, **In-game tests watching** lists the rows a method notes, or a type's methods note, each opening on the Tests page. On the Changes page, each version names the in-game tests still waiting on it. A linked row opens on its own shelf. Needs tool kit 1.36.0, now pinned.
- **Patch badges on the Code map**: under a connections picture, each method the thing patches (or that it is) says how many other active mods patch the same method, how many of their patches may skip the original, and what the last update of that method's mod or the game changed in it. In the picture, a red dotted ring marks a method three or more other mods patch, or one the last update changed, and our patches on it. RimWorld's tools can say today; other games show nothing extra. Needs tool kit 1.37.1, now pinned.
- **Home page items are links**: a latest commit opens its code, and a mod not yet released opens its changelog on the Changes page.
- **The Timeline names where an ended mod went**: its lane says "merged into" the mod that took it in, and with that lane chosen, Follow it into opens the other's lane; the mod that took it in offers the way back.
- **The tool kit each repository uses**, on the Home page: each repository's pin of the tool kit, how many versions newer the kit is, and what moving the pin would bring, version by version. Moving a pin stays an ordinary commit in that repository. Needs tool kit 1.38.0, now pinned.
- What is chosen on a page is part of where you are, so Back returns to it and a link can name it: the changelog on Changes, the repository and the thing in the middle on the Code map (each new thing in the middle is a step), the day on the Timeline, the open report on Reports. A link to a test row, a setting or a mod scrolls to it and outlines it for a moment.

### Changed

- The / key opens Go to anything instead of jumping to the page's own search box, which is a Tab away.
- The connections picture's own back button is now called Previous in the picture, beside the window's Back; on the Code map, the window's Back does the same job.
## [0.18.1] - 2026-11-19

The owner found the Mods page's Read again silent (19 November 2026): "while its doing calculations, you have no idea anything's happening and think that the app or said functionality is broken", and asked for other places like it. Not yet tested on screen.

### Fixed

- **Read again on the Mods page shows a bar at the top while it works**, with what the tools are reading, and its button says Reading… until it is done; the page stays on screen underneath. The same bar shows when the page reads again by itself as you come back to the window.
- **Look again**, in the bar at the top, shows a moving bar under it while it looks at every game, instead of only changing its button's words.
- **Search on the Code map page** shows a bar while it searches.
- Checked every other button that starts work: the Changes, Timeline, Atlas, Reports and Settings pages already show a bar while they read, and recording a test verdict or a keyboard shortcut is immediate.
## [0.18.0] - 2026-11-19

The owner asked for it (19 November 2026): "some common-sense keyboard shortcuts as a default setting, and the ability for the end-user to configure those further to their needs within the Settings Dialog somewhere, perhaps as its own modal deeper within". Not yet tested on screen.

### Added

- **Keyboard shortcuts, one key each, none needing two keys held together.** Everywhere: 1 to 9 for the pages in the bar's order, [ and ] for the game before and after, R to look again, / to jump to the page's search box, ? for the list of every shortcut. In the code viewer: C what changed, N the code as it now stands, H how it connects, J and K the next and previous file. In a connections picture: A around it, F flow of calls, L as a list, + and - to zoom, 0 to fit, Backspace to go back.
- **They never act while you type in a box**, or while the Atlas's globe has the keys, and the page shortcuts wait while a dialog is open.
- **Change keyboard shortcuts**, on the Settings page: a dialog listing every shortcut by where it works. Press Change, then the new key; turn one off; put one back to its default; put them all back; or turn shortcuts off altogether. A key another action has is refused, saying which action has it; Tab, Enter, Space and Escape are kept for moving around and pressing buttons. Every change is kept at once in shortcuts.json in the Companion's own folder.

### Compatibility and limits

- Only what you change is saved; every other key follows the defaults, so a later version's new shortcuts reach you without undoing yours.
## [0.17.0] - 2026-11-19

The owner asked for it (19 November 2026): "flow-charts and the such which show relationships between functions, classes, etc. of the code I'm viewing, wherever it might be. Such as when I'm viewing a code-slice that I was sent towards from a CHANGELOG", in the style of their Relationships and Factions screens. Owner's choices: both a radial and a flow layout, exact C# from built code, C#, XML Defs, Lua and Python, in the code viewer and on a page of its own. Not yet tested on screen.

### Added

- **How it connects**, a third view in the code viewer: the things a commit changed (methods, classes, Defs, functions), most-changed first, and how the chosen one connects to the rest. Reached from any changelog entry on the Changes or Mods page, and from any fact on the Timeline.
- **The connections view**: the thing in the middle, a hub for each kind of connection around it (calls, called by, belongs to, holds, builds on, overrides, patches, patched by, uses, used by, imports) with its count, and its members beyond, as on the Relationships screen. Press anything to put it in the middle; Back returns. Switch to a **flow of calls** (what calls it on the left, what it calls on the right, two steps each way) or **a list**. Filters for each kind with counts, and outside code (the game's, other mods') shown or hidden. Zoom buttons, with drag and scroll as shortcuts. Dashed lines are connections read by name; dashed circles are outside the repository; things the commit changed are ringed.
- **A Code map page for every game**: what was read and how exactly, a search for any class, method, Def or function, and the connections view from whichever is chosen.
- Each game now tells the window its repositories, for pages that let you choose one.

### Compatibility and limits

- The pinned phobos-modkit moves from 1.32.0 to 1.33.0, which adds the connections tool. C# is read exactly from what each repository last built, so build first for the newest picture; where nothing is built, it is read from the source by name. Lua is always by name.
- Checked on more than one game: phobos-rimworld (C# exact from 30 assemblies, XML Defs, Python), phobos-ostranauts (C# exact from 32 assemblies), a Project Zomboid repository (Lua) and phobos-modkit (Python). The first read of a large repository takes about 7 seconds; later ones under a second.
## [0.16.0] - 2026-11-19

The owner asked for one shared library for code more than one part of the Companion uses (19 November 2026), after an audit (docs/shared-code-audit.md) found the same code written 3 to 17 times, and in two places already drifting apart. Owner's choices: a library crate for the host rather than a DLL, and all four steps of the audit. Nothing should look or behave differently, except where the copies had drifted. Not yet tested on screen.

### Changed

- **The host's shared code is one library, companion-core** (src-tauri/core): the games list, running the tool kit, failures, checks on what the window asks for, and building the kit's arguments, with no window in it, so it is tested on its own and a second front end could use it whole. Every page's host module and the 17 commands now go through it.
- **The window's shared code lives once too**: one way to ask the host (16 requests in 8 files), one set of date and time formats in the words' own locale (written 4 ways, with the locale typed in 11 places), one module for showing a changelog, one frame for the code viewer and the changelog as it stood, and one style each for a page's title, its opening paragraph, its closing note and a pressed choice (copied up to 9 times). Small differences in spacing between pages are gone: every page now uses the same.
- **The Home page asks the tools what is not yet released**, instead of reading changelogs with a parser of its own: one run for every repository on your list (about 0.8 s for 19, beside the git reading Home already does), so Home, Changes and Timeline read a changelog the same way. Home now also finds changelogs deeper in a repository than its root and its mods folder, so it may list a few more unreleased items than before.

### Fixed

- The pages read a tool's answer by one rule. Before, the Changes and Timeline pages counted an answer that did not say whether it worked as a success, and the Mods and Settings pages as a failure.

### Compatibility and limits

- The pinned phobos-modkit moves from 1.31.0 to 1.32.0, which adds changes pending for the Home page and reads the Changes page's list faster (about 0.95 s instead of 1.65 s for phobos-rimworld).
- Checked on more than one game: the Home page's new reading ran over all 19 repositories on your list (RimWorld, Kenshi, Ostranauts, Workers & Resources, Farming Simulator 25, Project Zomboid).

## [0.15.1] - 2026-11-19

The owner asked for the Timeline's day-by-day list to be tidied and more streamlined (19 November 2026), "and if other areas can benefit too, then go for it". Not yet tested on screen.

### Changed

- **Mods installed together are one row on the Timeline**: "7 mods installed together", with each mod as a small button that reads its changelog as it stood. The same for mods backed up or taken back together.
- A fact's buttons sit at the right end of its line instead of on a line of their own, moving under it only on a narrow window.
- A fact's entries are grouped under their sections (Added, Fixed...), instead of naming the section after every entry.
- A version's own summary shows instead of the commit's message, which mostly said the same; the message is still on Show the code, when you point at it.
- The repository is named only for a game with more than one, and a build or an encoding no longer says Every mod.
- The status bar names the central settings file among the things the Companion changes when asked.
## [0.15.0] - 2026-11-19

From the owner's first look at the Timeline (19 November 2026): "I'm unable to view the applicable changes to the code, as you can in normal views". Not yet tested on screen.

### Added

- **Show the code in Read it as it stood**, as on the Changes page: the entries a commit wrote are grouped with one button that opens the code viewer on that commit, and a version written over several commits says so. Each entry's commit is the one that wrote it as the changelog stood then.

### Compatibility and limits

- The pinned phobos-modkit moves from 1.30.0 to 1.31.0, which gives each entry of an old changelog its commit.
## [0.14.0] - 2026-11-19

The owner asked for it (19 November 2026): "a timeline (with suitable graph(ic)s) that records/shows how updates were applied, changed, removed, etc. over time ... I like coming back and reading the CHANGELOGs from a particular update-in-moment but I can't because it is now lost to time", with the history kept in the Companion's own folder and "a central settings page where everything or at least, most, of these sorts of things are managed". Not yet tested on screen.

### Added

- **A Timeline page for every game.** At a glance: one row a mod and one column a day something happened, each mark the biggest thing that day (released, ended or merged, installed, went back, version written, entries added, reworded or taken out, and more), with a key to the marks. Pressing a mark takes you to that day; pressing a mod's name shows only that mod. Beneath, every fact day by day, newest first: versions and entries from the changelogs back to each repository's first commit, and installs, go-backs, backups, builds and texture encodings on this PC from now on. Show only what the repositories did, or only what was done on this PC.
- **Read it as it stood**: any changelog exactly as it was at that moment, each entry marked reworded (with its words now) or taken out since, and a count of what was added since. A changelog since removed (a mod merged into another) can still be read. Only what changed since can be shown on its own.
- Show the code on a timeline fact opens the code viewer on that commit, with every entry it wrote.
- **A Settings page**: every folder and file the tools read, for every game, with where each value comes from (the default, the central settings file, a repository's own settings, an environment variable) and whether it is there on this PC. Change writes one setting into the central settings file, for every repository; Use the default takes it out again. A repository's own settings still win, and the page says where they do.

### Compatibility and limits

- The pinned phobos-modkit moves from 1.29.0 to 1.30.0, which brings the history tool, the history log and the central settings file.
- Checked on more than one game: the history tool read phobos-rimworld (676 facts), phobos-ostranauts (609, including 11 releases) and a Project Zomboid repository (60). The history log is named by the game's ID on your list, so a repository's config/installs.json must use the same name (RimWorld's does).
- Installs and the rest before 19 November 2026 are not on the timeline (your choice): the backups hold the copies, but not when they were installed.
- The Settings page changes paths only: a folder or a file, typed as a full path.
## [0.13.0] - 2026-11-19

The owner's look at 0.12.0 (19 November 2026): "I absolutely love how the code is tracked to every particular item in question", a request to tidy the busiest areas, and "It seems to see changes in DLLs, across the board, where there might not be any". Not yet tested on screen.

### Changed

- One Show the code for all the entries one commit wrote, instead of a button under every entry. On the Changes page a version written in one commit has one button beside its heading; a version written over several commits says so and shows each group with its own button. On the Mods page each group of entries from one commit shares a button.
- Changelog entries show their own bold and code marks as such: no stray asterisks, and no space before a comma after a bold opening. The same on the Mods page, the Changes page, the save notes and the code viewer's heading.
- A mod's Installed now and After installing columns sit at the top instead of stretching to the taller one, and the after column takes more of the width.
- The code viewer's file list is more compact: each file's name and what happened to it on one line, its folder and line counts under it.

### Fixed

- A mod whose changelog matched but whose files differed read as Up to date. It now reads Files differ, naming the sources that changed since it was installed, or Only rebuilt when its code files were only built again from unchanged code.
- Every mod's code file read as changed after almost any commit. The cause was in how the mods are built, not here: .NET stamped the git commit into every assembly, so phobos-rimworld now builds without it, and the tools tell a rebuild from a change (phobos-modkit 1.26.0 to 1.28.0).
- A line many versions repeat word for word, such as "Not yet tested in game.", was put in a group of its own, because it was given the commit that first ever wrote it. Each entry's commit now comes from where it stands.

### Compatibility and limits

- The pinned phobos-modkit moves from 1.25.0 to 1.28.0.
- Mods installed before phobos-rimworld's build change carry the old stamp, so each reads Files differ (naming Directory.Build.props) until it is next installed.

## [0.12.0] - 2026-11-19

Progress bars, a code viewer, and a direction: the owner asked (19 November 2026) for progress bars with status updates wherever they fit, a code viewer "that helps show off all the new and shiny code associated with any particular CHANGELOG item", and for all further work to treat this as a multi-game, multi-framework viewer, mainly for them and maybe for others. Not yet tested on screen.

### Added

- A Changes page, for any game: each repository's changelogs by product, the newest five versions of each with their entries by section, and Show the code beside every entry.
- The code viewer. It opens over the window with the entry at the top, the commit that wrote it, and the files that commit changed, code first, then data and definitions, words and other files. One file shows at a time with line numbers and a plus or minus mark beside each changed line, coloured by what each piece of code is (C#, XML, Lua, Python, Rust, TypeScript, JSON and more). What changed and The code as it now stands switch between the change and the result. It opens the code itself before its tests.
- When one commit wrote several entries, the viewer says so and lists the others: git cannot say which lines belong to which entry. An entry in no commit yet shows the uncommitted changes. A picture or other file that isn't text says so.
- Show the code beside every changelog entry on the Mods page, in both columns and under each backup.
- Progress bars: reading the Mods page (each mod named as it is compared), the texture check (counting mods), Build (each project of the count), Install and Install everything that changed (projects, then each mod, then its textures), encoding, backups and going back, the Atlas and every report that reads a save (finding it, reading it, working out the answer), the Changes page and the code viewer. Each bar says what is being done, counts where the work can be counted, moves where it cannot, and shows the work's latest line of output beneath.

### Changed

- The pinned phobos-modkit moves from 1.21.0 to 1.24.1: progress lines, the changes tool, and each mod's changelog path.
- The first new library since the atlas: highlight.js 11.11.1, loaded only when code is first shown, one language at a time.

### Compatibility and limits

- Checked on more than one game: the tool behind the Changes page read the changelogs of RimWorld, Ostranauts, Project Zomboid and Kenshi repositories, and the Companion's own. The Farming Simulator 25 repositories keep no CHANGELOG.md, so their page says there is nothing to list.
- A changelog needs nothing new written in it. The view is as sharp as the commit is small.
- A file's change is cut at 600 lines and says so.

## [0.11.0] - 2026-11-18

The Mods page's second round, from the owner's four asks after seeing the first (18 November 2026): compile as needed, refresh after, see before and after ahead of a compile, and know whether textures need encoding before the next launch, since "it's always a wild guess currently". Their picks: check and fix textures, a Build button and Install everything that changed, all four before-and-after extras, and a Before you play strip. Not yet tested on screen.

### Added

- Before you play, at the top of the Mods page: Ready to play, or the things to do first, each with its button. Mods needing a build (Build now, fine while the game runs), mods with changes not installed (Install everything that changed, one run and one restart), and mods whose textures would show old pictures or were never encoded (Encode their textures). It says when the game is running and which buttons wait for it.
- Every active mod's textures are checked, ours and other authors': a stale encoded texture makes the game show a mod's old picture, because the game uses the encoded file whatever the dates. Encode their textures writes them with RimSort's own settings, Workshop mods included, after asking, with the game closed. A list under the mods names each mod and how many pictures need it.
- Each mod that would change shows Installed now beside After installing: the versions, where the install came from, the changelog entries lost and gained, the files that would change (Show the files), settings an install would add, remove or give a new default (by the names the settings window uses), and things to look out for in play from the test list. Needs a build is marked on the card and in its column. Files that differ while the changelog lists nothing new are pointed out.
- A Build button beside Read again; the page reads again after every build, install and encode.

### Changed

- The pinned phobos-modkit moves from 1.20.0 to 1.21.0, with its texture check and the further installs comparisons.
- A mod with nothing to install says so in one line instead of listing versions.
- Backups show the newest two; Show all lists the rest.
- The side panel's Where this comes from now says what the Mods page reads and changes, instead of saying the program only reads.

## [0.10.0] - 2026-11-18

The Mods page, asked for by the owner (18 November 2026): a part "dedicated to the updating, reversing changes, making backups, etc. all with regard to our mods", starting with seeing the changelogs "track and update to what I'm either benefitting from or losing as certain changes are made". Not yet tested on screen.

### Added

- A Mods page. For each mod of every repository with config/installs.json: the installed version, where and when it was installed (once the repository's install writes a record), the repository's version and any uncommitted changes, and what installing from the repository would give you and take away, entry by entry, grouped by version, with the changelog's save notes first.
- Backups for each mod, newest first, each saying what going back to it would take away and give, and how many of those entries are about saves; What going back changes lists them.
- Three buttons, each asking first in words: Install from the repository (builds and installs; the installed copy becomes a backup), Back up the installed copy, and Go back to this (the replaced install becomes a backup, and the backup stays). Going back and installing wait until the game is closed, and say so on the button; a backup can be made while it runs. What a move did, or why it was refused, is said at the top, with an install's last lines folded away.
- The page reads again when the window comes back into focus, so a change made elsewhere shows up without pressing anything; Read again does it at once.

### Changed

- The pinned phobos-modkit moves from 1.19.1 to 1.20.0, whose installs tool the page runs.
- The page buttons wrap onto a second line in a narrow window.
- The status bar and README say what the program changes, and only when asked: your test verdicts, and your installed mods from the Mods page.

## [0.9.0] - 2026-11-18

The Tests page shows when the game's notes are weaker than they look, as phobos-rimworld's seen-in-play checks asked (owner, 18 November 2026: "write up the design record, please, and then get it built"). Not yet tested on screen.

### Added

- A shelf, To look into: rows whose notes came but don't count yet, because their figures are off, they came out of order, or they're from before the row last changed. Each row card says which, with the figures seen and the figures expected.
- A row in parts says which parts were seen and which are still to see, and every row says what kinds of thing its notes came from.
- A shelf, Notes with no row: each note the game wrote that no test row asks for, with two buttons, Make a row and No row needed, and Take it back once decided. The word is kept beside the verdicts, in this program's own folder.

### Changed

- The pinned phobos-modkit moves from 1.9.0 to 1.19.1, whose test-pass judges the evidence and reads the decisions.

## [0.8.0] - 2026-11-17

An installer: the owner had trouble finding the program each time they wanted to open it, and asked for an NSIS setup (17 November 2026). Not yet tested on screen.

### Added

- A Windows installer. npm run installer builds a setup program; running it puts D’thorga Companion in the Start menu and, if you leave the box ticked, on the desktop. It installs for you alone, needs no administrator, and removes itself through Windows' Installed apps.

### Changed

- The program's name in Windows is written with a curly apostrophe (D’thorga Companion), because the installer's script cannot hold a straight one. The window's own title is unchanged.

### Compatibility and limits

- The installed program still finds its tools and your games list in the folder it was built from: keep the repository where it is, and build the installer on the PC that runs it. Your test verdicts stay where they were.

## [0.7.0] - 2026-11-17

The Tests page: the owner sees in-game tests pass but the news rarely reaches the test list, and asked for the checklist to live here (phobos-rimworld, 17 November 2026). Not yet tested on screen.

### Added

- A Tests page: every repository of the game that keeps a test list (config/test-evidence.json), its rows on four shelves (seen working, waiting, your verdicts, done), what to do and what passes for each, and when the game last saw a row working and on what.
- Passed and Failed buttons on every row, an optional note, and Take it back. A verdict is one line appended to this program's own data folder (test-verdicts/<repository>.jsonl); phobos-modkit's test-pass apply writes it into the test list later. Only your verdict passes a row: the game's notes only say a feature ran without an error.

### Changed

- The program now writes one thing, your test verdicts, in its own folder; it still changes no game, save or repository. The status line says so.
- phobos-modkit moves to 1.9.0 for its test-pass tool.

## [0.6.0] - 2026-11-10

The atlas: the owner asked for it, chose a hex globe over a flat map, and asked for every layer in the first version (10 November 2026). Not yet tested on screen.

### Added

- An Atlas page: your newest save's whole world as a globe you can turn and zoom, drawn hex by hex as the game draws its world map, sharp at any distance and at the poles.
- Six views (biome, elevation, temperature, rainfall, hills, swampiness), with pollution over any of them in the game's four bands, and rivers, roads, places, region names and tile edges each shown or hidden with one button.
- Click a tile, or turn the globe so it sits in the middle and press Enter, to see what is there: where it is in the game's own latitude and longitude, its biome, climate, terrain, pollution, region, landscape features, roads and rivers, and any settlement or site on it.
- Every place in a list, grouped as your own, allies, neutral and hostile, with a search box; each one flies the globe to it. A button goes straight to your colony.
- Everything works from buttons and the keyboard: arrows turn the globe, + and - zoom. Dragging and the scroll wheel are shortcuts, never the only way. Motion stops when Windows is set to reduce it.
- When this PC cannot draw the globe, the page says so and the atlas's tables still list everything.

### Changed

- Uses phobos-modkit 1.7.0, which also fixes how roads and rivers are read from a save.

### Dependencies

- three.js 0.186.1 (MIT) draws the globe. It loads only when the atlas opens.

## [0.5.0] - 2026-11-10

The owner said yes to naming every thought, to suggested fixes and to colonists, slaves and prisoners together (10 November 2026). Not yet tested on screen.

### Added

- The colony mood report starts with Where to start: the costliest causes you can do something about, each with a suggestion marked as advice.
- With D'thorga Framework 0.64.0's colony mood file, the report names every thought as the game counted it at that save, bedrooms, cold and beliefs included, and each colonist's own break thresholds.

### Changed

- Uses phobos-modkit 1.6.0.

## [0.4.0] - 2026-11-10

Charts, and a colony mood report: the owner asked to see where their colony is lacking mood-wise, and for pretty graphs (10 November 2026). Not yet tested on screen.

### Added

- Charts in reports: bars with each value written at its end, dashed lines for thresholds, and a key in plain text under the chart. Show the numbers opens the same figures as a table you can sort, so nothing needs hovering.
- A new RimWorld report, Where is my colony's mood suffering?: who is closest to breaking, the remembered events that cost and cheer the colony most, needs running low, and addictions and drug needs.
- Charts stop moving when Windows is set to reduce motion. When a chart can't be drawn, its numbers show instead.

### Changed

- Uses phobos-modkit 1.5.1. Its reports can now carry charts, and it finds the patched-Defs file D'thorga Framework writes by itself.

## [0.3.0] - 2026-11-09

The tools' reports in the window, chosen by the question they answer, with nothing to type (owner, 9 November 2026). Not yet tested on screen.

### Added

- A Reports page, listing for the chosen game the reports that only read and need nothing typed, 19 of them for RimWorld, each named as a question.
- Reports show their words, lists, tables and text in the window, and a report that fails says what happened and offers another go.
- Click a table heading to sort it: numbers as numbers, words A to Z, and click again to reverse.
- Show more brings in the rows a long table left out.
- Copy as command puts the report's command on the clipboard, to paste into a console or a session.

### Changed

- Uses phobos-modkit 1.1.0.

## [0.2.0] - 2026-11-09

Where each game was left, so changing games doesn't lose the thread (owner, 9 November 2026). Not yet tested on screen.

### Added

- The home page answers "where was I?" for every game on your list, most recently worked on first.
- For each game: when you last worked on it, the last thing you did, files left uncommitted, the latest work across its repositories, what isn't released yet, and open work where a repository keeps a list.
- A repository that can't be read is named with what to do about it, and the rest of the page still shows.
- Look again reads everything afresh and says when it did.
- Your list of games lives in .local/games.json, and config/games.example.json shows the shape.

## [0.1.0] - 2026-11-09

The frame for one desktop program over every game's tools (owner, 9 November 2026). Not yet tested on screen.

### Added

- A dark window with five bands: command bar, observation bar, navigator, canvas and inspector, with a status bar.
- The House D'thorga theme, held to contrast rules by a test.
- The window reads the pinned phobos-modkit 1.0.0's manifest and says how many tools it found, or what went wrong and what to do.
- Words in one catalogue, with a test that every key exists and is used.
- One command for every check: python scripts/check-all.py.
