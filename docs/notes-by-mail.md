# A note by e-mail when something needs you: design record (31 Dec 2026)

**Status (31 Dec 2026): built in Companion 0.246.0 with kit 1.384.0** ([what building it changed](#what-building-it-changed)). It is slice sq-s7.1 in phobos-rimworld's `config/designs/sq.json`. The idea is the
owner's: "one of them is the end-user making use of the free SMTP features of Google GMail, I believe." Then by card, the same day: "**Yes, go**", and which
account sends it: "**Let each person choose**".

Marks: **[O]** the owner's words or choice, **[C]** a maker's own page, read this day, **[R]** others' reports, **[A]** the agent's choice, to revise.

## Read this first (gotchas)

- **It needs no phone app.** The phone's own mail app shows the note, on Android and iPhone alike.
- **Whether Gmail's phone app alerts you to mail you sent yourself is not known.** No maker's page was found that says so, and reports conflict [R].
  A second account that writes to your usual one avoids the question, so the window recommends it.
- **A Gmail app password opens the whole account** [C, [Google](https://support.google.com/accounts/answer/185833)]: "permission to access your Google
  Account". No send-only kind is offered. A second, empty account holds nothing to lose.
- **An address of your own with a plus in it may be worse.** Google says mail to your own alias skips the inbox
  [C, [Google](https://support.google.com/a/answer/1703601)]; whether that covers a plus was not confirmed.
- **Outlook.com and Hotmail cannot send this way**: Microsoft ended passwords for it in September 2024 [C]. They can receive.
- **"At once" is never promised.** Android may hold mail back on a phone lying still [C, [Google's advice to
  makers](https://firebase.google.com/docs/cloud-messaging/android-message-priority)].

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Leave the PC working, and hear when it waits on them |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | They no longer look in to see whether anything stands still |
| What outside it notices? | Their mail provider, which can read the note |

**Risk: high** [A], for one reason: it keeps a password that may open a mail account. So it starts off. The password lies in the system's own key store,
where the AI services' keys are, never in a file, a log, a backup or a screen note.

## The choices

| # | The choice | Whose |
| --- | --- | --- |
| SQ37 | **Off until switched on**, with a row of its own in Going online: a new kind of call, and the first that says something about the person by itself. Its row says exactly what is sent, to whom | O, A |
| SQ38 | **Either account may send.** The window recommends a second one, made only for this, and says each one's catch beside it | O |
| SQ39 | **Buttons for the providers that allow it**: Gmail, iCloud, Yahoo and Fastmail, each with its server filled in and a link to where its password is made. **Another** takes a server, a port and a name. Outlook.com stands greyed, with the reason | A |
| SQ40 | **Always locked on the way** (TLS). A server that offers no lock is refused, never sent to in the open | A |
| SQ41 | **The mail says how many, and nothing else** [O]: "3 things need you at your PC", with the time. No name of a session or project, no words of a question, no path | O, A |
| SQ42 | **One mail an hour at most** [O], and only when the count has gone up since the last. None while the person is at the PC, and none in quiet hours, which start at 10 pm to 8 am and are a setting | O, A |
| SQ43 | **Send me one now** proves the set-up, and is the first thing after the password. It asks whether it came and whether the phone made a sound, since the Companion cannot know | A |
| SQ44 | **Always the same subject**, so a mail program keeps them as one conversation. A mail cannot replace an earlier one | A |
| SQ45 | **A refusal by the provider is said on Home and in Settings, once**, with its reason in plain words. It is tried again at the next hour, never in a loop | A |
| SQ46 | **What counts** is what Home already counts as needing the person. One count, worked out in one place | A |
| SQ47 | **Remove takes the password out of the key store at once**, and says to end it at the provider too | A |

**The Companion must be running**, with its window or by the clock (sq-s3, built with this).

## What building it changed

- **SQ46: the count is the kit's**, `phone-summary needs`, not Home's. A phone will be told the same one. Home adds small notes of its own to its list,
  such as an update that is ready, which are no reason to call somebody back.
- **SQ42, "at the PC"** is a key or the mouse in the last ten minutes [A]. Somebody who said they are away gets the note at once.
- **What was dealt with is news again**: three told, two dealt with, one more comes, and a note goes.
- **Another PC's name** is in the subject once a PC has one (cc-s22).
- **The library is `lettre`**, with `rustls`, so no mail is ever written on an open line. Yahoo's and Fastmail's servers answer on the port that is
  locked from its first word, and so does Gmail's.
- **Whether a phone sounds** is still only the owner's to find out: row 97 of [the test list](test-list.md).

## The seven screen lines (`rules/designs.md`)

| Line | How it is met |
| --- | --- |
| Named parts | One panel, **A note by e-mail**, with three named steps: who sends, who receives, try it |
| No colour alone | Each step has a tick or a dash, and words |
| Figures whole | "Last sent today at 2:10 pm: 3 things" |
| A step shows its answer | "Sent. Did it reach your phone?" |
| One name for each thing | "A note by e-mail" here, in Going online and in the Guide |
| Keys shown | Plain buttons and boxes |
| An empty screen says what next | "Nothing is set up. Choose who sends it" |

## What it changes elsewhere, in the same commit

- [privacy.md](privacy.md): the third exception to "sends nothing about you by itself", and a row in its table.
- `AGENTS.md`: "Nothing is ever sent about the person by itself", with its list of exceptions.
- `companion_core::online::KINDS`, the window's words, and the Guide's Going online entry, together, with a Guide entry of its own.
- `THIRD_PARTY_NOTICES.md`, if a library sends the mail.

## Thought through ahead

- **The provider ends app passwords.** Google calls them not recommended, and its page names no end [C]. The other providers and *Another* still work.
  Signing in to Google instead needs Google's review of the program, a home page and a video [C], so it is left for later.
- **A PC with no network**: nothing is kept to send. The next hour's count is the true one.
- **Two PCs with one account**: each sends its own count, and its subject names the PC once records do (cc-s22).
- **Somebody else reads the mail**: they learn that a PC waits on its owner, and how much.
- **Linux**: a desktop has a key store; a box with no screen may have none, and then this stays off there.

## What the providers allow [C]

| Provider | A password for this? |
| --- | --- |
| Gmail | Yes, once two-step login is on. Not with Advanced Protection. A changed account password ends it. 500 mails a day |
| iCloud | [Yes](https://support.apple.com/en-us/102525), with two-factor login |
| Yahoo | [Yes](https://help.yahoo.com/kb/SLN15241.html), but "aren't available for all accounts" |
| Fastmail | Yes, not on its Basic plan. **It can be limited to mail alone** |
| Proton | [Only](https://proton.me/support/smtp-submission) a paid plan with a domain of one's own |
| Outlook.com, Hotmail | No |

**Other ways looked at, none chosen**: a Discord channel's own address for posting (anyone who has it can post), a Telegram bot, ntfy, Matrix, a
calendar's reminder.
