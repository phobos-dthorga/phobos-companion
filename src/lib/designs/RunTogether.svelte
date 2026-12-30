<script lang="ts">
  import { keptPlan } from "./desktopClient";
  import KeptNote from "../shell/KeptNote.svelte";
  import { toShowAtOnce, type KeptMark } from "../shell/desktopClient";
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started } from "../shell/progress";
  import type { Failure } from "../shell/types";
  import { thisPage } from "../shell/thisPage.svelte";
  import { readPlan } from "./desktopClient";
  import {
    askWords,
    clashKey,
    clashSlices,
    entryKey,
    inList,
    once,
  } from "./presentation";
  import type {
    Clash,
    DesignsList,
    Plan,
    PlanSliceRef,
    SameMod,
  } from "./types";

  /**
   * Run together (0.202.0; phobos-rimworld's slice ho-s4, HO4, HO6 and HO8 of its `docs/development/design-handoffs.md`): the
   * kit's `design-progress plan` across every repository that keeps design lists. One block per wave of slices that can be built
   * side by side, each slice with its project, and each clash as words under the slice it holds back. Ask a session sits beside a
   * wave and a clash, for the one question no list can answer: whether the designs agree in meaning. It only shows.
   */
  const { readsAgain, quietly, lockWhile } = thisPage();

  let { list }: { list: DesignsList | null } = $props();

  type Reading =
    | { state: "reading" }
    | { state: "ready"; plan: Plan }
    | { state: "failed"; failure: Failure };

  /** Each clash's kind, as a message key (written out, so the catalogue check finds each). */
  const KIND_WORDS: Record<string, string> = {
    after: "designs-clash-after",
    mod: "designs-clash-mod",
    files: "designs-clash-files",
    held: "designs-clash-held",
  };

  let reading = $state<Reading>({ state: "reading" });
  let progress = $state(started());
  let request = 0;

  /** When what is on screen was read, while it is the last answer kept and a fresh one is read (0.213.0). */
  let keptAt = $state<KeptMark | null>(null);
  lockWhile(() => keptAt !== null);

  async function load() {
    const mine = ++request;
    if (!quietly()) reading = { state: "reading" };
    progress = started();
    const kept = quietly() ? null : keptPlan();
    const old = kept && (await toShowAtOnce(kept));
    if (mine !== request) return;
    if (old) {
      reading = old.reading;
      keptAt = old;
    }
    const answer = await readPlan((m) => {
      if (mine === request) progress = heard(progress, m);
    });
    if (mine !== request) return;
    keptAt = null;
    reading =
      answer.state === "ready"
        ? { state: "ready", plan: answer.plan }
        : { state: "failed", failure: answer.failure };
  }

  /** The slices in words for Ask a session: IDs, records and rows. */
  function named(refs: PlanSliceRef[]): string {
    return refs.map((ref) => askWords(list, ref)).join("; ");
  }

  /** The slices that raise one mod, each with its wave, in words. */
  function sameModWords(shared: SameMod): string {
    return shared.slices
      .map((s) =>
        t("designs-same-mod-slice", {
          slice: `${s.repository} ${s.id}`,
          wave: s.wave,
        }),
      )
      .join("; ");
  }

  function kindWords(clash: Clash): string {
    return t(KIND_WORDS[clash.kind] ?? "designs-clash-other");
  }

  /** A clash a session can be asked about: one between two slices' designs. A claim held now is not a question of meaning. */
  function askable(clash: Clash): boolean {
    return clash.with !== null && clash.kind !== "held";
  }

  onMount(load);
  readsAgain(["everywhere", "own", "sessions"], load);
</script>

