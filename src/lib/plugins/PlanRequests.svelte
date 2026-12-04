<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import { dollars } from "../shell/money";
  import { formatDay } from "../shell/dates";
  import { planPicture } from "./desktopClient";
  import { priceWords, requestFacts } from "./jobs";
  import type { PluginPlan } from "./types";

  /**
   * What a plan would have the Companion ask AI services for (0.142.0, `docs/plugin-abilities.md`): **every word of every request**, the
   * pictures sent with it, who it goes to and the most it can cost, as the Companion worked it out. Nothing of it is folded away.
   */
  let { plan }: { plan: PluginPlan } = $props();

  /** Each picture's address, by its request and its place in it; null once it could not be read. */
  let pictures = $state<Record<string, string | null>>({});

  onMount(() => {
    const made: string[] = [];
    let closed = false;
    async function read() {
      for (const [request, asked] of plan.requests.entries())
        for (const picture of (asked.go_by ?? []).keys()) {
          const answer = await planPicture(plan.token, request, picture);
          if (closed) return;
          const address =
            answer.state === "ready"
              ? URL.createObjectURL(new Blob([answer.bytes as BlobPart]))
              : null;
          if (address) made.push(address);
          pictures[`${request}-${picture}`] = address;
        }
    }
    void read();
    return () => {
      closed = true;
      made.forEach((address) => URL.revokeObjectURL(address));
    };
  });
</script>

<h3>{t("jobs-ask-title")}</h3>
<p>{t("jobs-ask-body")}</p>
{#if plan.asking}
  <p class="most">
    {t("jobs-ask-most", { most: dollars(plan.asking.most) })}
  </p>
  <p class="small">
    {t("jobs-ask-prices", {
      day: formatDay(plan.asking.prices_read),
      month: dollars(plan.asking.month),
    })}
  </p>
{:else}
  <p class="most">{t("jobs-ask-no-price")}</p>
{/if}

<ol>
  {#each plan.requests as request, index (request.id)}
    <li>
      <h4>{request.id}</h4>
      <p>
        {t("jobs-ask-with", {
          model: request.model,
          service: request.service,
        })}
      </p>
      <ul class="facts">
        {#each requestFacts(request) as fact (fact.key)}
          <li>{t(fact.key, fact.args)}</li>
        {/each}
        <li>
          {t(priceWords(request).key, priceWords(request).args)}
          {#if request.price.kind === "most" && !request.price.measured}
            {t("jobs-ask-unmeasured")}
          {/if}
        </li>
      </ul>
      {#if request.instruction}
        <p class="label">{t("jobs-ask-instruction")}</p>
        <p class="asked">{request.instruction}</p>
      {/if}
      <p class="label">{t("jobs-ask-prompt")}</p>
      <p class="asked">{request.prompt}</p>
      {#if request.go_by && request.go_by.length > 0}
        <p class="label">
          {t("jobs-ask-pictures", { count: request.go_by.length })}
        </p>
        <ul class="pictures">
          {#each request.go_by as picture, place (place)}
            {@const name =
              "own" in picture
                ? t("jobs-ask-own-picture", { path: picture.own })
                : `${picture.repository}: ${picture.path}`}
            {@const address = pictures[`${index}-${place}`]}
            <li>
              {#if address}
                <img src={address} alt={name} />
              {:else if address === null}
                <span class="small">{t("jobs-ask-picture-unread")}</span>
              {/if}
              <span class="small">{name}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ol>

<style>
  h3 {
    margin: 12px 0 4px;
    font-size: 1rem;
    font-weight: 600;
  }

  h4 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }

  p {
    margin: 4px 0;
    overflow-wrap: anywhere;
  }

  .most,
  .label {
    font-weight: 600;
  }

  ol {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }

  ol > li {
    margin-bottom: 10px;
    padding: 10px 12px;
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .facts {
    margin: 4px 0;
    padding-inline-start: 20px;
  }

  .asked {
    padding: 8px 10px;
    background: var(--colour-surface);
    border-inline-start: 3px solid var(--colour-line);
    white-space: pre-wrap;
  }

  .pictures {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }

  .pictures li {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-width: 180px;
    overflow-wrap: anywhere;
  }

  .pictures img {
    max-width: 180px;
    max-height: 180px;
    object-fit: contain;
    border: 1px solid var(--colour-line);
  }
</style>
