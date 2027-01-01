<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { choose, howFar, readHowFar } from "./howFar.svelte";
  import LevelDragon from "./LevelDragon.svelte";
  import { LEVELS, STEP_WORDS, type Level } from "./levels";

  /**
   * How far it goes (0.250.0; `docs/what-next.md`, CC112): what What next may do by itself, each level with its danger as fire and its
   * uncertainty as fog, and the worst that can happen. The same panel stands on What next and in Settings. A level that cannot do what it
   * says yet is drawn, with the reason beside its button. None starts a session.
   */
  let { onchosen }: { onchosen?: () => unknown } = $props();

  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  onMount(() => void readHowFar());

  async function take(level: Level) {
    busy = true;
    const failure = await choose(level.level);
    busy = false;
    said = failure
      ? { ok: false, words: failure.detail }
      : { ok: true, words: t("next-level-kept", { level: t(level.name) }) };
    if (!failure) await onchosen?.();
  }
</script>

<section
  id="settings-how-far"
  class="panel"
  aria-labelledby="settings-how-far-title"
>
  <h2 id="settings-how-far-title">{t("next-levels-title")}</h2>
  <p>{t("next-levels-how")}</p>
  <div class="levels">
    {#each LEVELS as level (level.level)}
      <article class:on={howFar.known && howFar.level === level.level}>
        <LevelDragon {level} />
        <div class="say">
          <h3>
            {t("next-level-named", {
              number: level.level,
              name: t(level.name),
            })}
          </h3>
          <p class="gauge">
            {t("next-gauge", {
              danger: t(STEP_WORDS[level.danger]),
              fog: t(STEP_WORDS[level.fog]),
            })}
          </p>
          <p>{t(level.does)}</p>
          <ul class="small muted">
            {#each level.facts as fact (fact)}<li>{t(fact)}</li>{/each}
          </ul>
          <p class="small">{t(level.worst)}</p>
        </div>
        <div class="choice">
          {#if level.notYet}
            <p class="small" id={`not-yet-${level.level}`}>
              {t(level.notYet)}
            </p>
          {/if}
          <button
            type="button"
            class="toggle"
            aria-pressed={howFar.known && howFar.level === level.level}
            aria-describedby={level.notYet
              ? `not-yet-${level.level}`
              : undefined}
            disabled={busy || level.notYet !== null}
            onclick={() => void take(level)}
            >{t("next-level-choose", { level: t(level.name) })}</button
          >
        </div>
      </article>
    {/each}
  </div>
  <p class="small said" class:refused={said?.ok === false} role="status">
    {said?.words ?? ""}
  </p>
</section>

<style>
  .panel {
    container-type: inline-size;
  }
  .levels {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    margin-top: 14px;
  }
  article {
    display: grid;
    grid-template-rows: auto 1fr auto;
    min-width: 0;
    overflow: hidden;
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 6px;
  }
  article.on {
    border-color: var(--colour-accent);
    box-shadow: 0 0 0 1px var(--colour-accent);
  }
  .say {
    display: grid;
    gap: 8px;
    align-content: start;
    padding: 14px 16px;
  }
  .choice {
    position: relative;
    display: grid;
    gap: 8px;
    padding: 0 16px 16px;
  }
  h3,
  p {
    margin: 0;
  }
  .gauge {
    font-weight: 600;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .said {
    min-height: 1.5em;
    margin-top: 8px;
    color: var(--colour-success);
  }
  .said.refused {
    color: var(--colour-risk);
  }
  @container (max-width: 52rem) {
    .levels {
      grid-template-columns: minmax(0, 1fr);
    }
    article :global(.dragon) {
      max-width: 30rem;
      margin-inline: auto;
    }
  }
  /* One under another with room beside it, the picture stands at the side. */
  @container (min-width: 34rem) and (max-width: 52rem) {
    article {
      grid-template: "picture say" 1fr "picture choice" auto / 2fr 3fr;
    }
    article > :global(.sky) {
      grid-area: picture;
      align-self: end;
    }
    .say {
      grid-area: say;
    }
    .choice {
      grid-area: choice;
    }
  }
</style>
