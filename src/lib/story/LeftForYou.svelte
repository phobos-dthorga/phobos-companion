<script lang="ts">
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { clock, nameOf, type Words } from "./presentation";
  import type { Need, Story } from "./types";
  import { STOP_WORDS } from "./words";

  /**
   * What is left for the person (CC7): what needs an answer first, each with the one place to go. Nothing here is answered or started
   * from the page.
   */
  let { story }: { story: Story } = $props();
  const { here } = thisPage();

  const said = (need: Need): Words => {
    switch (need.kind) {
      case "waits":
        return { key: "story-need-waits" };
      case "turned":
        return { key: "story-need-turned", args: { count: need.count } };
      case "stopped":
        return { key: "story-need-stopped" };
      case "stop":
        return {
          key: STOP_WORDS[need.why] ?? "story-stop-fault",
          args: { to: "" },
        };
      default:
        return { key: "story-need-failed" };
    }
  };
  const who = (need: Need) =>
    need.kind === "turned"
      ? need.repositories.join(", ")
      : (nameOf(story, need.session) ?? t("story-nobodys"));
</script>

{#if story.needs.length === 0}
  <p>{t("story-need-nothing")}</p>
{:else}
  <ul>
    {#each story.needs as need, i (i)}
      <li>
        <div>
          <strong>{who(need)}</strong>
          <div>{t(said(need).key, said(need).args)}</div>
          {#if need.kind === "stopped"}
            <div class="small">{need.subject}</div>
            <div class="small muted">{need.why}</div>
          {/if}
          <div class="small muted">
            {clock(
              need.at,
              story.window.to,
            )}{#if "repository" in need && need.repository}{" · "}{need.repository}{/if}
          </div>
        </div>
        {#if need.kind === "turned"}
          <button
            type="button"
            class="action"
            onclick={() =>
              go({
                page: "decisions",
                game: here().game,
                focus: {},
                dialog: null,
              })}>{t("sessions-turned-open")}</button
          >
        {/if}
      </li>
    {/each}
  </ul>
  <p class="small muted">{t("story-need-how")}</p>
{/if}

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
    gap: 10px;
    margin: 10px 0 8px;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border: 1px solid var(--colour-line);
    border-inline-start: 3px solid var(--colour-accent);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }
  li > div {
    flex: 1 1 12rem;
  }
</style>