{#if keptAt}
  <KeptNote kept={keptAt} {progress} fallback={t("designs-plan-reading")} />
{/if}
{#if reading.state === "reading"}
  <ProgressBar {progress} fallback={t("designs-plan-reading")} />
  <Placeholder shape="rows" />
{:else if reading.state === "failed"}
  <FailurePanel failure={reading.failure} onretry={load} />
{:else}
  {@const plan = reading.plan}
  {#if plan.waves.length === 0}
    <p class="muted">{t("designs-plan-none")}</p>
  {/if}
  {#if (plan.sameMod ?? []).length > 0}
    <!-- Kit 1.295.0: a mod raised by two or more ready slices, said once per mod rather than under every slice. -->
    <section class="panel" aria-labelledby="same-mod">
      <h2 id="same-mod">{t("designs-same-mod-title")}</h2>
      <p class="small muted">{t("designs-same-mod-lead")}</p>
      <ul class="entries">
        {#each plan.sameMod ?? [] as shared (`${shared.repository ?? ""}/${shared.mod}`)}
          <li data-ask>
            {t("designs-same-mod-line", {
              mod: shared.mod,
              slices: sameModWords(shared),
            })}
            <AskSession
              about={t("designs-ask-same-mod", { mod: shared.mod })}
              question={t("designs-ask-same-mod-question", {
                mod: shared.mod,
                slices: named(shared.slices),
              })}
            />
          </li>
        {/each}
      </ul>
    </section>
  {/if}
  {#each plan.waves as wave, n (n)}
    {@const slices = wave.map((e) => ({ repository: e.repository, id: e.id }))}
    <section class="panel wave" aria-labelledby={`wave-${n + 1}`} data-ask>
      <div class="wave-head">
        <h2 id={`wave-${n + 1}`}>
          {t("designs-wave", { wave: n + 1, count: wave.length })}
        </h2>
        <AskSession
          about={t("designs-ask-wave", { wave: n + 1 })}
          question={t("designs-ask-wave-question", { slices: named(slices) })}
        />
      </div>
      <p class="small muted">
        {n === 0 ? t("designs-wave-first") : t("designs-wave-later")}
      </p>
      <ul class="entries">
        {#each wave as entry (entryKey(entry))}
          {@const found = inList(list, entry.repository, entry.id)}
          <li>
            <div>
              <code>{entry.id}</code>
              <span class="name">{entry.name}</span>
            </div>
            <div class="small muted">
              {t("designs-plan-where", {
                project: entry.projectTitle,
                repository: entry.repository,
              })}
              {#if found && (found.slice.rows ?? []).length > 0}
                · {t("designs-plan-rows", {
                  records: found.project.records.join(", "),
                  rows: (found.slice.rows ?? []).join(", "),
                })}
              {/if}
            </div>
            {#if !entry.knowsTouches}
              <p class="small warn">{t("designs-plan-no-touches")}</p>
            {/if}
            {#if entry.clashes.length > 0}
              <ul
                class="clashes"
                aria-label={t("designs-clashes", { slice: entry.id })}
              >
                {#each once(entry.clashes, clashKey) as clash (clashKey(clash))}
                  <li data-ask>
                    <span class="kind" class:hard={clash.hard}
                      >{t("designs-clash-line", {
                        kind: kindWords(clash),
                        how: clash.hard
                          ? t("designs-clash-hard")
                          : t("designs-clash-soft"),
                      })}</span
                    >
                    {clash.words}
                    {#if askable(clash)}
                      <AskSession
                        about={t("designs-ask-clash", {
                          slice: entry.id,
                          other: clash.with?.id ?? "",
                        })}
                        question={t("designs-ask-clash-question", {
                          slices: named(clashSlices(clash)),
                          clash: clash.words,
                        })}
                      />
                    {/if}
                  </li>
                {/each}
              </ul>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/each}

  {#if plan.heldBack.length > 0}
    <details class="panel">
      <summary
        >{t("designs-held-back", { count: plan.heldBack.length })}</summary
      >
      <ul class="entries">
        {#each plan.heldBack as waiting (entryKey(waiting))}
          <li>
            <code>{waiting.id}</code>
            {waiting.name}
            <span class="small muted"
              >({waiting.projectTitle}, {waiting.repository})</span
            >
            {#if (waiting.waitsOn ?? []).length > 0}
              <div class="small">
                {t("designs-held-on", {
                  waits: (waiting.waitsOn ?? []).join("; "),
                })}
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </details>
  {/if}
  {#if plan.waitingForGo.length > 0}
    <details class="panel">
      <summary
        >{t("designs-waiting-go", { count: plan.waitingForGo.length })}</summary
      >
      <ul class="entries">
        {#each plan.waitingForGo as waiting (entryKey(waiting))}
          <li>
            <code>{waiting.id}</code>
            {waiting.name}
            <span class="small muted"
              >({waiting.projectTitle}, {waiting.repository})</span
            >
          </li>
        {/each}
      </ul>
    </details>
  {/if}
  {#if plan.limit}
    <p class="small muted">{plan.limit}</p>
  {/if}
  <p class="small muted">{t("designs-plan-how")}</p>
{/if}

<style>
  .wave-head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }
  .entries {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 10px;
  }
  .entries > li {
    border-top: 1px solid var(--colour-line);
    padding-top: 8px;
  }
  .name {
    margin-inline-start: 6px;
  }
  .clashes {
    margin: 6px 0 0;
    padding-inline-start: 1.2em;
    display: grid;
    gap: 4px;
  }
  .kind {
    font-weight: 600;
  }
  .kind.hard {
    color: var(--colour-risk);
  }
  .warn {
    font-weight: 600;
    margin: 4px 0 0;
  }
</style>
