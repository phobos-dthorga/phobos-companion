<script lang="ts">
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import { heard, started } from "../shell/progress";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import type { Failure } from "../shell/types";
  import { readFamily } from "./desktopClient";
  import {
    cameFrom,
    DAYS,
    stemsOf,
    type Days,
    type Family,
    type Stem,
  } from "./family";
  import LeafMark from "./LeafMark.svelte";
  import When from "./When.svelte";
  import { DOING_WORDS } from "./words";

  /**
   * The family of sessions (0.251.0; phobos-rimworld's slice cc-s26.2; `docs/what-next.md`, CC81 to CC83): which session came from which, on a
   * press. A branch for each design, a leaf for each session, a stem from the one that handed over or offered the words. One that came
   * from another design says so in words. A branch stands open while one of its sessions runs, and the first one always.
   */
  let { now }: { now: Date } = $props();

  let days = $state<Days>(7);
  let family = $state.raw<Family | null>(null);
  let failure = $state<Failure | null>(null);
  let reading = $state(false);
  let progress = $state(started());
  let request = 0;

  async function load(wanted: Days) {
    const mine = ++request;
    days = wanted;
    failure = null;
    reading = true;
    progress = started();
    const answer = await readFamily(wanted, (message) => {
      if (mine === request) progress = heard(progress, message);
    });
    if (mine !== request) return;
    reading = false;
    if (answer.state === "ready") family = answer.answer;
    else failure = answer.failure;
  }
  const close = () => {
    request++;
    reading = false;
    family = null;
    failure = null;
  };
</script>

{#snippet stem(one: Stem)}
  {@const leaf = one.leaf}
  <li>
    <div class="leaf">
      <LeafMark runs={leaf.runs} waits={leaf.doing === "you"} />
      <div>
        <strong>{leaf.name ?? t("family-no-name")}</strong>
        <div class="small muted">
          {t(DOING_WORDS[leaf.doing] ?? "sessions-doing-unknown")}
          {#if leaf.last}<span>· <When iso={leaf.last} {now} /></span>{/if}
          {#if leaf.across}<span
              >· {t("family-across", { name: leaf.across })}</span
            >{/if}
        </div>
      </div>
    </div>
    {#if one.children.length > 0}
      <ul>
        {#each one.children as child (child.leaf.id)}{@render stem(
            child,
          )}{/each}
      </ul>
    {/if}
  </li>
{/snippet}

<section class="panel" aria-labelledby="family-title">
  <h2 id="family-title">{t("family-title")}</h2>
  <p class="small muted">{t("family-how")}</p>
  <div class="choices">
    <button
      type="button"
      class="action"
      aria-expanded={family !== null}
      disabled={reading}
      onclick={() => (family ? close() : void load(days))}
      >{t(family ? "family-hide" : "family-show")}</button
    >
    {#if family}
      <div class="toggles" role="group" aria-label={t("family-days")}>
        {#each DAYS as choice (choice)}
          <button
            type="button"
            class="toggle"
            aria-pressed={days === choice}
            disabled={reading}
            onclick={() => void load(choice)}
            >{t("family-day-count", { count: choice })}</button
          >
        {/each}
      </div>
    {/if}
  </div>
  {#if reading}
    <ProgressBar {progress} fallback={t("family-reading")} />
  {/if}
  {#if failure}
    <FailurePanel {failure} onretry={() => load(days)} />
  {:else if family}
    <p role="status">
      {t("family-lead", {
        count: cameFrom(family),
        branches: family.branches.length,
      })}
      {#if family.alone > 0}{t("family-alone", { count: family.alone })}{/if}
    </p>
    {#each family.branches as branch, i (`${family.days} ${branch.project}`)}
      <details open={i === 0 || branch.runs > 0}>
        <summary>
          <strong>{branch.title ?? t("family-no-design")}</strong>
          <span class="small muted"
            >{t("family-branch", {
              count: branch.leaves.length,
            })}{#if branch.runs > 0}{" "}{t("family-running", {
                count: branch.runs,
              })}{/if}</span
          >
        </summary>
        <ul class="bough">
          {#each stemsOf(branch.leaves) as one (one.leaf.id)}{@render stem(
              one,
            )}{/each}
        </ul>
      </details>
    {/each}
    {#if family.branches.length > 0}
      <p class="small key">
        <span><LeafMark runs />{t("family-key-runs")}</span>
        <span><LeafMark runs waits />{t("family-key-waits")}</span>
        <span><LeafMark runs={false} />{t("family-key-ended")}</span>
      </p>
    {/if}
  {/if}
</section>

<style>
  section {
    --bark: color-mix(
      in oklab,
      var(--colour-accent) 45%,
      var(--colour-surface-soft)
    );
  }
  :global(:root[data-stark]) section {
    --bark: var(--colour-text-muted);
  }
  .choices {
    margin-block: 12px;
  }
  .choices,
  .toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
  }
  .toggles {
    gap: 8px;
  }
  details {
    border-top: 1px solid var(--colour-line);
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    overflow-wrap: anywhere;
    cursor: pointer;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .bough {
    padding-bottom: 12px;
  }
  /* The stem: down the side of the ones before, then round to this one's leaf. */
  li {
    position: relative;
    padding-inline-start: 26px;
  }
  li::before {
    position: absolute;
    inset-block: 0 auto;
    inset-inline-start: 8px;
    width: 16px;
    height: 25px;
    border-inline-start: 3px solid var(--bark);
    border-bottom: 3px solid var(--bark);
    border-end-start-radius: 14px;
    content: "";
  }
  li:not(:last-child)::after {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 8px;
    border-inline-start: 3px solid var(--bark);
    content: "";
  }
  .bough > li::before,
  .bough > li::after {
    border-width: 5px;
  }
  .bough > li::before {
    border-block-start-width: 0;
    border-inline-end-width: 0;
  }
  .bough > li::after {
    border-block-width: 0;
    border-inline-end-width: 0;
  }
  .leaf {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    padding-block: 9px;
    overflow-wrap: anywhere;
  }
  .leaf > div {
    min-width: 0;
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 20px;
  }
  .key span {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }
  @container sessions (max-width: 46rem) {
    li {
      padding-inline-start: 18px;
    }
    li::before {
      inset-inline-start: 4px;
      width: 12px;
    }
    li:not(:last-child)::after {
      inset-inline-start: 4px;
    }
  }
</style>
