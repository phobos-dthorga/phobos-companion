<script lang="ts">
  import { t } from "../i18n/runtime";
  import { timeWords } from "../shell/dates";
  import LanternMark from "./LanternMark.svelte";
  import { whole, type Turn } from "./presentation";
  import When from "./When.svelte";

  /**
   * Who goes next (0.236.0; SC53), in the order the kit works out: each one's place, why it stands there, when its turn is likely to
   * come and for how long, and **Put next** (sc-s8), which marks one waiting session to go before the rest. It never passes what a
   * session said it waits for, so on one that cannot go yet the button is greyed out, with the reason beside it.
   */
  let {
    turns,
    now,
    held,
    onnext,
  }: {
    turns: readonly Turn[];
    now: Date;
    /** Presses wait: one is on its way, or the page is not sure of what it shows. */
    held: boolean;
    /** Left out for a line whose order is only shown. */
    onnext?: (place: string) => void;
  } = $props();

  const numbers = $derived.by(() => {
    let n = 0;
    return turns.map((turn) => (turn.waiting.stuck ? null : ++n));
  });
</script>

<ol>
  {#each turns as { waiting, at, minutes, guessed }, i (waiting.id)}
    <li>
      <svg class="lantern" viewBox="0 0 40 47" aria-hidden="true">
        <LanternMark number={numbers[i]!} lit={numbers[i] === 1} />
      </svg>
      <div class="who">
        <strong>{waiting.by}</strong>
        <div class="small muted" id={`why-${waiting.id}`}>
          {waiting.marked ? t("sessions-marked") : waiting.why}
        </div>
        <div class="small muted">
          {#if waiting.lands.length > 0}{t("sessions-lands", {
              what: waiting.lands.join(", "),
            })}{" · "}{/if}{t("sessions-joined")}{" "}<When
            iso={waiting.joinedAt}
            {now}
          />
        </div>
      </div>
      <div class="turn">
        {#if waiting.stuck}
          <span class="muted">{t("sessions-not-yet")}</span>
        {:else}
          <span
            >{at
              ? t("sessions-about", { at: timeWords(at.toISOString()) })
              : t("sessions-no-time")}</span
          >
          <span class="small muted"
            >{minutes === null
              ? t("sessions-usual-unknown")
              : t(guessed ? "sessions-for-guessed" : "sessions-for", {
                  count: whole(minutes),
                })}</span
          >
        {/if}
      </div>
      <div class="press">
        {#if !onnext}
          <!-- Only shown. -->
        {:else if waiting.marked}
          <button
            type="button"
            class="action"
            disabled={held}
            aria-label={t("sessions-take-back-one", { who: waiting.by })}
            onclick={() => onnext(waiting.id)}>{t("sessions-take-back")}</button
          >
        {:else if numbers[i] !== 1}
          <button
            type="button"
            class="action"
            disabled={held || waiting.stuck}
            aria-label={t("sessions-put-next-one", { who: waiting.by })}
            aria-describedby={waiting.stuck ? `why-${waiting.id}` : undefined}
            onclick={() => onnext(waiting.id)}>{t("sessions-put-next")}</button
          >
        {/if}
      </div>
    </li>
  {/each}
</ol>
{#if turns.some((turn) => turn.guessed && !turn.waiting.stuck)}
  <p class="small muted">{t("sessions-guessed-how")}</p>
{/if}

<style>
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto minmax(7.4rem, auto);
    gap: 4px 14px;
    align-items: center;
    padding-block: 10px;
    border-top: 1px solid var(--colour-line);
  }
  li:first-child {
    border-top: none;
  }
  .lantern {
    width: 40px;
    height: 47px;
  }
  .turn {
    display: grid;
    justify-items: end;
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
  .press {
    display: grid;
    justify-items: end;
  }
  @container sessions (max-width: 40rem) {
    li {
      grid-template-columns: auto minmax(0, 1fr);
    }
    .turn,
    .press {
      grid-column: 2;
      justify-items: start;
      text-align: start;
    }
  }
</style>
