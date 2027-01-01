<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import type { Failure } from "../shell/types";
  import { readOwnSources, switchOwn } from "./desktopClient";
  import type { Switches } from "./types";

  /**
   * What Search may read of the person's own, on Settings → Games (0.253.0; the owner's card of 1 Jan 2027: "Me, and sessions if I switch it
   * on"): agents' notes, past conversations, and, apart from both, whether agent sessions may search those that are on. Each is off at
   * first. Switching a source off deletes its index, and takes it from sessions too.
   */
  const EACH: {
    what: keyof Switches;
    title: string;
    body: string;
    on: string;
    off: string;
  }[] = [
    {
      what: "notes",
      title: "own-search-notes-title",
      body: "own-search-notes-body",
      on: "own-search-notes-on",
      off: "own-search-notes-off",
    },
    {
      what: "chats",
      title: "own-search-chats-title",
      body: "own-search-chats-body",
      on: "own-search-chats-on",
      off: "own-search-chats-off",
    },
    {
      what: "sessions",
      title: "own-search-sessions-title",
      body: "own-search-sessions-body",
      on: "own-search-sessions-on",
      off: "own-search-sessions-off",
    },
  ];

  let switches = $state<Switches | null>(null);
  let missing = $state(false);
  let failure = $state<Failure | null>(null);
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);

  async function read() {
    failure = null;
    const answer = await readOwnSources();
    if (answer.state === "failed") failure = answer.failure;
    if (answer.state !== "ready") return;
    missing = !answer.value.available;
    if (answer.value.available) switches = answer.value.data.switches;
  }

  async function choose(what: keyof Switches, on: boolean, told: string) {
    busy = true;
    said = null;
    const answer = await switchOwn(what, on);
    busy = false;
    if (answer.state === "ready" && answer.value.available) {
      switches = answer.value.data.switches;
      said = { ok: true, words: t(told) };
    } else if (answer.state === "failed") {
      said = {
        ok: false,
        words: t("own-search-switch-failed", { reason: answer.failure.detail }),
      };
    }
  }

  onMount(() => void read());
</script>

<section
  id="settings-own-search"
  class="panel"
  aria-labelledby="own-search-settings-title"
>
  <h2 id="own-search-settings-title">{t("own-search-settings-title")}</h2>
  <p class="small">{t("own-search-settings-body")}</p>
  {#if failure}
    <FailurePanel {failure} onretry={() => void read()} />
  {:else if missing}
    <p class="small">{t("own-search-missing")}</p>
  {:else if switches}
    {#each EACH as { what, title, body, on, off } (what)}
      <h3 id={title}>{t(title)}</h3>
      <p class="small">{t(body)}</p>
      {#if what === "sessions" && !switches.notes && !switches.chats}
        <p class="small muted">{t("own-search-sessions-nothing")}</p>
      {/if}
      <div class="toggles" role="group" aria-labelledby={title}>
        <button
          type="button"
          class="toggle"
          aria-pressed={switches[what]}
          disabled={busy}
          onclick={() => void choose(what, true, on)}>{t("online-on")}</button
        >
        <button
          type="button"
          class="toggle"
          aria-pressed={!switches[what]}
          disabled={busy}
          onclick={() => void choose(what, false, off)}
          >{t("online-off")}</button
        >
      </div>
    {/each}
    <div aria-live="polite">
      {#if said}
        <p class={said.ok ? "said" : "said refused"} role="status">
          {said.words}
        </p>
      {/if}
    </div>
  {/if}
</section>

<style>
  h3 {
    margin-block: 12px 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  .small {
    margin-bottom: 8px;
    max-width: 80ch;
  }

  .said {
    margin-top: 6px;
    overflow-wrap: anywhere;
    color: var(--colour-success);
  }

  .said.refused {
    color: var(--colour-risk);
  }
</style>
