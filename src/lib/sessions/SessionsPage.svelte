<script lang="ts">
  import { t } from "../i18n/runtime";
  import Tabs from "../shell/Tabs.svelte";
  import { tabsOf } from "../shell/tabs";
  import AtWork from "./AtWork.svelte";
  import SetUpPanel from "./SetUpPanel.svelte";
  import WhatNext from "./WhatNext.svelte";

  /**
   * Sessions: two views of it since 0.250.0 (the owner's go of 1 Jan 2027; `docs/what-next.md`, CC70). **What next** comes first: what needs
   * the person and what can be started. **At work** is what every session does and holds. What is not set up yet stands over both, since
   * either falls short without it.
   */
</script>

<div class="sessions">
  <div class="eyebrow accent">{t("sessions-kicker")}</div>
  <h1>{t("sessions-title")}</h1>
  <SetUpPanel />
  <Tabs tabs={tabsOf("sessions")} id="sessions" label={t("sessions-tabs")}>
    {#snippet children(tab)}
      {#if tab === "work"}
        <AtWork />
      {:else}
        <WhatNext />
      {/if}
    {/snippet}
  </Tabs>
</div>

<style>
  /* The page's own width decides, not the window's: the page list and the notes beside it take theirs. */
  .sessions {
    container: sessions / inline-size;
  }
</style>
