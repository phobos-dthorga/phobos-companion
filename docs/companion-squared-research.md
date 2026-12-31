# Reaching the Companion from a phone: what was found (31 Dec 2026)

**Status (31 Dec 2026):** research for [companion-squared.md](companion-squared.md). Read on this day by several agents, then the parts the design
stands on were read a second time by one that had not seen the first. Nothing was built or tried.

Marks: **[C]** the maker's own page or code, **[R]** somebody's report, **[A]** the agent's view. **Prices are in US dollars.**

## Read this first (gotchas)

- **A phone can reach a PC at home with no server of ours** [C]. The relay in between cannot read what passes.
- **The free relays are not for us to hand to strangers without asking** [C]: "development and hobby use only".
- **A closed app is hard to wake.** Android lets it look every 15 minutes at best, and far less often on a phone lying still [C].
- **Google will ask every maker to register, for apps outside its store too**, from 2027 [C]. No date for Australia was found.
- **Apple may refuse an app that needs another program** [C, rule 4.2.3]. A page on the Home Screen avoids Apple's review.
- **Talking to one session from a phone exists already**, from the makers. Showing the whole house was not found.

## Ways home

| Way | What it gives | What it costs | Catch |
| --- | --- | --- | --- |
| **[iroh](https://docs.iroh.computer/concepts/security-privacy)**, a library in Rust | Two devices find each other by key, encrypted end to end. A relay helps where a direct link fails: it sees addresses, times and sizes, and cannot read the rest [C] | The library is free (MIT or Apache 2.0), 1.7.0 on 10 Dec 2026 [C] | [Public relays](https://docs.iroh.computer/iroh-services/relays/public): "suitable for development and hobby use only", "We recommend against using public relays for sensitive or confidential data", no promise of being up [C]. [Paid](https://www.iroh.computer/pricing): $19 a month and usage, on shared relays; $199 more for one's own [C]. Or run one: it needs a server and a name |
| **[Tailscale](https://tailscale.com/pricing)**, already on many PCs | A private network of the person's own devices | Free for a few people, not for trade [C] | A second app on the phone, always on |
| **The same Wi-Fi** | Nothing leaves the house | Nothing | Android 17, iOS and Windows each ask the person's leave [C] |
| **A sealed note** in the person's own storage | Works while the PC is off | Nothing | One way, and as old as its last writing. Google Drive, Dropbox and a private GitHub repository can each hold it [C]; iCloud from Windows was not confirmed |
| **A public address** (ngrok, Cloudflare Tunnel, Tailscale Funnel) | Easy | Varies | **Not for us** [A]: anybody can knock |
| **Waking a sleeping PC** | | | Needs another device at home that is always on. Not designed |

**iroh's own words**: a direct link works "roughly 9 out of 10 times", and its fastest opening is open to replay, so orders must not use it [C]. It
runs in a browser too, always by a relay [C].

## Waking the phone

| Way | Server of ours? | Who can read it | Catch |
| --- | --- | --- | --- |
| **The app looks for itself** | No | Nobody | ["A minimum interval of 15 minutes"](https://developer.android.com/reference/androidx/work/PeriodicWorkRequest) [C]. [On a phone lying still](https://developer.android.com/training/monitoring-device-state/doze-standby) it waits for windows that grow rarer; an app unused for 8 days is held to once a day [C]. The person can exempt it, and a widget in use does too |
| **The PC sends through Google's service**, with a key pair of its own | **No** | Nobody; Google sees that something was sent [C, the design] | [A library](https://codeberg.org/UnifiedPush/android-embedded_fcm_distributor) does it, with no Firebase project and no secret of ours [C, its code]. **No page of Google's describes it for apps.** Others showed it on emulators only [R], and one report says an address like it stopped answering [R]. **To be tried on a real, sleeping phone first** |
| **[ntfy](https://docs.ntfy.sh/publish/)** | No | Its server and Google: ["the full message content"](https://docs.ntfy.sh/privacy/) [C] | Another app. 250 notes a day free. The topic's name is the password. "3 things need you" is safe to send |
| **[Pushover](https://pushover.net/pricing)** | No | Can be locked end to end [C] | Another app, $4.99 once for each kind of phone |
| **A relay of ours** | **Yes** | Nobody, if we lock it | Small: Cloudflare's free tier takes 100,000 requests a day [C]. Someone must keep it alive |
| **A Home Screen web page** | No | Nobody [C, the design] | The page's own way, on iPhone from iOS 16.4 [C]. No widget |

**So an earlier record was wrong**: [money-research.md](money-research.md) called a note to a phone a thing that must cost us a server. It need not.

**E-mail from the person's own account** was the owner's idea, and was not in this list. It needs no server of ours and no app. What the providers allow,
and its two catches, are in [notes-by-mail.md](notes-by-mail.md).

## Android

- **[Tauri](https://v2.tauri.app/) makes Android apps on Windows** [C]: 2.13.1 is the stable one; Android 7 and later. Its own plugins show
  notes, read a square code and ask for a finger, and **none of them works in the background** [C]: that part would be Kotlin of ours.
- **This PC has Android Studio, and lacks Rust's Android parts and platform 36** [C], which [Google Play asks for](https://developer.android.com/google/play/requirements/target-sdk).
- **[Google's registration](https://developer.android.com/blog/posts/android-developer-verification-2027)**: "global rollout will begin in January 2027"
  with seven app stores, then every way of installing, "over several months" [C].

| Way of registering | Cost | Reach |
| --- | --- | --- |
| [Limited](https://developer.android.com/developer-verification/guides/limited-distribution) | Free; a payments profile with a legal name and address | "up to 50 devices" that each said yes [C] |
| [Full](https://developer.android.com/developer-verification/guides/faq) | $25 once | Anybody |
| None | | An "advanced flow": a set-up done once, then a day's wait [C] |

- **Google Play itself** adds: a legal name shown, and 12 people trying it for 14 days first [C].
- **F-Droid** takes no app with Google's push service in it [C]. **Obtainium** installs straight from GitHub's releases.

## iPhone

| Way | What it needs | Catch |
| --- | --- | --- |
| **A Home Screen web page** | Nothing from Apple | Somewhere to serve it from; it reaches home by a relay only |
| **TestFlight** | [$99 a year](https://developer.apple.com/programs/enroll/) | Each build lasts ["up to 90 days"](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/) [C] |
| **The App Store** | The same, and the person's legal name as the seller [C] | [Rule 4.2.3](https://developer.apple.com/app-store/review/guidelines/): "Your app should work on its own without requiring installation of another app to function" [C]. No case found of it used against a PC program. **Rule 4.2.7(a) asks apps that mirror a program to stay on the local network**; whether this app is one is unclear [A] |
| **Another store** | An order of Australia's Federal Court of 22 Oct 2026, from 1 March 2027 [R] | Apple asked for more time or a halt. **The outcome was not found** |

**No Mac is needed to build**: GitHub's own Macs are free for public repositories [C]. Finding a fault without one is the hard part [A].

## What others show on a phone

| Tool | What it does there |
| --- | --- |
| **[Claude Code's Remote Control](https://code.claude.com/docs/en/remote-control)** | One session, from Claude's app: read it, write to it, answer its questions and permissions, which stay open until answered. VS Code sessions too. On Pro, Max, Ultra, Team and Enterprise. While joined, the conversation "is stored on Anthropic servers" [C] |
| **Codex**, through ChatGPT's app | The same for Codex [C] |
| **Happy, Paseo, HAPI, Orca, CloudCLI, Paradev** and others | Sessions of several programs, some by an encrypted relay [C]. Each speaks to sessions |
| **amux, Kilo, Zaivern Code** | A piece each: a board, a morning summary, claims [C] |

**Not found on any phone**: the line for heavy checks, claims, landings, held questions and the night's story together. **Look again before
saying so in public** [A].

**Remote Control leaves two things a program may use** [C, [its variables](https://code.claude.com/docs/en/env-vars)]: a session's hooks are told its
remote ID, "so a script can link back to the session", and a file that says somebody is at the PC, which quiets its notes. **Not confirmed**: that a link
opens the app, or that VS Code's sessions are given the ID.

## Others' faults, and the rule each gave us [A]

| What happened | Our rule |
| --- | --- |
| OpenClaw, 2026: a stolen token opened the whole PC, and 135,000 copies stood open to the internet [R] | No open port, no password that works if copied |
| OpenCode, 2026: a local web server let any web page run commands [R] | No web server on the PC |
| CloudCLI and Cline's Kanban, 2026: orders passed to a shell [R] | A short fixed list of orders, never a shell |
| Paseo, until October 2026: a relay's old messages could be sent again [R] | Every order is used once |
| Bambu Lab, 2023: a cloud fault started old print jobs again, on empty printers [R] | An old answer asks again |
| Tools with one login for everybody [R] | A key for each phone, and Remove |

## Not confirmed

- A date for Australia in Google's plan, and how the court's order stands.
- Whether iroh's makers mind a free program's strangers on their relays: **ask them** before anybody else is given it.
- Whether the PC can wake a sleeping phone through Google's service with no server (above).
- How often a real phone lets the app look, and what it costs its battery. Only the trial can say.
