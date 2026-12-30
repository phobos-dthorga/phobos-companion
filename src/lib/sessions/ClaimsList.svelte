<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { Claim } from "./types";

  /**
   * Who is working on what (0.22.0; on Home until 0.236.0): what each agent session holds on the claims board, for how long, and what
   * for. Only read: sessions take and release claims themselves.
   */
  let { claims }: { claims: readonly Claim[] } = $props();

  function age(hours: number | null): string {
    if (hours === null) return "";
    return hours < 1
      ? t("claims-minutes", { minutes: Math.max(1, Math.round(hours * 60)) })
      : t("claims-hours", { hours: Math.round(hours) });
  }
</script>

<section class="panel" aria-labelledby="claims-title">
  <h2 id="claims-title">{t("claims-title")}</h2>
  {#if claims.length === 0}
    <p class="muted">{t("claims-none")}</p>
  {:else}
    <details>
      <summary
        >{t("claims-count", {
          count: claims.length,
          old: claims.filter((claim) => claim.old).length,
        })}</summary
      >
      <ul>
        {#each claims as claim (claim.what)}
          <li class="claim">
            <div class="what">
              <strong>{claim.what}</strong>
              {#if claim.note}<span class="muted small"
                  >{" · "}{claim.note}</span
                >{/if}
            </div>
            <div class="small" class:old={claim.old}>
              {claim.old
                ? t("claims-held-old", { by: claim.by, age: age(claim.hours) })
                : t("claims-held", { by: claim.by, age: age(claim.hours) })}
            </div>
          </li>
        {/each}
      </ul>
    </details>
  {/if}
  <p class="muted small">{t("claims-how")}</p>
</section>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  .claim {
    padding-block: 10px;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }
  .old {
    color: var(--colour-accent);
    font-weight: 600;
  }
</style>
