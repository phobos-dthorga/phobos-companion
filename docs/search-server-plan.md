# The Reading Desk: a used small office PC that searches papers, logs and code

**Status (2 Jan 2027): a plan. Nothing is bought or built, and four questions wait on the Decisions page.** It is proposal 2 of
[search-servers.md](search-servers.md), which has the other three, the software compared and how the Companion would ever connect.

**In short: $425, or $724 with a new UPS, and about $36 a year in power.** One weekend gives you searchable papers; logs and code follow when that is quiet.

Marks: **[C]** a maker's own page or repository. **[R]** reported by others. **[S]** a shop's page. **[L]** a shop price in a search result: check it.
**[A]** the agent's view or sum. Prices are Australian dollars, looked up on 2 Jan 2027.

The owner, 2 Jan 2027: scanned papers, logs and code, "all three at once, if reasonable". **It is, with 16 GB.** They go on one at a time, so
that when something breaks you know which one did it. The steps are in [The first weekend](#the-first-weekend).

## Gotchas first

- **VictoriaLogs throws logs away after 7 days** unless told otherwise [C]. Set how long before the first log goes in.
- **Zoekt's pages name no login of any kind** [C]. Let only the server itself reach it, and go in through SSH.
- **Docker's open ports can pass the firewall by** [A]. Give each service an address to listen on, and test from another PC.
- **An export from Paperless goes back only into the same version** [C]. Write the version beside each backup.
- **Paperless does not notice new files on a network folder** until you set `PAPERLESS_CONSUMER_POLLING_INTERVAL` [C].
- **You need something that scans.** A flatbed, an office scanner or a phone's scanning app will all do. None is in the price.

## Parts

| Part | Price | What was found |
| --- | --- | --- |
| Dell OptiPlex 7090 Micro: i5-11500T, 16 GB, 256 GB SSD, grade A, used | [**$425**, in stock, post free](https://www.australiancomputertraders.com.au/dell-optiplex-7090-micro-intel-i5-11500t-1.50ghz-1) [S] | A year's warranty, 30 days to change your mind. The same PC was [$649](https://www.recompute.com.au/dell-optiplex-7090-micro-desktop-intel-core-i5-11500t-16gb-ram-256gb-ssd-wi-fi/) elsewhere [S] |
| UPS, 900 VA, sine wave, with USB | [**$299**, in stock](https://www.umart.com.au/product/cyberpower-pfc-sinewave-series-900va-540w-10a-tower-ups-with-lcd-and-6-au-outlets-cp900epfclcda-59565) [S] | **NUT's list names its 1500 VA sister, not this one** [C]. Free, if a UPS you own has room and a free USB port |
| Network cable, screen and keyboard for a day | Yours | The screen and keyboard go back once SSH works |
| **Total** | **$724, or $425 with your own UPS** | |

**Not needed at first:**

- **More memory.** The same shop fits 32 GB for $135 more [S]. The sum below says 16 is enough.
- **A bigger disk.** The shop fits 1 TB for $260 more; [the disk alone is $219](https://www.umart.com.au/product/kingston-1tb-nv3-pcie-gen4-m-2-2280-nvme-ssd-snv3s-1000g-80519) [S],
  up from $199 the day before. Only the shop's way needs no small screws.

**Another PC will do**, if it has 16 GB and a processor of about this age. A Lenovo ThinkCentre M70q with 16 GB was listed
[from $399](https://www.australiancomputertraders.com.au/desktop-computers/desktop-pcs/?offset=72) [L].

## Does it fit in 16 GB?

| What runs | Quiet | Busy | Where the figure is from |
| --- | --- | --- | --- |
| Debian, Docker, NUT | 1 GB | 1 GB | [A] |
| Paperless-ngx with PostgreSQL and Valkey | 2 GB | 4 GB | 1 to 2 GB idle [R]; reading pages, two at a time [A] |
| VictoriaLogs | 0.5 GB | 2 GB | Held there with `-memory.allowedBytes` [C], with some over [A]. **By itself it may take 60% of all memory** [C] |
| Zoekt | 0.3 GB | 1 GB | [1.2 times the code](https://github.com/sourcegraph/zoekt/blob/main/doc/faq.md) [C]: 133 MB of text makes 160 MB. More while it indexes [A] |
| **Together** | **about 4 GB** | **about 8 GB** | |

**About half stays free**, which Linux uses to keep files ready. Meilisearch fits later too, with a cap of 2 GB.

## Does it fit on 256 GB?

| What lies there | Room | Where the figure is from |
| --- | --- | --- |
| Debian, Docker and the programs | 20 GB | [A] |
| 10,000 scans, each kept as scanned and as searchable | 40 GB | 2 MB each, twice [A] |
| The newest Paperless export, before it is copied off | 40 GB | As large as the papers [A] |
| Logs | 20 GB | A limit you set [C]. At [10 times smaller](https://docs.victoriametrics.com/victorialogs/) [C], about 200 GB of logs as written |
| Code: copies of the repositories, and the index | 3 GB | 2.2 GB of history, measured; the index is 3.5 times the text, about 0.5 GB [C] |
| **Together** | **about 123 GB** | of about 238 GB that Linux sees |

**Start with a year of logs and the 20 GB limit**, whichever comes first. VictoriaLogs keeps at least the last two days, so it can pass the limit a little [R].

## Each of the three

| | Paperless-ngx | VictoriaLogs | Zoekt |
| --- | --- | --- | --- |
| For | Scans, manuals, data sheets, letters | What the server, the NAS, the router and a PC write as they work | Every repository at once, by letters or a pattern |
| Runs as | Docker, from [its own script](https://docs.paperless-ngx.com/setup/) [C] | [One program or one container](https://docs.victoriametrics.com/victorialogs/quickstart/) [C] | [One container, or two Go programs](https://github.com/sourcegraph/zoekt) [C] |
| Port | 8000 | 9428 | 6070 |
| Who gets in | Its own login | **No login until you set `-httpAuth.username` and a password** [C] | **Only the server itself**; you, through SSH |
| Set at the start | `PAPERLESS_TASK_WORKERS=2`, `PAPERLESS_THREADS_PER_WORKER=2`, your papers' language | `-retentionPeriod=1y`, `-retention.maxDiskSpaceUsageBytes=20GB`, `-memory.allowedBytes=1GB` | The index's folder, and a job each night that fetches and indexes |
| What to copy off | Its export: papers, tags and database | Each day's snapshot, if the logs matter to you | Nothing: it is made again from the repositories |
| If it goes wrong | Import the export into the same version | Start it empty | Delete the index and build it again |

**Is it worth it?** [A] Paperless is, from the first week. VictoriaLogs is once two or three machines send to it. **Zoekt is for the pleasure of it**: the
Companion already searches our code in about a millisecond.

## What stays as it is

- **Teaches:** Debian as a server, services, containers, NUT, certificates, restoring a backup.
- **Security updates** come until [August 2028, and with long-term support until June 2030](https://www.debian.org/releases/trixie/) [C].
- **The Companion** needs none of it, and nothing in it changes. A link between them is open question 5.
- **Room to grow:** two M.2 slots, a 2.5-inch bay, up to 64 GB [R].
- **Noise:** ["not silent, but it is very quiet if working from 1M away"](https://www.servethehome.com/dell-optiplex-7090-micro-review-slightly-updated-iteration-intel/4/);
  its fan speeds up under long, full work [R]. Reading a large pile of scans is such work, so leave that for when you are out of the room [A].

## The first weekend

**Only the first step of each day needs lifting or reaching.** The rest is typing, from your own chair. Stop after any step: each leaves something that works.

**Before it: no money yet**
1. Answer the four questions on the Decisions page. They settle the place, the UPS and where backups go.
2. Put ten papers aside to scan: one faint, one with a table, one of several pages.

**Saturday: a server that looks after itself**
1. Stand the PC in its place. Plug it into the UPS's battery side and the network, with a screen and a keyboard for today.
2. **Look at it before wiping it**: does Windows start, and say 16 GB and 256 GB? The 30 days to send it back begin now.
3. Install Debian 13 with SSH and no desktop. **Encrypt the disk?** Then it asks for a password after every power cut, and does not come back by itself. Your papers
   will lie there, so the lean is yes [A].
4. Turn on automatic security updates and the firewall. Give it a fixed address on your network. Work by SSH from here, and take the screen away.
5. Install NUT and tell it which UPS. Set the PC's firmware to start when power returns. **Then pull the UPS from the wall** and watch the PC shut itself down.

**Sunday: Paperless, and nothing else**
1. Install Docker, then Paperless-ngx with its own script. Write down the version.
2. Scan the ten papers into its folder. Search for a word from each. The faint one tells you what your scanner must do.
3. Set a job for each night: export, then copy the export to the backup place.
4. **Restore that copy on another machine**, in the same version. Until this worked once, you have no backup.
5. With a phone off Wi-Fi, check that nothing answers from outside.

**A week or two later: VictoriaLogs**
1. Start it with its limits, its password and only your home network's address.
2. Send it the server's own log first. Then one more machine at a time: [it takes syslog, journald and the usual collectors](https://docs.victoriametrics.com/victorialogs/data-ingestion/) [C].
   How a Windows PC sends its logs was not checked.
3. After two days look at the disk and the memory, and compare them with the sums above.

**When that has been quiet for a week: Zoekt**
1. Give the server a key to GitHub that can only read, for private repositories.
2. Fetch the repositories, index them with `zoekt-git-index`, and start the web page on the server's own address, `127.0.0.1`.
3. Open it through SSH from your PC. Set the nightly job.

**Meilisearch waits.** It comes only if the Companion is to talk to the server.

## Care

| When | What | About |
| --- | --- | --- |
| By itself, each night | Security updates, the export, the copy, Zoekt's index | |
| By itself, when it fails | **A message to you.** A backup that stops in silence is the common way to lose one [A] | |
| Each month | Read Paperless's release notes, see that last night's copy is there, then [`docker compose down`, `pull`, `up -d`](https://docs.paperless-ngx.com/administration/) [C] | 20 minutes [A] |
| | VictoriaLogs and Zoekt: the newer version, one at a time | 10 minutes [A] |
| | Room on the disk, memory, and a restart if Debian asks for one | 5 minutes [A] |
| Every three months | Restore one paper from the copy. Pull the UPS from the wall | Half an hour [A] |
| Each year | Dust. Ask whether each of the three is still used, and switch off what is not | |
| Every three to five years | The UPS's battery [A] | |

**If you miss a month or three, nothing breaks.** The security updates of Debian come by themselves; those of the three wait for you, and no door to them stands open.

## Open questions

Questions 1 to 4 are on the Decisions page since 2 Jan 2027.

1. Where would it stand?
2. How quiet must it be?
3. Which NAS is there, and may the backups go to it?
4. Is a UPS free whose USB port can talk to the server? **Look it up on [NUT's list](https://networkupstools.org/stable-hcl.html) first.** One whose USB goes to
   another computer can still serve: that computer tells the server.
5. Should the Companion's side be designed now, or after the server has run for a month? (Lean: after.)

Answered, 2 Jan 2027: which is searched first? All three, if reasonable; then one at a time, papers first.
