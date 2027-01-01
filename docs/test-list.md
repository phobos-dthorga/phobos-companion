# Test list: what to look at on screen

Started 22 Dec 2026 (0.206.0; phobos-rimworld's slice `dp-s6`, the owner's card `sp-seen-on-screen`: "Companion gets its own test
list"). Each row is one thing to look at in D'thorga Companion, for the owner's word.

## Read this first

- **To answer**: open **Tests** (key 4), choose **D'thorga Tools**, and press **Passed** or **Failed** on a row. Or tell a session
  "2 yes", or "2 no: what you saw".
- **A row with no verdict means no verdict has been given**, and nothing more.
- **Only the owner's word makes a row tested or passed.** A test list may also **accept** a row without it, by proof or as seen often,
  and always says which (the shared rule, `rules/every-session.md` in phobos-modkit). This list never does: its rows are looks, and how
  a thing looks is only ever the owner's. The checks in the gate run in a browser with made-up answers, so they are never proof.

## For whoever writes a row

- **A version that adds or changes something to see adds its row in the same commit**, under its page. A fix with nothing to see
  needs none.
- **The `#` is the next number not yet used**, and is never used again: verdicts and design lists name rows by it.
- **A row can be done in a minute or two**: what to press, then what the screen shows when it works. It names the version it needs.
- **A slice built here names its rows in its design list**: `"tests": [{"repository": "phobos-companion", "row": "6"}]` from another
  repository's list (phobos-modkit `docs/design-progress.md`, "Seen in play"). Designs then counts them.
- **The list starts with the pages design slices built, and the newest changes.** Older pages get a row when they next change.

## Designs

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 157 | It starts, and looks right (0.255.0) | Download `DthorgaCompanion_x86_64.AppImage` from the latest release, allow it to run, and double-click it. Open five or six pages | The window opens within about ten seconds, the letters are sharp, scrolling is smooth, and nothing is blank |
| 158 | Your sessions there (0.255.0) | On a computer where Claude Code has worked, open **Sessions** | Its sessions are listed by themselves. With none there, the page says what to do |
| 159 | By the clock (0.255.0) | Close the window and choose to stay by the clock. Click the icon and choose **Open D’thorga Companion**; then close the window again and start the Companion again | Each opens the same window. Where your desktop shows no icon, starting it again still does |
| 160 | Starting when you log in (0.255.0) | On Settings, **Games**, turn on **Start when you log in**. Log out and in again | It runs by the clock, and no window opened by itself |
| 161 | Choosing a folder, and a page on the internet (0.255.0) | On Settings, press **Choose a folder…** on one setting, then close the picker. On **About**, press a link | Your desktop's own picker opens, and the link opens in your browser |
| 1 | The Designs page (0.197.0, its bar 0.201.0) | Press **Shift+L** | A bar shows while it reads. Then each design is a row with a scale for each slice. A press opens it, and each slice has four marks and what it waits on (laid out anew in 0.234.0) |
| 2 | Seen in play, and the test rows (0.198.0) | On Designs, open a design and find a slice with a **test rows** fold. Point at its last mark, then open the fold and press one of its row numbers | The mark has a count beside it such as 0/2, or is filled once every row passed. The button opens Tests at that very row |
| 3 | Hand off (0.202.0) | Press **Hand off** or **Hand off to plan** on a slice not built yet, then **Copy the prompt**, and paste it somewhere | The prompt opens under the row, says first whether it is to build or to plan, and the pasted text is the same |
| 4 | Run together (0.202.0) | Press the **Run together** tab on Designs | After a bar, the ready slices stand in waves, and each clash is said in words under the slice it holds back |
| 5 | Save to the queue (0.202.0) | Open a handoff and press **Save to the queue**, then press it again | The first press says it is saved, with its name. The second says it is waiting already, and saves nothing |
| 6 | A slice's rows in another repository (0.206.0) | On Designs, open the **finished designs** at the foot, find **dp-s6** under **Design progress**, and press **phobos-companion 6** | Tests opens under **D'thorga Tools**, at this row. **Back** returns to Designs |
| 14 | A slice built in another repository (0.209.0) | On Designs, find **sp-s2** under **D'thorga Companion's own speed**, press **Hand off**, then **Save to the queue** | The prompt says it is for a session in phobos-companion, and the words after saving name phobos-companion, not phobos-rimworld |
| 35 | Accepted rows on Designs (0.222.0) | On Designs, point at the last mark of a slice whose count has a **+** beside it | The words say how many of its rows passed and how many were accepted without your word |
| 37 | Finished designs, folded away (0.224.0) | On Designs (**Shift+L**), scroll to the foot and press the line that says how many **finished designs** there are | The page above shows only designs with work left. The press opens the finished ones, each as before, and says what finished means |
| 53 | Every slice as scales (0.234.0) | Press **Shift+L** and look at the top panel, then at a few designs' rows | The scales run green into teal into blue for what is built, and each other kind is told apart by its shape as well as its colour. The counts below show the same shapes |
| 54 | The counts as filters (0.234.0) | On Designs, press **Need you**, then **Ready to build** too, then **Show everything** | Only those slices show and only their scales stay bright. The last press puts everything back |
| 55 | The search (0.234.0) | On Designs, press **Ctrl+F** and type part of a slice's name, then a version such as **0.979.0** | The slices with those words show, the words marked, in finished designs too. Words that are nowhere say **Nothing found** |
| 56 | A big design, opened (0.234.0) | On Designs, open **The strategic submarine** | What is left to do shows first. Her built slices, and her many records, wait in folds |

## Sessions

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 59 | The Sessions page (0.236.0) | Press **Shift+Z** while a session's check runs | One sentence says who has the PC, how many wait and who goes next. The dragon's body holds today's runs, it breathes fire for the one running, and a lantern hangs for each one waiting |
| 60 | The dragon by itself (0.236.0) | Look at the dragon for a minute, in the theme you use most | It is a dragon you would be happy to be. Its wings and fire move gently, and nothing in it is hard to read |
| 61 | Put next (0.236.0) | With two or more sessions waiting, press **Put next** on the last one, then **Take it back** | It moves to the front and says you put it there, and the run going on is not stopped. The second press puts it back where it was |
| 62 | Whose each unfinished file is (0.236.0) | On Sessions, look at **Checkouts** and open a repository's files | Each file is one small scale in one of three shapes, and the list names the session for each |
| 63 | A session's eye (0.236.0) | On Sessions, press one of the counts under **Every session**, then press it again | Only the sessions doing that show, then all of them. The eyes are told apart by their shape as well as their colour |
| 64 | Home's line (0.236.0) | Open **Home** while sessions work | One line above the tabs says who has the PC and how many wait, with **Open Sessions** and **I'm off to sleep** beside it |
| 65 | Off to sleep, and back (0.236.0) | On Home, press **I'm off to sleep** in the evening, with sessions at work. In the morning press **I'm here** | Any session that waits for you already is named first. In the morning **Needs you** says what was turned back, and those questions are on **Decisions** |
| 66 | The night's story (0.237.0) | After a night with **I'm off to sleep** pressed, press the key left of 1 | The first sentences are true of that night, and **Left for you** holds what really waits for you |
| 67 | The night sky by itself (0.237.0) | Look at the sky for a minute, in the theme you use most, then in **High contrast** | You can tell which sessions did the most, when, and what went wrong, without reading the lists |
| 68 | One session's night (0.237.0) | On The night's story, press **Only this one** on a session, then a commit's words | The rest of the sky dims, the list holds that session alone, and the commit's code opens |
| 69 | No empty space on Sessions (0.237.0) | Press **Shift+Z** in a wide window | **Every session** stands under **Who goes next**, with nothing empty between them, and Checkouts is beside both |
| 70 | Where work would clash (0.237.0) | Press **Shift+Z** on an evening with several sessions at work, and read **Where work would clash** | It takes a few seconds, and what it says of each place is true: both sessions changed it, and **Where in it** shows the lines |
| 71 | The page list's first group (0.238.0) | Look at the top of the page list | **Agents** stands above Play, with Sessions and The night's story. The keys that open them are the same as before |
| 162 | Petting the dragon (0.256.0) | On **Sessions**, under **At work**, on a day when nothing has run yet, press the sleeping dragon. Then **Tab** to it and press **Enter** | One eye opens, a smoke ring rises, and it sleeps again after a few seconds. It feels like your dragon |
| 163 | The bird (0.256.0) | On The night's story, watch the sky for half a minute, and press the bird when it comes | It is easy to press, since it waits when you point at it. What the dragon says looks right, and the bird is well drawn |
| 85 | The page list with games (0.243.0) | Look at the page list | It is as before: **Agents**, then **Play** with Home at its top and every page about games open under it |
| 72 | Its last words (0.238.0) | On The night's story, press **Its last words** on a session you know, read it, then press **Hide its last words** | It is what that session said last that night, easy to read across the page's width, and gone after the second press |
| 73 | Its last words in a picture (0.238.0) | Press **Its last words**, then take a picture of the page | The picture covers the words, and the page still shows them afterwards |
| 80 | A name where nobody noted who changed a file (0.240.0) | On **Sessions**, read **Where work would clash** for a line saying **works in this folder** | The session it names is the one running in that folder, and the page does not say it changed the file |
| 74 | A session told as it edits (kit 1.375.0) | On an evening with several sessions, read **Where work would clash**, then the sessions it names | A session that edits such a file says so soon after, and the two settle it between them without you |
| 88 | A handoff opens in its own project's window (0.244.0) | Open two projects in VS Code, each in its own window, and leave the wrong one in front. On **Sessions**, open **Write a handoff**, write one for the other project, save it, and press **Open in Visual Studio Code** | The right project's window comes to the front. A new tab opens there with your words in its box, and nothing was sent. The row says **No session has taken it yet** |
| 89 | A handoff opens with VS Code closed (0.244.0) | Close VS Code, then press **Open in Visual Studio Code** on a handoff that waits | VS Code starts with that project, and the tab opens in it with the words in its box. Press Enter there, and the handoff leaves the list |
| 90 | A message is heard at the next step (0.244.0) | Add the lines for messages, start a session and give it some minutes of work. On **Sessions**, press **Leave a message** beside it and leave it some words | **Messages** goes from **Kept, not shown yet** to **Shown** and then **Read**, and the session does as you said without stopping |
| 91 | A message for a session that has finished (0.244.0) | Leave a message for one that is **Finished their turn**, then write anything to it | The box said that nothing can wake it. Once you wrote to it, it reads the message before it answers |
| 92 | The new parts of Sessions (0.244.0) | Read **Waiting to start** and **Messages**, and look at the scrolls | You can tell what each button will do before you press it, and a sealed, a broken and an open scroll from each other |
| 118 | What next (0.250.0) | Press **Shift + Z**. Read the first sentence, **Needs you** and **Ready to start** | In half a minute you know what needs you and what you could start. Nothing under **Side by side now** is something you know must wait |
| 119 | Prepare, with your words (0.250.0) | Type a few words beside a slice you would start, press **Prepare**, then find it under **Waiting to start** and open **Its words** | Your words come first, whole. Nothing started by itself |
| 120 | It is not ready (0.250.0) | On one that should wait, type why and press **It is not ready**. Open **Held back**, then press **It is ready now** | It moves there with your words, then back. It is plain which reasons are yours |
| 121 | How far it goes (0.250.0) | At the foot of What next, or on **Settings**, **Games**, look at the three dragons. Press **Use Shows**, look at the page, then **Use Suggests** | Fire and fog say at a glance what each level risks. At **Shows** the boxes and **Prepare** are gone |
| 122 | Questions left in last words (0.251.0) | On **What next**, read the questions under **Needs you**. Press **Open it in Visual Studio Code** on one, then **Not now** on one you settled elsewhere | The session that asked opens in its own folder's window, with nothing typed. The other goes away. Most of them are questions you would want to see |
| 123 | Worth knowing (0.251.0) | Look at **Worth knowing** on What next, and at Home's **Needs you** | Each line is true and worth saying, and there are not too many of them |
| 124 | Each notice has its switch (0.251.0) | On **Settings**, **Games**, press off a kind you do not want, then look at Home | That kind is gone, and the others stay |
| 125 | The family of sessions (0.251.0) | On **At work**, at the foot, press **Show the family tree** | You can see which session came from which, and tell a running leaf from a waiting and a folded one |
| 126 | Several slices as one (0.252.0) | On **What next**, find a group of two or more. Type a sentence in its box and press **Prepare these … as one**, then open it under **Waiting to start** | One handoff holds them all, your sentence first. **Keep apart**, under **Only this one**, takes one out and **Let it join again** brings it back |
| 127 | Sort these for me (0.252.0) | With an AI chosen on **Settings**, **AI**, press **Sort these for me**, read what would go, then **Send**. Look at its groups, press **Use its sorting**, then **Back to the plain sorting** | You see all that is sent before it goes. Its groups make sense to you, and nothing changes until you use them |
| 128 | The level that prepares (0.252.0) | Under **How far it goes** press **Use Prepares**, then look at **Waiting to start**. Go back to **Use Suggests** | At most four handoffs stand there, each **prepared by itself**. No session started, and none was prepared for work that must wait |
| 129 | Unlisted ideas (0.252.0) | Press **Ask for an unlisted idea**, then **Send**. Try **Make a handoff of it**, then **Keep** or **Wave away** | It is an idea you had not written down. Its words stand in the form for you to change, and nothing was saved |

## Tests

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 7 | The Companion's own rows (0.206.0) | Open **Tests** (key 4), choose **D'thorga Tools** and the **Waiting** shelf, and press **Passed** on a row you have seen work | The rows of this list show, each with what to do and what passes. The verdict stays after you leave the page and come back, and Designs counts it on the slice that names the row |
| 8 | The Accepted shelf (0.200.0 as Seen often, 0.222.0) | Open **Tests** for RimWorld and press **Accepted** | Each row says whether it was accepted by proof or as seen often, on which version, and how many times on how many days |
| 32 | Yours to look at (0.222.0) | Open **Tests** for RimWorld | The first shelf holds rows that each say what to look at, listen to or read, ten to a page |
| 33 | The week's spot check (0.222.0) | On **Accepted**, answer one of the rows at the top with **Yes, it works** or **No** | The row leaves the spot check and the count goes down. After a **No** the lists are read again, and the row is under **Taken back** |
| 34 | Take back (0.222.0) | On **Accepted**, press **Take back** on any row, then find it under **Taken back** and press **Take it back** | It moves to **Taken back** at once, and returns to **Accepted** after the second press |
| 36 | Wording left to read (0.223.0) | On **Yours to look at** for RimWorld, go to the last page | Its rows say **Accepted as seen often**, and under **Yours to judge** there is only wording to read |

## Plans

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 9 | Plans of attack in your newest save (0.199.0) | Choose RimWorld and press **Shift+I** | It shows who plans, from which town, against which place and why, each plan's stages with their days, and what each side knows |

## Works in stages

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 50 | What is built in stages in your newest save (0.231.0) | Choose RimWorld and press **Shift+Y** | It shows each work's stage, the one thing it waits for and what it still takes, or, with none under way, which ones are finished |

## Decisions

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 81 | A question in a session's own worktree (0.240.0) | Press **D** while a session works in a worktree of its own and has a question there | The question is listed, and under its repository's name it says **in the session's own worktree** and which |
| 51 | An older answer set aside (0.232.0) | Press **D** and look down the open questions | Most times nothing new shows. A question whose id was used before says **An older answer under this id was set aside** under its name, and is open, with the agent's lean chosen rather than your old answer |

## Picks

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 10 | Several tries, ranked (0.203.0) | On a card in **Picks**, press **Add Try … to your choices** on two tries, and swap them with **Up** | Each try shows its place, the two swap, and **What they mean:** is asked before you pick |
| 52 | What was made and never offered (0.233.0) | Open **Picks**. If a red-edged panel **Not offered for you to pick** is at the top, press **Show … in its folder** on one of its pictures, then **Got it**. Look at **D'thorga Art and Sound**'s page too | The panel says why each could not be offered and shows its pictures, on both pages. The folder opens with that picture chosen. After **Got it** that one is gone from both |

## A plugin's page

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 16 | What a failed job had made and cost (0.211.0) | Open the page of **D'thorga Art and Sound**. If its last job there did not fail, open **Settings**, **Plugins** tab, and find **Have it made** of 23 Dec under **What plugins did**. Press **Open the folder with what came for “Have it made”** | It says 1 picture had come, that it is kept, and that you were charged about USD 0.0492. The folder opens with the picture in it |
| 17 | Finish a failed job with what came (0.211.0) | When a job next fails after its pictures came, press **Finish … with what came…** over the plugin's page. Jobs from before 0.211.0 have no such button | The plan opens again and says nothing is asked again and nothing is charged for that. After your yes, the job finishes with the pictures you already have |

## Publish

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 38 | A new text from the AI (0.225.0) | With an AI service chosen, open **Publish**, a mod's **Workshop page**, and press **Ask a session**. Press **Ask for a new text**, read what goes, press **Send**, and close the window when the answer is whole | **Proposed text** shows your lines and the new ones, marked − and +. **Use this text** puts it in the editor, not saved, and **Go back to my text** brings yours back |
| 39 | A page changed elsewhere (0.225.0) | Open a mod's **Workshop page** on Publish. Change the same file in your code editor and save it there. Then type a letter on Publish and press **Save the page** | Nothing is written, and a line says the file changed since it was read |
| 40 | Which files a session may change (0.225.0) | On a mod's **Workshop page**, press **Ask a session** and look under your words | A tick, off, names the page's files. Ticked and saved, the note on Home says which files a session may change |
| 45 | A Workshop page sent alone (0.227.0) | On **Publish**, choose a mod whose card says **Its page changed: send it alone**. Press **Send the page alone**, read the question and say yes. Then open the item in Steam | The page and its pictures are the new ones. The version is the same, there is no new change note, and Steam downloads nothing |
| 46 | Pages alone in Send several at once (0.227.0) | On **Publish**, press **Send several at once** while a page waits | Each mod whose page alone changed is ticked and says **its Workshop page alone** |

## Everywhere

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 11 | What a waiting bar waits for (0.205.0) | Open **Make-up**, then **Mods** and **Code health** straight after, so the readings queue | A bar that waits names each reading in its way and for how long, with **Stop it**, and no page waits for good |
| 12 | Every page after the page rules (0.207.0) | Open the **Atlas**, turn the globe, go to **Mods**, choose a mod, then press **Back** and **Forward**. Use a page's own keys on each | Each page opens and answers its keys as it did before, the globe draws, and **Back** and **Forward** return to the same place |
| 15 | Pages kept in memory (0.210.0) | Open **Mods**, choose a mod and scroll down, go to **Tests**, then press **Back**. Then choose **0** in **Settings**, **Games** tab, under **Pages kept in memory**, and try again | With **1**, Mods is there at once as you left it, and reads again only if something changed meanwhile, saying so. With **0** it reads afresh |
| 18 | The last answer at once on more pages (0.213.0) | Open **Changes**, **Timeline** and **Make-up**, each until it has read. Close the Companion, open it again, and open the three pages | A page that took over a second shows its last answer at once, with a line saying when it was read, then the fresh one. Go to another page and back: Changes and Make-up show with no wait when nothing changed |
| 19 | How soon there was something to read (0.214.0) | Open **Changes** and **Tests** until each has read, close the Companion, open it again and open both. Then open **About**, **How fast pages open** | **Something to read after** has a time for the pages that showed their last answer first, shorter than **One opening**, and is empty for the others |
| 20 | The tool kit ready beforehand (0.215.0) | Open **Decisions**, **Picks** and **Home** three times each, then **About** and its tab **How fast pages open**, and press each page in the table | Every page shows what it did before. Decisions and Picks took no longer than in 0.214.0, and usually about a tenth of a second less |
| 21 | An update with the kit waiting (0.215.0) | With this version open for a minute, install the next one, by **Install now** or by closing the Companion | It installs without asking about a file or a Python in use, and no Python of the Companion's is left in Task Manager after closing |
| 13 | How fast pages open (0.208.0) | Open **Mods**, **Tests** and **Home** three times each, then **About** and its tab **How fast pages open**. Press **Tests** in the table | The three pages are in the table with the time you waited, their tools and the window's memory, and Tests shows below it version by version |
| 24 | Look again on any page (0.217.0) | Open **Code map**, choose something, and press **Look again** at the top, then **R**. Do the same on **Publish**, with a word changed in a page's text and not saved | A bar shows and what was on screen stays, then the new answer. Publish keeps your changed text and says it was not read again |
| 47 | Something missing on the Code map (0.228.0) | Open the **Code map** and choose a C# repository. While one of its mods is being built, press **Look again**, and once more a minute after the build is done | Most times nothing changes. If the tools could not read the built code, a red-edged panel at the top says **Some of this is missing**, and why; a minute after the build, it is gone |
| 26 | The panel on the right stays in view (0.218.0) | With **Follow along** on, stay on a method with a long history in your editor. On **Home**, scroll the panel, then the page. Press **Save a picture** | Home is no longer than before the history came. The panel stays in view, and scrolls by itself. The picture holds the whole history |
| 41 | A note opened in Claude Code (0.225.0) | Save a note with **!**, then press **Start in Claude Code** | Visual Studio Code comes forward with Claude Code's panel open and the note's words in its box, not sent |
| 42 | A note opened in Chat (0.225.0) | In **Settings**, on the **AI** tab, switch on **Open screen notes in Chat** (Chat itself on too). Save a note, press **Open in Chat**, and start the agent | The message box holds the note's words, and nothing has gone until you press **Send** |
| 43 | Large files kept small (0.226.0) | Open **Safe copies** and find **Large files, kept small in place**. Press **Keep them small**, then **Yes, keep them small**, with no game running | Each place says its size and the room it takes. Afterwards a line says how many files are kept small, and what they took and now take. Tests, the save explorer and **Check the copies** work as before |
| 44 | Mods' settings kept from an AI (0.226.0) | In **Settings**, on the **AI** tab, look at **Let AI read your mods' settings**, switch it **On**, and look at the lines under **AI programs** | It starts **Off**. Once on, the lines hold `--mod-settings`. Asked what a mod is set to, an AI names switches and numbers, and says the rest is hidden |
| 130 | The page list, one side at a time (0.253.0) | Look at the list on the left. Press **Agents**, **Games** and **Code**, then find three pages you use often | Each is where you would look for it, and no side is too long to take in |
| 131 | A page's key turns the list (0.253.0) | Press **2**, then **8**, then **Shift + Z**. Then press **Alt + T** a few times | The list turns to the side of each page you open. **Alt + T** turns it, and the page stays |
| 132 | Pages a game has nothing for (0.253.0) | On the **Games** side, choose RimWorld, then another game | Plans and Works in stages are there for RimWorld, and gone for the other |
| 133 | Every page at once (0.253.0) | On **Settings**, **Look and keys**, under **The page list**, press **Every page at once**, then **One side at a time** | All the pages show, each side under its name. Then the three buttons are back |
| 134 | Texts that want another look (0.253.0) | Press **1**. Under **Needs you**, press **Texts to look at again**, and answer one text on the page it opens | The number beside **Texts** in the page list, the one on Home and the texts shown agree, and each goes down by one after your answer |
| 135 | Going quietly while you play (0.253.0) | Start a game on your list with this window open, then open a page or two | Within about ten seconds the status bar says it is going quietly, and for which game. Pages open as fast as before. The words go a little after you close the game |
| 147 | A test row's line (0.253.0) | On **Tests**, read the lines under ten rows, then press one | Each line is true and plain. **About this**, on the right, tells the rest about that row |
| 148 | A version's line (0.253.0) | On **Changes**, press the line of your newest version, then of an older one | It says rightly whether each is in your game, and what waits for your word |
| 149 | An installed mod's line (0.253.0) | On **Mods**, **Installed and backups**, press a mod's line, then one of its tests to look out for | The line is about the version in your game, and the test opens at its row on Tests |
| 150 | When an error started (0.253.0) | On **Logs**, open an error you know and read **About this** | When it began fits what you remember, and nothing there claims a cause it can't know |
| 151 | The Mod list's words (0.253.0) | Open **Mod list**, **Edit the list**, and scroll both lists | It opens as fast as before. Only a few mods carry words, and the rows are no taller |
| 152 | The key there and back (0.253.0) | With a row chosen on Tests, press **Alt + V** twice | The first press goes to About this, the second back to where you were |
| 167 | The colours, folded (0.257.0) | Look at the panel on the right, then press **What the colours mean**. Press it again with **Enter** or **Space** | Closed, it is one line and easy to find. Open, it says what each colour means, and the panel looks tidier than before |

## Game files and the Timeline

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 137 | How long the game takes to start (0.253.0) | Choose RimWorld, open **Game files**, then **Starting up** | A chart of your starts, the newest in words above it, and any start that could not be timed with its reason |
| 138 | What you made (0.253.0) | On the same page, open **What you made** and press **Show in folder** on one | Your own creations are there with the right names and kinds, with pictures only where the game saved one, and the folder opens on that file |
| 139 | A game with neither (0.253.0) | Choose Ostranauts and open **Game files** | No tabs and no word about them: the page is as it was |
| 140 | A game's plugin switched off (0.253.0) | Switch the RimWorld tools plugin off, then open **Game files** with RimWorld chosen. Switch it on again | Both tabs go while it is off, and come back |
| 141 | A crash on the Timeline (0.253.0) | With RimWorld chosen, open **Timeline** at 6 to 9 December 2026 and press **Read this crash** on one | Each crash is on its day with one plain sentence. The full reading opens under it, and closes again |

## Search

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 142 | Finding a decision (0.253.0) | On **Search**, choose **Records** and type two or three words from something you decided weeks ago. Press a count, then a match | You find it without knowing the file, and what stands around it tells you enough |
| 143 | A card and a changelog entry (0.253.0) | There, open a card still waiting for you, then a changelog entry | The first opens on Decisions at that card, the second on Changes at its code |
| 144 | Your conversations (0.253.0) | On **Settings**, **Games**, switch **Your past conversations** on, then look for something you remember saying. Switch it off again | You find the words and who said them. Once it is off, Search says so and shows none |
| 145 | The switch for sessions (0.253.0) | Read **Let agent sessions search them too**, on **Settings**, **Games** | It is plain what a session could then see, and where that goes |
| 146 | Search with no game chosen (0.253.0) | Choose **D'thorga Tools**, and open **Search** | It opens, and finds your records |
| 166 | What you chose on a card (0.257.0) | With **Your past conversations** on, look on **Search** for a word from an answer you gave on a question card, with `kind:pick` before it. Press the match | It says **You, on a card**, and shows the question with what you chose. Opened, the agent's card stands just before it |

## Mod list

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 25 | A new subscription shows (0.217.0) | On **Mod list**, open **Edit the list** and switch one mod on without saving. Subscribe to a mod in Steam, wait until it is here, then press **Look again** | The new mod is in **Switched off**, and your unsaved change is still waiting |
| 27 | A mod's pages and numbers (0.219.0) | On **Mod list**, open **Edit the list** and choose a Workshop mod. Press **Open in the browser**, then **Copy link**. Paste the link into the filter above, then into **Go to anything** (**/**) | Its Workshop page opens in your browser. Both places find that mod by its link. A mod you hold two copies of lists both, and says which one the game loads |
| 28 | Settings in play (0.220.0) | On **Mod list**, open **Settings in play** and choose a mod you have changed settings of. Then open **What changed** and **Left behind** | The mod's values match its options in the game, each with what it started at. **What changed** names a change you remember making, near the right day. Every row under **Left behind** is a mod no longer on this PC |
| 29 | Settings in play, put back (0.220.0) | With the game closed, change one setting of a small mod in the game, close it, and let **Copy now** run. On **What changed**, press **Put it back as it was…** on that change, read it, and press **Yes, put it back** | The question names only what you changed. In the game the setting is as it was before |
| 48 | A sort with something missing (0.229.0) | On **Mod list**, open **Sort** and press **Sort: fewest moves**. If you can, do it once while Steam is downloading a mod that is switched on, and once after | Most times nothing new shows. If a mod's code could not be read, a red-edged panel above the moves says **This order is missing some rules**, and why; sorted again after the download, it is gone |
| 49 | A check with something missing (0.230.0) | On **Mod list**, open **What's wrong** and press **Check again**. If you can, do it once while Steam is downloading a mod that is switched on, and once after | Most times nothing new shows. If a mod's code could not be read, a red-edged panel above the lists says **This check is missing something**, and why, and it is not said again lower down; checked again after the download, it is gone |
| 30 | Earlier copies, kept small (0.221.0) | On **Safe copies**, with no game running, press **Pack the earlier copies**, then **Yes, pack them**. Afterwards press **Check the copies** | The line says what the copies took before and take now. Every copy is whole. The newest copy of each save is still a plain file |
| 31 | Backups, each file kept once (0.221.0) | On **Mods**, **Installed and backups**, press **Keep each file once** under the list, then the yes. Then open a mod's **Backups** | The size of the backups is far smaller, and every backup is still listed, with its changes |

## About

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 23 | Every licence text (0.216.0) | In the installed program press **I**, then the tab **Built with**. Open **In the program** and press any name | The main libraries are listed, then everything else it carries, in parts, and a press shows the licence in a window. **This version** says what the version brought |
| 84 | What the Companion says it is (0.243.0) | Press **I** and read the lines under the version, then the README's opening on GitHub | Both say agent sessions first and games second, in the same sentence, and it sounds right to you |
| 86 | Nothing asks for a gift yet (0.243.0) | On **About**, read **This version** to its foot | Nothing there speaks of giving, since no address is set |
| 164 | The Secrets tab (0.256.0) | Press **I**, then **Secrets**. Press one **Where secret … is**, then **Show me all** | It says how many there are and which you found. Where each one is stays folded until you ask |

## Drive space

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 103 | What fills a drive (0.247.0) | Press the backslash key, or **Drive space** under Tools. Choose D: | It says how full each drive is, and which is nearly full. D: shows what fills it, largest first, without waiting |
| 104 | Down to where it divides (0.247.0) | On D:, press the button that goes to where its room divides. Open a folder by its name, then go back up by the line above | Each level opens at once. You can tell where you are, and what takes the room, without help |
| 105 | A look at a whole drive (0.247.0) | On D:, press **Look now** | A bar shows how far it is, and it ends in well under a minute. **What changed** then says what grew and what shrank |
| 106 | Home's warning (0.247.0) | Press **1**. Read the line about D:, then press **Remind me in a week** | The line says how much is free. After the press it goes, and Home says nothing of D: |
| 107 | Names stay here (0.247.0) | On Drive space, press **Save a picture**, then open the picture | The sizes are there, and every folder's and file's name is covered |

## Settings

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 82 | A project that isn't a game (0.240.0) | Press **S**, open **Games**, press **Choose the project's folder…** and pick a folder of yours that is kept with git and not on your list yet | It says it was added, and its name is in the menu at the top. Choose it there: Home and Changes show its commits |
| 83 | The Guide on working together (0.240.0) | Press **F1**, search for **work together**, and open **Let agent sessions work together** | You could follow it from its words alone, and nothing in it assumes you know our repositories. **Copy the words for CLAUDE.md** is where it says |
| 58 | A setting that is a choice (0.235.0) | Press **S**, open **Folders and files**, and press **When an agent's check fails** | Five buttons in plain words, with the one in use marked. A press on another marks it, and **Use the default** puts the first back |
| 87 | The add-on for Visual Studio (0.242.1) | Close Visual Studio. Press **S**, and on the **Setup** tab, under **Your code editor**, press **Install the add-on** beside Visual Studio | Visual Studio's own installer opens and finishes with no "Package is corrupted". In Visual Studio, **Extensions** has **D'thorga** in it |
| 114 | The copies made before each install (0.249.0) | Press **S**, then **Backups and space**, and find **Copies made before each install**. Press **Show every copy** | It says how many copies there are and the room they take, in words that make sense to you, and each copy has its date |
| 115 | Keep repeated files once (0.249.0) | There, press **On: keep them once**, wait two minutes or so, and look again | The room taken falls a great deal, and it says every copy is kept this way. No copy is missing from the list |
| 116 | Thinning (0.249.0), once older copies could go | Press **Choose to thin them…**, type a wrong number, then **Keep them all**. Again with the right number only if you want them gone | The delete button stays off until the number is right, and it is plain which copies would go |
| 117 | The paid originals (0.249.0) | Read **Your paid pictures and sounds on GitHub** in the same panel | It says all are on GitHub, or names each that is not |
| 136 | Its switch (0.253.0) | On **Settings**, **Games**, find **Go quietly while a game runs**. Switch it off and on while a game runs | The status bar's words go, and come back |
| 153 | The theme changes each day (0.254.0) | Press **S**. On **Look and keys**, at **Change by itself**, press **Each day**. Tomorrow, after 4 in the morning, come back to the window | Today keeps its theme. Tomorrow another is there as you come back, and the status bar says **Today:** and its name |
| 154 | Surprise me (0.254.0) | There, press **Surprise me** six or seven times | A different ticked theme each time, none twice until all have come. **High contrast** never comes until you tick it |
| 155 | Keep, and not again (0.254.0) | With **Each day** on, press **Not** the theme **again**, then **Keep** the next one | The first brings another theme, and the old one's tick is gone. The second goes back to **Never**, and the status bar's words go |
| 156 | Each time it opens (0.254.0) | Press **Each time it opens**, close the window, and open it again. Then open a page with a chart | The window opens in another theme with no flash of the old one, and the chart has its colours |
| 165 | The smile, and the Play switch (0.256.0) | Press **Go to anything** and type **^,==,^**. Then press **S**, and on **Look and keys** turn **Play** off and type it again. Turn it on again | The dragon smiles and answers. With Play off nothing answers, and About, **Secrets** says it is off |

## On Linux

For a computer with Ubuntu, Debian or a system like them. [linux.md](linux.md) says how to start it.

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |

## Pictures

| # | What it shows | What to do | What passes |
| --- | --- | --- | --- |
| 57 | A picture of Designs in colour (0.234.1) | Press **Shift+L**, then **Save a picture**, then **Show it in its folder**, and open the picture | The scales, the crest and the small meters at the foot have the colours they have on screen, each tag such as **3 ready** is on one line, and the hint in the search box is faint |
| 22 | A picture with long buttons (0.215.1) | With **Follow along** on, put your editor's cursor in a method with a long history and wait for its entries in the panel on the right. Press **Save a picture**, then open the picture | The picture ends where the window does, with nothing past the panel on the right. Each entry, and each **backups from before this** button, wraps inside the panel as on screen |
| 75 | The code behind a change, drawn (0.239.0) | On **Changes** (**7**), press **Show the code for this version** on any version. Try **Wing**, **Hoard** and **Rose window** at the right of the row. Then press a piece of the picture, and press **O** | It opens on a picture of the change, with what it says beneath. The three draw the same files. Pressing a piece opens that file's code, with the picture as a strip above it and the file lit; **O** brings the picture back |
| 76 | The versions as eggs (0.241.0) | Press **7** and look at the picture above the versions, then press an egg, then a nest at the side | You can tell large versions from small and what each held without reading. The egg takes you to its version, and the nest turns the page |
| 77 | The mods as rivers (0.242.0) | Press **8** and look at the chart, then press a mark, then a mod's name | You can tell which mods were busy and when without reading. The mark takes you to that day, and the name shows that mod alone |
| 78 | A day, mod by mod (0.242.0) | On the **Timeline**, look at a busy day under **Day by day** | Its own river shows when in the day things happened, the counts beneath are easy to read, and each mod's facts stand together |
| 94 | Folding the large pictures (0.245.0) | Press **7**, then **Fold the eggs away**. Press **8** and do the same with the chart. Then press **S**, and on **Look and keys** try the three choices under **The large pictures on Changes and the Timeline** | Each page goes straight to its list, and the button brings the picture back. After each choice, both pages open the way it says |
| 95 | The first close (0.246.0) | Close the window with its cross. Answer the question it asks | It asks once: stay by the clock, or close altogether. After **Stay by the clock**, its icon is at the end of the taskbar, or behind the small arrow there. A second close asks nothing |
| 96 | The icon by the clock (0.246.0) | With the window closed, click the icon. Close the window again, then right-click the icon and press **Quit** | The click opens the window. **Quit** ends it, and the icon goes. Starting the Companion while it is by the clock opens the same one, never a second |
| 97 | A note by e-mail (0.246.0) | On Settings, **Going online**, set up **A note by e-mail**, and press **Send me one now** | The note reaches your phone. **Say whether the phone made a sound**: only you can find that out. It says how many things wait, and nothing of what they are |
| 98 | A note by itself (0.246.0) | With something waiting on Home, leave the PC for a quarter of an hour, outside your quiet hours | One note comes, and no second within the hour. None comes while you use the PC |
| 99 | Start when you log in (0.246.0; named Start with Windows until 0.255.0) | On Settings, **Games**, turn on **Start when you log in**. Log out and in again | The icon is by the clock, and no window opened by itself |
| 100 | An update from the clock (0.246.0) | Leave the Companion by the clock while a newer version is published | Later, About names the newer version, and the icon is still there. Nothing was cut short |
| 101 | One command for your sessions (0.246.0) | On Sessions, open **Let your sessions work together** and read **One command** | You can tell the command from the lines below it, and that only one of the two is needed |
| 102 | How long the start takes (0.246.0) | Start the Companion twice, then open **About**, its speed tab | Its first line says how long it was until there was a window, and until the first page. The second start is no slower than the first |
| 108 | Closing and opening again (0.248.0) | Go to any page and pick something on it, such as a mod. Type a few words in a note without sending them. Close the window, then open it again | You are on the same page with the same thing picked, and your words are in their box. The line at the top names the page with your words |
| 109 | A sudden end (0.248.0) | With words typed and not sent, end the Companion from Windows' Task Manager (**End task**), then start it again. A real power cut counts too | It opens where you were, says it ended suddenly, and **Go to Home** goes there. Your words are back |
| 110 | The line at the top (0.248.0) | Read it, press one of its page buttons, then **Got it** | You can tell at a glance what waits and where. The button goes to the words. After **Got it** it stays away until the next time the window opens |
| 111 | Changes not saved, and the file changed since (0.248.0) | On **Publish**, change a page's words without saving and close the window. Have a session, or your editor, change the same page file, then open the window | Both are shown and nothing was written over. It is plain what **Put my changes in** and **Let my changes go** each do |
| 112 | What is kept, and letting go (0.248.0) | On Settings, **Games**, find **Open where you left off** while something is half written. Press **Take me there**, come back, then **Let go** | The list names each thing so you know it. **Let go** asks first, and then the thing is gone from its box too |
| 113 | The two switches (0.248.0) | Turn **Open on the page you left** off, go to another page, and close and open the window. Then turn it on again | It opens on Home while the switch is off, and where you were once it is on |
