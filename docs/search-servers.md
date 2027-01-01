# Search servers: four proposals for a hobby build

**Status (1 Jan 2027): proposals only. Nothing is bought, built or decided.** Prices are Australian dollars, looked up today.

**The answer.** The Companion does not need a server: its own Search answers in about 2 ms ([later.md](later.md)). Build one for the
pleasure of it. **Start with a used small office PC running Debian, Meilisearch and Paperless-ngx (proposal 2), about $724 with a UPS and
about $36 a year in power.** Paperless-ngx gives it a real job at once: scans and manuals you can search. Meilisearch is the
engine the Companion could talk to later. Nothing needs assembling.

Marks: **[C]** a maker's own page or repository, read today. **[R]** reported by others, or a maker's page seen only through a search
result. **[S]** a shop's page, read today. **[L]** a shop price in a search result, page not opened: check it. **[A]** the agent's view or sum.

## Read this first (gotchas)

- **Memory is very dear now.** One 16 GB stick of DDR5 ECC was listed at [$1,199](https://www.scorptec.com.au/product/memory/ecc-memory) [L].
  Buy a machine with its memory in.
- **Never open a port to the internet.** Of 6,185 exposed Elasticsearch servers in one study, 6,055 held a ransom note
  ([report, May 2026](https://securityaffairs.com/192711/cyber-crime/the-hidden-ransomware-economy-running-on-exposed-databases.html)) [R].
- **Some engines start with no lock.** Qdrant "accepts requests from anyone who can reach it" until you set a key
  ([page](https://qdrant.tech/documentation/guides/security/)) [C]. Meilisearch demands a key only in production mode, and sends usage
  data unless told `--no-analytics` ([page](https://www.meilisearch.com/docs/resources/self_hosting/configuration/reference.md)) [C].
- **An index is a copy.** Back up the documents; the index can be built again [A].
- **A UPS alone is not enough.** The server must hear from it and shut itself down.

## What a server would truly add

| Use | Worth a server? [A] |
| --- | --- |
| Scans, manuals, data sheets and papers, read by OCR | **Yes, the best reason.** The Companion does none of this |
| Searching from several PCs, or a phone at home | Yes |
| Logs and figures from many machines | Yes, once there are several |
| Search by meaning, with a local model | Partly: a PC can do this too |
| Code, and the Companion's own records | Not at today's size (81 MB and 34 MB) |

## The software

**An MIT program may talk to every one of these** over the network. Packed inside the Companion, the GPL ones would bring GPL terms, and
Elastic's its own; the plan is never to pack one [A, not legal advice]. Versions and dates are from each project's GitHub page [C].

| Software | Licence | Memory and disk | Written in | Updating and backup | Health |
| --- | --- | --- | --- | --- | --- |
| **Meilisearch** | MIT; only sharding is [paid](https://www.meilisearch.com/docs/resources/self_hosting/enterprise_edition.md) [C] | Indexing takes up to two thirds of memory unless capped [C]. Memory of a third of the index size is [ample](https://www.meilisearch.com/docs/resources/internals/storage) [R] | Rust | `--upgrade-db` after a snapshot; an upgrade is ["not atomic"](https://www.meilisearch.com/docs/learn/update_and_migration/updating) [C] | 1.60.2, 17 Dec. New versions nearly weekly |
| **PostgreSQL + pgvector** | PostgreSQL licence | Small [A] | C | `pg_dump`; a big version needs a move [A] | PostgreSQL 19, Nov 2026 [R]; pgvector 1.0.0, Dec |
| **Manticore** | GPL 3 | [About 40 MB empty](https://manual.manticoresearch.com/Installation) [C] | C++ | Own backup tool [R] | 32.1.3, 20 Nov |
| **Typesense** | GPL 3 | [2 to 3 times the text, held in memory; 2 to 6 GB more for a built-in model](https://typesense.org/docs/guide/system-requirements.html) [C] | C++ | Not checked | 30.2, April |
| **Elasticsearch** | Source under AGPL or two others; the ready build under [Elastic Licence 2.0](https://www.elastic.co/pricing/faq/licensing): may be passed on, with [three limits](https://www.elastic.co/licensing/elastic-license/faq) [C] | [1 GB to try, 6 GB with its models](https://www.elastic.co/docs/deploy-manage/deploy/self-managed/install-elasticsearch-docker-basic) [C] | Java | Snapshots [A] | 9.6.0, 7 Dec |
| **OpenSearch** | Apache 2 | [1 GB heap by default; heap should be half of memory](https://docs.opensearch.org/latest/install-and-configure/install-opensearch/index/) [C] | Java | Snapshots [A]. Its sample set-up uses [demo certificates](https://docs.opensearch.org/latest/install-and-configure/install-opensearch/docker/) [C] | 3.10.1, 24 Nov |
| **Solr** | Apache 2 | Needs [Java 21](https://solr.apache.org/guide/solr/latest/upgrade-notes/major-changes-in-solr-10.html) [R] | Java | Not checked. [Listens only to its own machine at first](https://solr.apache.org/guide/solr/latest/deployment-guide/securing-solr.html) [C] | 10.1.0, Oct |
| **Zoekt** (code only) | Apache 2 | [Memory 1.2 times the code, disk 3.5 times](https://gerrit.googlesource.com/zoekt/+/6a12018b3558c8dc021f307c3e2db2a6f829f897/doc/faq.md) [C, an old copy] | Go | Build the index again | Active, no numbered releases |
| **Qdrant** (meaning only) | Apache 2 | [Vectors × dimensions × 4 bytes × 1.5](https://qdrant.tech/documentation/capacity-planning/) [R] | Rust | Snapshots [A] | 1.21.0, 21 Dec |
| **Quickwit** (logs) | Apache 2 | Not checked | Rust | Not checked | 0.9.3, Oct. Its team [joined Datadog](https://quickwit.io/blog/quickwit-joins-datadog), with no word on long upkeep [C] |
| **VictoriaLogs** (logs) | Apache 2 | [Runs on a Raspberry Pi](https://docs.victoriametrics.com/victorialogs/), the maker says [C] | Go | One program; copy each day's snapshot [C] | 1.57.0, 25 Dec |
| **Paperless-ngx** (documents) | GPL 3 | [No official figure](https://docs.paperless-ngx.com/setup/) [C]; about [1 to 2 GB idle](https://shop.zimaspace.com/pages/paperless-ngx-hardware-requirements) [R] | Python | Three Docker commands; [an exporter](https://docs.paperless-ngx.com/administration/) writes everything to a folder [C] | 3.6.3, 21 Dec |
| **SQLite + sqlite-vec** | MIT or Apache 2 | Smallest. No server | C | Copy one file | 0.1.9, March; **no changes since May** |

Sourcegraph is left out: its public code has been archived since 2024 [C].

**Why Meilisearch** [A]: a free licence, one program, words and meaning together, and a model that
[runs on your own machine](https://www.meilisearch.com/docs/capabilities/hybrid_search/how_to/configure_huggingface_embedder.md) [C].
PostgreSQL is calmer and teaches more that lasts.

## The four builds

Power is priced at **31.98 cents a kWh**, the highest of the five zones in the
[Victorian Default Offer for 2026-27](https://www.esc.vic.gov.au/electricity-and-gas/prices-tariffs-and-benchmarks/victorian-default-offer)
(the lowest is 25.96, GST included) [C]. **One watt all year costs about $2.80.**

| | 1. NAS | 2. Used office PC | 3. New parts | 4. Grand |
| --- | --- | --- | --- | --- |
| Cost, with UPS | $0 to $299 | **about $724** | about $2,134 | about $8,445 |
| Idle power | Little above today's [A] | [12 to 14 W](https://www.servethehome.com/dell-optiplex-7090-micro-review-slightly-updated-iteration-intel/4/) [R] | About 30 W [A, a guess] | About 85 W [A] |
| Power a year | Near nothing | About $36 | About $84 | About $238 |
| Noise | As now | Heard close by, quiet from a metre [R] | Depends on case and fans | Needs its own room |
| ECC memory | Depends on the model | No | The board family [takes it](https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b850m-plus/techspec/) [C]; the price rules it out | Yes, [in the main server](https://www.dell.com/en-au/shop/ipovw/poweredge-t160) [R] |
| Building it | None | **None as bought.** Opening it for a bigger disk: small screws not checked | **Fiddly**: small screws, tiny plugs, a cooler to press down | Heavy: rails and a rack UPS need two people |

**Disks that survive a power cut.** A drive with power-loss protection carries capacitors that finish the last write. Kingston's
[DC600M](https://www.kingston.com/datasheets/SEDC600M_en.pdf) has them [R]; the 480 GB was
[$525.80 plus shipping](https://www.newegg.com/global/au-en/p/0RM-001W-00779) [L]. A UPS and a backup are better value here [A].

**The UPS.** CyberPower's 900 VA sine-wave model is
[$299 and in stock, 7 minutes at half load](https://www.umart.com.au/product/cyberpower-pfc-sinewave-series-900va-540w-10a-tower-ups-with-lcd-and-6-au-outlets-cp900epfclcda-59565) [S].
NUT is the free program that hears a UPS and shuts Linux down. [Its list](https://networkupstools.org/stable-hcl.html) names the 1500 VA
sister, not this one; Eaton's 5S is on it with the top mark [C]. **If you own a UPS with a USB port, look it up there first.**

## Proposal 1: The Lodger (the NAS you own)

- **What:** Meilisearch in a container, perhaps Paperless-ngx too.
- **Check first:** the model (Control Panel, Info Center); whether Package Center offers **Container Manager**; free memory, 4 GB or
  more for both [A]. [This list](https://mariushosting.com/can-i-run-docker-on-my-synology-nas/) names the models that can [R].
- **Teaches:** containers, keys, backups.
- **To run:** a monthly update. Keep the index on the NAS's own disk, never on a network share [A].
- **Companion:** as proposal 2, more slowly.
- **Against it:** your files live there. An experiment should not share their house [A].

## Proposal 2: The Reading Desk (a used small office PC), recommended

- **What:** a refurbished Dell OptiPlex 7090 Micro, i5, 16 GB, 256 GB SSD,
  [$425](https://www.jbhifi.com.au/products/dell-optiplex-7090-micro-intel-i5-11500t-1-50ghz-16gb-ram-256gb-ssd-wi-fi-win-11-refurbished-very-good) [L],
  and the $299 UPS. Any office PC of its age with 16 GB will do.
- **Teaches:** Debian as a server, services, NUT, certificates, restoring a backup, search by meaning.
- **To run:** security updates by themselves, and a look once a month. Debian 13 has updates [until June 2030](https://www.debian.org/releases/trixie/) [R].
- **Companion:** an optional second engine for the sources you tick; results from any PC at home.
- **Room to grow:** two M.2 slots, a 2.5-inch bay, up to 64 GB [R].

## Proposal 3: The Workbench (new parts)

| Part | Price |
| --- | --- |
| Ryzen 5 7600 with cooler | [$281](https://www.umart.com.au/product/amd-ryzen-5-7600-6-core-am5-5-1ghz-cpu-processor-with-wraith-stealth-cooler-100-100001015box-68285) [S] |
| ASUS TUF B850M-PLUS WIFI7 board | [$328](https://www.umart.com.au/product/asus-tuf-gaming-b850m-plus-wifi7-am5-matx-motherboard-tuf-gaming-b850m-plus-wifi7-93654) [S] |
| 32 GB DDR5, not ECC | [$669, out of stock](https://www.umart.com.au/product/crucial-pro-32gb-2x16gb-overclocking-6000mhz-cl36-udimm-ddr5-ram-black-cp2k16g60c36u5b-78778) [S] |
| 1 TB SSD | [$199](https://www.umart.com.au/product/kingston-1tb-nv3-pcie-gen4-m-2-2280-nvme-ssd-snv3s-1000g-80519) [S] |
| 650 W power supply | [$128](https://www.umart.com.au/product/corsair-650w-rme-series-rm650e-fully-modular-cybenetics-gold-atx-3-1-power-supply-cp-9020302-au-82755) [S] |
| Case | [$229.90, out of stock](https://www.umart.com.au/product/be-quiet-pure-base-500fx-tempered-glass-atx-case-black-bgw43-64525) [S] |
| **Total** | **$1,834.90**, and the UPS |

- **Teaches:** choosing parts, tuning idle power.
- **To run:** as proposal 2.
- **Companion:** the same, with room for larger local models, Zoekt and VictoriaLogs.
- **New without the fiddly work:** an ASUS NUC 15 Pro [opens without tools](https://www.asus.com/ph/displays-desktops/nucs/nuc-mini-pcs/asus-nuc-15-pro) [C];
  [$699 bare, out of stock](https://www.umart.com.au/product/asus-nuc-15-pro-l6-tall-barebone-kit-intel-core-5-210h-rnuc15crhc500004i-86233) [S], memory and disk extra.
- **Honestly:** our records are too small to feel faster here [A]. Buy it for the building.

## Proposal 4: The Hall (the dream, priced honestly)

| Part | Price |
| --- | --- |
| Dell PowerEdge T160, the main server | [$4,872 as shown](https://www.dell.com/en-au/shop/ipovw/poweredge-t160) [S]; another build [$2,751](https://www.dell.com/en-au/shop/dell-emc-poweredge-tower-servers/sr/servers) [L] |
| Three used OptiPlex Micros, $425 each | $1,275 [L] |
| 18U cabinet, already assembled | [$999, out of stock](https://www.umart.com.au/product/ldr-assembled-18u-server-rack-cabinet-600mm-x-800mm-glass-door-pdu-wb-nc681815b-83113) [S] |
| 1500 VA rack UPS | [$1,299](https://www.umart.com.au/product/cyberpower-pro-rack-lcd-1500va-1500w-10a-2u-line-interactive-ups-pr1500ert2u-44228) [S] |
| **Total** | **$8,445**; the switch, shelves and disks are extra |

- **What:** OpenSearch across three machines, so one can die while search goes on. Paperless-ngx and backups on the T160.
- **Teaches:** clusters, rolling upgrades, monitoring, failing on purpose.
- **To run:** the most by far: every update, four times.
- **Companion:** nothing that proposal 2 lacks.
- **Power:** a T160 with another processor idled at [23.3 W](https://spec.org/power_ssj2008/results/res2024q2/power_ssj2008-20240406-01395-power.html) [R];
  three Micros add about 39 W; the rest is a guess for the switch and UPS.
- **Beware:** HPE's MicroServer Gen11 looks ideal, but a reviewer measured
  [49 to 54 dBA](https://www.servethehome.com/hpe-proliant-microserver-gen11-review-intel-xeon-broadcom/4/) [R].

## How the Companion would connect, safely [A]

- **The Companion stays whole without it.** If the server is off, it says so and uses its own Search.
- **Off until asked for.** You type an address and a key, then tick each source to send.
- **Private chats and agents' notes are never sent** unless you tick them yourself, by name, after a plain warning.
- **The Companion calls out; the server never calls in.** It can never run a command, approve, change a
  setting, publish or delete ([the list](linux-and-servers.md#what-must-never-be-possible-through-a-network-door)).
- **Two keys**: one that fills the index, kept on one PC, and one that only searches.
- **Answers are plain text**, never orders to an agent.
- **No door to the internet.** No port forwarded. Encrypted even at home; from away, only a private tunnel.
- **Agents on the same box use a separate account** from the search service.
- **The work**: Search's engine behind one interface, as [later.md](later.md) asks.

## The first weekend (proposal 2)

**Saturday**
1. Plug the PC into the UPS's battery side and the network, with a screen and keyboard for today.
2. Install Debian 13 with SSH and no desktop. An encrypted disk asks for its password after each power cut.
3. Turn on automatic security updates and the firewall. Work by SSH from here.
4. Install NUT. **Pull the UPS from the wall** and watch the PC shut down. Set the PC's firmware to start when power returns.

**Sunday**
5. Install Docker, then Paperless-ngx with its own script. Scan ten documents and search them.
6. Add Meilisearch in production mode, with a long key, `--no-analytics`, a memory cap and daily snapshots.
7. Load only public text. Try it by words, then with a small local model.
8. Copy Paperless's export and the snapshots to the NAS. **Restore one on another machine.**
9. With the phone off Wi-Fi, check that nothing answers from outside.

## Open questions

1. Which NAS model is it, and how much memory has it?
2. Is there already a UPS with a USB port, and room on it?
3. Which would be searched first: scanned papers, logs or code?
4. Where would it stand, and how quiet must it be?
5. Should the Companion's side be designed now, or after the server has run for a month? (Lean: after.)
