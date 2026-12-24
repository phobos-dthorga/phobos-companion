<script lang="ts">
  import { t } from "../i18n/runtime";
  import PlayValue from "./PlayValue.svelte";
  import type { ChangedMod } from "./types";

  /** What a change did to one mod's values (0.220.0): each before and after, a value at its default said so. */
  let { mod, gone = false }: { mod: ChangedMod; gone?: boolean } = $props();

  /** The values shown at first: a mod may change hundreds at once. */
  const FEW = 6;
  let all = $state(false);
  const shown = $derived(all ? mod.values : mod.values.slice(0, FEW));
</script>

{#snippet side(value: string | null, name: string)}
  {#if value === null}
    <span class="muted">{t("play-change-default")}</span>
  {:else}
    <PlayValue text={value} {name} />
  {/if}
{/snippet}

<div class="changed">
  <p>
    <strong>{mod.label}</strong>
    <span class="muted small"
      >{t("play-change-count", { count: mod.count })}</span
    >
  </p>
  <ul>
    {#each shown as value (value.key)}
      {@const name = value.label ?? value.key}
      <li>
        <span>{name}</span>
        {#if value.hidden}
          <span class="muted">{t("play-change-hidden")}</span>
        {:else}
          <span class="pair">
            <span class="muted small">{t("play-change-before")}</span>
            {@render side(value.before, name)}
            <span class="muted small">{t("play-change-after")}</span>
            {#if gone}
              <span class="muted">{t("play-change-gone")}</span>
            {:else}
              {@render side(value.after, name)}
            {/if}
          </span>
        {/if}
      </li>
    {/each}
  </ul>
  {#if mod.values.length > FEW}
    <button
      type="button"
      class="action small"
      aria-expanded={all}
      onclick={() => (all = !all)}
      >{all
        ? t("play-change-fewer")
        : t("play-change-all", { count: mod.values.length })}</button
    >
  {/if}
  {#if all && mod.count > mod.values.length}
    <p class="muted small">
      {t("play-change-more", { count: mod.count - mod.values.length })}
    </p>
  {/if}
</div>

<style>
  .changed p {
    margin: 6px 0 2px;
  }

  ul {
    margin: 0;
    padding-left: 18px;
    overflow-wrap: anywhere;
  }

  .pair {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
  }
</style>
