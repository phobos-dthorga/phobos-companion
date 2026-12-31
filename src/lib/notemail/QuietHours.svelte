<script lang="ts">
  import { t } from "../i18n/runtime";
  import { chooseQuietHours, type NoteMailRead } from "./desktopClient";
  import { quietChoices, timeOfDay } from "./presentation";
  import type { QuietHours } from "./types";

  /** The hours without a note by e-mail (0.246.0): on or off, and from when until when. */
  let {
    quiet,
    busy,
    onchoose,
  }: {
    quiet: QuietHours;
    busy: boolean;
    onchoose: (asked: Promise<NoteMailRead>) => void;
  } = $props();

  const choose = (change: Partial<QuietHours>) =>
    onchoose(chooseQuietHours({ ...quiet, ...change }));
</script>

{#snippet time(id: "from" | "until", words: string)}
  <label for={`notemail-quiet-${id}`}>{t(words)}</label>
  <select
    id={`notemail-quiet-${id}`}
    disabled={busy}
    value={String(quiet[id])}
    onchange={(event) => choose({ [id]: Number(event.currentTarget.value) })}
  >
    {#each quietChoices(quiet[id]) as minute (minute)}
      <option value={String(minute)}>{timeOfDay(minute)}</option>
    {/each}
  </select>
{/snippet}

<h3 id="notemail-quiet-title">{t("notemail-quiet-title")}</h3>
<p class="small">{t("notemail-quiet-body")}</p>
<div class="toggles" role="group" aria-labelledby="notemail-quiet-title">
  <button
    type="button"
    class="toggle"
    aria-pressed={quiet.on}
    disabled={busy}
    onclick={() => choose({ on: true })}>{t("online-on")}</button
  >
  <button
    type="button"
    class="toggle"
    aria-pressed={!quiet.on}
    disabled={busy}
    onclick={() => choose({ on: false })}>{t("online-off")}</button
  >
</div>
{#if quiet.on}
  <div class="times">
    {@render time("from", "notemail-quiet-from")}
    {@render time("until", "notemail-quiet-until")}
  </div>
{/if}

<style>
  h3 {
    margin-block: 18px 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  p {
    max-width: 80ch;
    margin-block: 6px 8px;
  }

  .times {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-block: 8px;
  }

  select {
    min-height: 44px;
    padding-inline: 8px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }
</style>
