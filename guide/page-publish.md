---
title: Publish
kind: page
page: publish
go: publish
words: publish, workshop, steam, upload, gone, deleted, start over, still on steam, release, several, batch, all mods, page, description, page alone, change note, bbcode, public, private, steamcmd
see: task-publish-mod, task-publish-ai-text, task-publish-pictures, task-publish-several, task-publish-start-over, task-going-online, page-settings, task-ask-session, term-tool-lines
---
**Your mods' place on the Steam Workshop, and the steps to send them**, for every repository of the game that keeps a Workshop catalogue (`config/workshop-publishing.json`).

Each mod has a card, dependencies first, in three lines: its name and next step; the version here against the one on Steam; and its item number or **Not on Steam yet**, with its visibility. Choose one to see:

- **Workshop page**: the page's BBCode on the left and Steam's look on the right, with a byte counter and every problem the tools find. The page's own pictures show there from the repository's copy; a picture from anywhere else is named in a frame instead, since the Companion fetches nothing from the internet. **Save the page** writes the file in the repository, only when it has no problems. If the file changed since it was read here (a session may have edited it), nothing is written and a line says so. The AI can [propose a new text](task-publish-ai-text) to compare with yours.
- **Change note**: exactly what Steam will get with the next upload: every version since the last one sent.
- **On Steam**: the item, its visibility, tags, Required items, cover, any hold, and what is still to do on Steam.
- **Uploads**: each upload sent from this PC.
- **Gallery**: [choose and reorder screenshots](task-publish-gallery), inspect smaller copies, and send pictures alone or with the next version.
- **Pictures**: the pictures in the mod's Workshop description, each with what moved since it was drawn; [draw new ones beside them and use the ones you want](task-publish-pictures).

**Prepare** (**E**) writes the release notes and stages a checked copy, without reaching Steam. **Upload privately** or **Send the update** (**Shift + U**) and **Make public** (**Shift + M**) ask first; making an item public asks twice. **Send the page alone** (**Shift + U**) shows when only a mod's Workshop page or its pictures changed since Steam was sent them: [no new version is needed](task-publish-mod). **Send several at once** ({key:publish.several}) ticks the mods with a version waiting, shows what would go up, libraries first, and why any is left out, then [sends them on your yes](task-publish-several); while it is on, it takes the place of the cards and the mod in view. **Read Steam back** (**B**) reads your items' state from Steam's public pages.

**Is it still on Steam?** Each card says what Steam last said of its item: **On Steam**, **Gone from Steam**, **Not visible publicly: deleted, or private**, or **Steam did not say**, and who said it. **Check Steam as you** ({key:publish.check-steam}; Shift + K since 0.160.0, as Start the game took Shift + G) asks your own Steam client, which sees your private items too; it asks first, because Steam shows you playing the game for those few seconds. **Check public pages** reads Steam's public pages, which cannot tell a deleted item from a private one. A gone mod [starts over](task-publish-start-over) with **Start over** ({key:publish.start-over}).

**How uploads reach Steam** is one band at the top, in two groups: **Sending through**, with Send several at once beside it, and **Is it still on Steam?**, with its checks. **How these work** opens the longer explanations. **Sending through:** **The Steam client** (signed in, no password) or **SteamCMD** (its own window, where you type your login). Uploads can be switched off in **Settings**, on the **Publishing** tab; the whole page is the plugin **Workshop publishing**, [switched on or off](task-plugins) on the **Plugins** tab.

**Ask a session**, where you work with AI agent sessions, [asks whether the mod in view is ready](task-ask-session). It never uploads anything.

### Keys
- **Shift + W** opens Publish.
- **J** and **K** step through the mods.
- **R**, or **Look again**, reads the mods and the one in view again. Text, cards or a gallery order you have not saved stay, and a line says so.
- **O** opens the mod's item in Steam.
- **Y** uses the AI's proposed text, and **N** leaves it, while one is shown.
