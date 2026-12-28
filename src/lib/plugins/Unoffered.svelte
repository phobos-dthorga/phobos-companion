<script lang="ts">
  import { tick } from "svelte";
  import { t } from "../i18n/runtime";
  import AskSession from "../notes/AskSession.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import JobAnswers from "./JobAnswers.svelte";
  import JobCame from "./JobCame.svelte";
  import { seenUnoffered, showUnoffered } from "./desktopClient";
  import { HOW_WORDS, notOffered, untold } from "./jobs";
  import { jobs as known, useJobs } from "./jobs.svelte";
  import type { PluginJob } from "./types";
  import UnofferedTry from "./UnofferedTry.svelte";

  /**
   * What plugins' jobs made for the person to pick from and could not offer them (0.233.0; the owner, 28 Dec 2026: "make it impossible
   * for a finished picture to go unoffered without the owner being told"): why, the pictures and sounds themselves, and the way to
   * their folder. It stands on Picks for every plugin and over a plugin's own page for its own, until **Got it** is pressed or a later
   * job offers the same. The host decides what is still to be told.
   */
  let { plugin = null }: { plugin?: string | null } = $props();

  const shown = $derived(
    untold(known.list).filter((job) => !plugin || job.plugin === plugin),
  );
  let busy = $state(false);
  let said = $state<string | null>(null);
  let line = $state<HTMLElement | undefined>();

  /** What became of a press, said where the keyboard goes: the button pressed may be gone. */
  async function say(words: string) {
    said = words;
    await tick();
    line?.focus();
  }

  async function gotIt(job: PluginJob) {
    busy = true;
    const answer = await seenUnoffered(job.id);
    busy = false;
    if (answer.state !== "ready") {
      await say(t("unoffered-not-kept", { reason: answer.failure.detail }));
      return;
    }
    useJobs(answer.jobs);
    await say(t("unoffered-seen", { title: job.title }));
  }

  async function show(job: PluginJob, thing: number, one: number) {
    said = null;
    const answer = await showUnoffered(job.id, thing, one);
    if (answer.state !== "ready")
      await say(t("jobs-answers-failed", { reason: answer.failure.detail }));
  }
</script>

{#if said}
  <p class="said" role="status" tabindex="-1" bind:this={line}>{said}</p>
{/if}
{#if shown.length > 0}
  <section class="panel unoffered" aria-labelledby="unoffered-title">
    <h2 id="unoffered-title">{t("unoffered-title")}</h2>
    <p>{t("unoffered-lead")}</p>
    {#each shown as job (job.id)}
      <div class="panel-part" data-ask>
        <h3>{job.title}</h3>
        <p class="small muted">
          {t("jobs-by", {
            name: job.name,
            version: job.version,
            when: formatUnixWhen(job.ended ?? job.started),
          })}
        </p>
        {#if job.how !== "done"}
          <p>{t(HOW_WORDS[job.how])}</p>
          <JobCame {job} />
        {/if}
        {#each notOffered(job) as thing (thing.place)}
          {#if thing.title && thing.title !== job.title}
            <p class="thing">{thing.title}</p>
          {/if}
          {#if thing.why}<p>{t("jobs-why", { reason: thing.why })}</p>{/if}
          {#if thing.tries.length > 0}
            <ul>
              {#each thing.tries as file, index (file.path)}
                <li>
                  <UnofferedTry
                    {file}
                    onshow={() => void show(job, thing.place, index)}
                  />
                </li>
              {/each}
            </ul>
          {:else}
            <p class="small muted">{t("unoffered-nothing")}</p>
          {/if}
        {/each}
        <div class="buttons">
          <JobAnswers {job} />
          <AskSession
            about={t("unoffered-ask", { title: job.title })}
            question={t("unoffered-question")}
          />
          <button
            type="button"
            class="action"
            disabled={busy}
            aria-label={t("unoffered-got-label", { title: job.title })}
            onclick={() => void gotIt(job)}>{t("unoffered-got")}</button
          >
        </div>
      </div>
    {/each}
  </section>
{/if}

<style>
  .unoffered {
    border-inline-start: 6px solid var(--colour-risk);
  }

  .unoffered h2 {
    color: var(--colour-risk);
  }

  h3,
  .thing {
    overflow-wrap: anywhere;
  }

  .thing {
    margin-top: 10px;
  }

  .thing,
  .said {
    font-weight: 600;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
    gap: 14px;
    margin: 8px 0 12px;
    padding: 0;
    list-style: none;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }
</style>
