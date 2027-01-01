<script lang="ts">
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import AskHandoff from "./AskHandoff.svelte";
  import { linesFor, type Notice } from "./notices";
  import When from "./When.svelte";
  import WorkedOutHead from "./WorkedOutHead.svelte";

  /**
   * Worth knowing (0.251.0; phobos-rimworld's slice cc-s27.2; `docs/what-next.md`, CC84 to CC90): a session grown long, finished work that
   * stopped twice for one reason, a handoff nobody started. Each is said once by plain code, until its cause is gone or Not now is
   * pressed, and three of a kind are one line. None of it stops anything. Nothing to say: no panel.
   */
  let {
    notices,
    now,
    busy,
    onaway,
  }: {
    notices: readonly Notice[];
    now: Date;
    busy: boolean;
    onaway: (keys: string[]) => unknown;
  } = $props();
  const { locked } = thisPage();
  const lines = $derived(linesFor(notices));
</script>

{#if lines.length > 0}
  <section class="panel" aria-labelledby="next-worth-title">
    <WorkedOutHead id="next-worth-title" title={t("next-worth-title")} />
    <ul>
      {#each lines as line (line.of[0]!.key)}
        {@const only = line.of.length === 1 ? line.of[0]! : null}
        <li>
          <p><strong>{t(line.key, line.args)}</strong></p>
          {#if only?.facts.why}<p class="small">{only.facts.why}</p>{/if}
          {#if line.kind === "long"}
            <p class="small">{t("notice-long-do")}</p>
          {/if}
          {#if only && line.kind === "long"}<AskHandoff notice={only} />{/if}
          {#if only?.at}
            <p class="small muted"><When iso={only.at} {now} /></p>
          {:else if !only}
            <details class="small">
              <summary>{t("notice-each")}</summary>
              <ul class="each">
                {#each line.of as one (one.key)}
                  <li>
                    {one.name}
                    {#if line.kind === "long"}<AskHandoff notice={one} />{/if}
                  </li>
                {/each}
              </ul>
            </details>
          {/if}
          <button
            type="button"
            class="action"
            aria-label={only
              ? t("notice-not-now-one", { name: only.name })
              : undefined}
            disabled={busy || locked()}
            onclick={() => onaway(line.of.map((one) => one.key))}
            >{t("notice-not-now")}</button
          >
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    gap: 6px;
    justify-items: start;
    padding-block: 12px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  p {
    margin: 0;
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  .each {
    padding-inline-start: 18px;
    list-style: disc;
  }
  .each li {
    display: list-item;
    padding: 2px 0;
    border: 0;
  }
</style>
