<script lang="ts">
  import { t } from "../i18n/runtime";
  import { ASK_WORDS } from "./added";
  import type { PluginCard } from "./types";

  /**
   * What a plugin is (0.134.0): who made it, what it adds and what it asks for, the same before it is installed and after. Every
   * word of the plugin's own is shown as text, and its lists are keyed by place, since two of its words may be the same.
   */
  let { card }: { card: PluginCard } = $props();
</script>

<p>{card.summary}</p>
<p class="small muted">
  {t("added-by", { author: card.author, version: card.version })}
  · {#if card.signed_by && card.vouched_by}{t("added-signed-vouched", {
      name: card.signed_by,
      voucher: card.vouched_by,
    })}{:else if card.signed_by}{t("added-signed", {
      name: card.signed_by,
    })}{:else}{t("added-unsigned")}{/if}
</p>

{#if !card.signed_by}
  <p class="small nobody" role="note">
    {t(card.own_risk ? "added-nobody-runs" : "added-nobody-data")}
  </p>
{/if}

<h4>{t("added-adds")}</h4>
<ul class="small">
  {#each card.questions as asked, index (index)}
    <li>
      {t("added-adds-question", { question: asked.question })}
      {#if asked.online}<span class="muted">{t("reports-online")}</span>{/if}
    </li>
  {/each}
  {#each card.pages as page, index (index)}
    <li>{t("added-adds-page", { page })}</li>
  {/each}
  {#each card.jobs as job, index (index)}
    <li>{t("added-adds-job", { job })}</li>
  {/each}
  {#each card.charts as question, index (index)}
    <li>{t("added-adds-chart", { question })}</li>
  {/each}
  {#each card.languages as language, index (index)}
    <li>
      {t("added-adds-language", {
        name: language.name,
        locale: language.locale,
        count: language.messages,
      })}
    </li>
  {/each}
  {#each card.games as game, index (index)}
    <li>{t("added-adds-game", { game })}</li>
  {/each}
  {#each card.themes as theme, index (index)}
    <li>{t("added-adds-theme", { theme })}</li>
  {/each}
  {#if card.home}<li>{t("added-adds-home")}</li>{/if}
  {#if card.atlas}<li>{t("added-adds-atlas")}</li>{/if}
  {#if card.settings > 0}<li>
      {t("added-adds-settings", { count: card.settings })}
    </li>{/if}
  {#if card.itself}<li>{t("added-adds-itself")}</li>{/if}
  {#if card.guide > 0}<li>
      {t("added-adds-guide", { count: card.guide })}
    </li>{/if}
</ul>

<h4>{t("added-asks")}</h4>
{#if card.asks.length === 0}
  <p class="small">{t("added-asks-nothing")}</p>
{:else}
  <ul class="small">
    {#each card.asks as asked, index (index)}
      <li>
        {t(ASK_WORDS[asked.kind], { name: asked.name ?? "" })}
        {#if asked.why}<span class="muted"
            >{t("added-ask-why", { why: asked.why })}</span
          >{/if}
        <strong class={asked.allowed ? "allowed" : "waits"}
          >{asked.allowed ? t("added-ask-allowed") : t("added-ask-new")}</strong
        >
      </li>
    {/each}
  </ul>
  {#if card.asks.some((asked) => asked.kind === "tools")}
    <p class="small muted">{t("added-not-locked-in")}</p>
  {/if}
  {#if card.jobs.length > 0}
    <p class="small muted">{t("added-jobs-wait")}</p>
  {/if}
  {#if card.pages.length > 0}
    <p class="small muted">{t("added-pages-held")}</p>
  {/if}
{/if}

<style>
  h4 {
    margin: 12px 0 4px;
    font-size: 0.95rem;
    font-weight: 600;
  }

  p,
  li {
    overflow-wrap: anywhere;
  }

  ul {
    margin: 0;
    padding-inline-start: 20px;
  }

  li {
    margin-bottom: 4px;
  }

  ul + p {
    margin-top: 8px;
  }

  .nobody {
    margin-top: 8px;
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
  }

  .allowed {
    color: var(--colour-success);
  }

  .waits {
    color: var(--colour-accent);
  }
</style>
