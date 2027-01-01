<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import type { Failed } from "../shell/types";
  import { bringBack, chooseNotice, noticesOff } from "./desktopClient";
  import { KINDS, type NoticeKind } from "./notices";

  /** Which notices about agent sessions are said, each with its own switch (0.251.0; `docs/what-next.md`, CC84 to CC90). All start on. */
  let off = $state.raw<NoticeKind[] | null>(null);
  let busy = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  onMount(async () => {
    const answer = await noticesOff();
    if (answer.state === "ready") off = answer.answer;
  });

  const failed = (answer: Failed) => ({
    ok: false,
    words: answer.failure.detail,
  });

  async function choose(kind: NoticeKind, on: boolean, name: string) {
    busy = true;
    const answer = await chooseNotice(kind, on);
    busy = false;
    if (answer.state !== "ready") {
      said = failed(answer);
      return;
    }
    off = answer.answer;
    said = {
      ok: true,
      words: t(on ? "notice-switched-on" : "notice-switched-off", { name }),
    };
  }

  async function again() {
    busy = true;
    const answer = await bringBack();
    busy = false;
    said =
      answer.state === "ready"
        ? { ok: true, words: t("notice-brought-back") }
        : failed(answer);
  }
</script>

<section
  id="settings-notices"
  class="panel"
  aria-labelledby="settings-notices-title"
>
  <h2 id="settings-notices-title">{t("notice-settings-title")}</h2>
  <p>{t("notice-settings-how")}</p>
  {#if off}
    <ul>
      {#each KINDS as { kind, setting, how } (kind)}
        {@const name = t(setting)}
        {@const on = !off.includes(kind)}
        <li>
          <button
            type="button"
            class="toggle"
            aria-pressed={on}
            aria-describedby={`notice-${kind}`}
            disabled={busy}
            onclick={() => void choose(kind, !on, name)}>{name}</button
          >
          <p class="small" id={`notice-${kind}`}>{t(how)}</p>
        </li>
      {/each}
    </ul>
    <button type="button" class="action" disabled={busy} onclick={again}
      >{t("notice-bring-back")}</button
    >
  {/if}
  <p class="small said" class:refused={said?.ok === false} role="status">
    {said?.words ?? ""}
  </p>
</section>

<style>
  ul {
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: minmax(0, 17rem) minmax(0, 1fr);
    gap: 4px 16px;
    align-items: center;
    padding-block: 6px;
  }
  li p {
    margin: 0;
  }
  .said {
    min-height: 1.5em;
    margin: 8px 0 0;
    color: var(--colour-success);
  }
  .said.refused {
    color: var(--colour-risk);
  }
  @container window (max-width: 52rem) {
    li {
      grid-template-columns: minmax(0, 1fr);
      justify-items: start;
    }
  }
</style>
