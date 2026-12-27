# History: finished plans and handoffs

**This folder keeps documents whose work is done**, so the live docs say only what is true now. Nothing here is a rule or a
plan still to follow: read it to learn why something is as it is, or how it was first proposed. Started on 24 Nov 2026, in the
owner's docs rewrite (step 7).

- **What is true now** lives in the live docs: the rules in [`AGENTS.md`](../../AGENTS.md), how the code works in
  [architecture.md](../architecture.md), the decisions in [design-record.md](../design-record.md), how to use it in the Guide
  (F1 in the program), and what is still to build in [later.md](../later.md).
- **A document moves here when its work is built**, whole and unchanged (`git mv`), or, for a live doc that also holds reference
  or unbuilt plans, as the sections that are now history. Links to it are repointed in the same commit.
- **Never edit a document here to match the program as it is now.** Correct the live doc instead.

```mermaid
flowchart LR
  P[A plan or handoff] -->|built| H[docs/history/]
  P -->|decisions| DR[design-record.md]
  P -->|how it works| A[architecture.md]
  P -->|how to use it| G[The Guide]
  P -->|not built yet| L[later.md]
```

| Document | What it was | Moved |
| --- | --- | --- |
| [handoff-2026-11-10-mood-report.md](handoff-2026-11-10-mood-report.md) | A phobos-rimworld session's handoff proposing the colony mood report, built in 0.4.0 and 0.5.0 | 24 Nov 2026, whole |
| [shared-code-audit.md](shared-code-audit.md) | The audit of code written more than once, and its plan; built in 0.16.0 as `companion-core` and `src/lib/shell/` | 24 Nov 2026, whole |
| [cross-links-proposal.md](cross-links-proposal.md) | The cross-links proposal (N1 to N3, L1 to L5, S1 to S5), its order and where each build differed; built in 0.19.0 | 24 Nov 2026, from `cross-links.md` |
| [debugging-layer-1.md](debugging-layer-1.md) | The heap probe on RimWorld 1.7 and the plan for layer 1, Look inside; built in 0.41.0 | 24 Nov 2026, from `debugging.md` |
| [publishing-plan.md](publishing-plan.md) | The Publish page's planned layout, the rule changes, the build order and the planned-against-built table; built in 0.69.0 | 24 Nov 2026, from `publishing.md` |
| [handoff-2026-12-06-search.md](handoff-2026-12-06-search.md) | The handoff for Search, overview first, across the kit and the Companion; built in 0.160.0 with phobos-modkit 1.214.0 | 7 Dec 2026, whole (its two links to `search.md` repointed) |
| [handoff-2026-12-08-mod-review.md](handoff-2026-12-08-mod-review.md) | The handoff for the new-mods review, as a kit command and an own plugin; built in 0.161.0 (kit 1.216.0) and 0.162.0 (kit 1.218.0) | 10 Dec 2026, whole (its three links to the plugin documents repointed) |
| [handoff-2026-12-09-workshop-gallery.md](handoff-2026-12-09-workshop-gallery.md) | The handoff for Workshop gallery pictures sent from the Publish page; built in 0.166.0, with recovery after a failed reading in 0.166.1 | 10 Dec 2026, whole |
| [handoff-2026-12-06-save-sizes.md](handoff-2026-12-06-save-sizes.md) | The handoff for save sizes and what each mod holds, all four slices; built in 0.167.0 with phobos-modkit 1.225.0 | 10 Dec 2026, whole (its link to `save-explorer.md` repointed) |
| [plugins-design.md](plugins-design.md) | The plugins design as it stood: what the owner built before, the owner's answers, the four questions and each slice's story; slices 1 to 5 built in 0.133.0 to 0.137.0 | 23 Dec 2026, a whole copy of `plugins.md` before it was tightened |
| [plugin-abilities-design.md](plugin-abilities-design.md) | The plugin abilities design as it stood: what the older work had, the owner's answers, the four questions and the faults mended; slices 6 to 8 and the AI service built in 0.139.0 to 0.142.0 | 23 Dec 2026, a whole copy of `plugin-abilities.md` before it was tightened |
| [handoff-2026-12-08-batch-stall.md](handoff-2026-12-08-batch-stall.md) | The handoff for Send several at once stalling, and three other screen notes; A to E built in 0.165.1 and 0.165.2 (kit 1.221.0). F, a Stop button, is kept in [later.md](../later.md) | 27 Dec 2026, whole (its path to the brief repointed) |
| [brief-2026-12-08-publish-layout.md](brief-2026-12-08-publish-layout.md) | The design brief for the Publish page's layout, sent to ChatGPT; the layout was built in 0.173.0 | 27 Dec 2026, whole |
| [handoff-2026-12-14-workshop-picture-cards.md](handoff-2026-12-14-workshop-picture-cards.md) | The plan for Workshop picture cards from the Publish page; built in 0.177.0 to 0.180.0 (kit 1.241.0 to 1.253.0), and its fifth step in phobos-rimworld | 27 Dec 2026, whole |
| [handoff-2026-12-15-pictures-night-queue.md](handoff-2026-12-15-pictures-night-queue.md) | That plan's last slice, tiles with no picture sent to the night queue; built in 0.180.0 (kit 1.253.0) | 27 Dec 2026, whole |
| [later-2026-12-27.md](later-2026-12-27.md) | Everything proposed since 19 Nov 2026 with what became of it: the first build list, round two, retiring RimSort, going online and theming | 27 Dec 2026, a whole copy of `later.md` before it was cut to what is still to build |
