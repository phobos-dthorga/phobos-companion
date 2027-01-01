<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { formatWhen } from "../shell/dates";
  import { ownCounted, ownOff } from "./own";
  import type { OwnRecords } from "./own.svelte";

  /**
   * The person's own records on Search's overview (0.253.0): how many matches each source has, by repository, biggest first; then those with none,
   * those switched off with a way to their switch, and how old each index is.
   */
  let {
    own,
    onopen,
    onevery,
  }: {
    own: OwnRecords;
    onopen: (source: string, group: string) => void;
    onevery: () => void;
  } = $props();

  const counted = $derived(ownCounted(own.sources));
  const none = $derived(
    own.sources.filter((s) => s.available && s.built && s.count === 0),
  );
  const off = $derived(ownOff(own.sources));
</script>

<section class="own" aria-labelledby="own-search-title">
  <h2 id="own-search-title">
    {t("search-source-count", {
      title: t("own-search-title"),
      count: own.count,
    })}
  </h2>
  {#if own.missing}
    <p class="said">{t("own-search-missing")}</p>
  {:else if own.overview?.state === "reading"}
    <Placeholder shape="rows" rows={3} />
  {:else if own.overview?.state === "failed"}
    <FailurePanel failure={own.overview.failure} onretry={() => own.again()} />
  {/if}
  {#if own.count > 0}
    <button type="button" class="action" onclick={onevery}
      >{t("own-search-every")}</button
    >
  {/if}

  {#each counted as each (each.id)}
    <section aria-labelledby={`own-search-source-${each.id}`}>
      <h3 id={`own-search-source-${each.id}`}>
        {t("search-source-count", { title: each.title, count: each.count })}
      </h3>
      {#if !each.built}
        <p class="small muted">{t("search-not-built")}</p>
      {:else}
        <ul>
          {#each each.groups as row (row.name)}
            <li>
              <button
                type="button"
                class="action"
                onclick={() => onopen(each.id, row.name)}
                >{row.name || t("own-search-no-repository")}</button
              >
              <span class="count">{row.count}</span>
            </li>
          {/each}
        </ul>
        {#if each.moreGroups}
          <p class="small muted">
            {t("own-search-more-groups", { count: each.moreGroups })}
          </p>
        {/if}
      {/if}
    </section>
  {/each}

  {#if none.length > 0}
    <p class="small muted">
      {t("search-nothing-in", { sources: none.map((s) => s.title).join(", ") })}
    </p>
  {/if}
  {#if off.length > 0}
    <p class="small muted off">
      {t("own-search-off", { sources: off.map((s) => s.title).join(", ") })}
      <button
        type="button"
        class="action"
        onclick={() => goPage("settings", { panel: "own-search" })}
        >{t("own-search-off-open")}</button
      >
    </p>
  {/if}
</section>

{#if own.indexes.length > 0}
  <details class="ages">
    <summary>{t("own-search-indexes")}</summary>
    <ul>
      {#each own.indexes.filter((s) => !s.off) as each (each.id)}
        <li class="small">
          {#if each.state === "failed"}
            {t("search-index-failed", {
              title: each.title,
              reason: each.reason ?? "",
            })}
          {:else}
            {t("search-index-age", {
              title: each.title,
              count: each.entries ?? 0,
              when: formatWhen(each.builtAt ?? null),
            })}
          {/if}
        </li>
      {/each}
    </ul>
    <p class="small muted">{t("own-search-indexes-how")}</p>
    <button type="button" class="action" onclick={() => void own.build(true)}
      >{t("own-search-build-again")}</button
    >
  </details>
{/if}

<style>
  .own {
    margin-block: 18px;
    overflow-wrap: anywhere;
  }

  h2 {
    margin: 0 0 8px;
    font-size: var(--type-lead);
  }

  h3 {
    margin: 14px 0 4px;
    font-size: var(--type-body);
  }

  ul {
    margin: 4px 0;
    padding-inline-start: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: baseline;
    padding: 2px 0;
  }

  .count {
    font-variant-numeric: tabular-nums;
    color: var(--colour-text-muted);
  }

  .off {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .ages summary {
    min-height: var(--control-min);
    align-content: center;
  }
</style>
