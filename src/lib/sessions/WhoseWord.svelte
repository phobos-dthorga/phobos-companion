<script lang="ts">
  import { t } from "../i18n/runtime";

  /** Who a line is from (0.250.0; `docs/what-next.md`): worked out by plain code, the person's own word, or what an AI says (0.252.0). */
  let { yours = false, by = "" }: { yours?: boolean; by?: string } = $props();
</script>

<span class="word" class:yours class:said={by !== ""}>
  <svg viewBox="0 0 16 16" aria-hidden="true">
    {#if yours}
      <circle cx="8" cy="4.5" r="3.2" fill="currentColor" />
      <path d="M2 15Q2 9 8 9T14 15Z" fill="currentColor" />
    {:else if by}
      <path
        d="M2 2h12v9H7l-3 3v-3H2Z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    {:else}
      <path
        d="M2 8l4 4l8 -9"
        fill="none"
        stroke="currentColor"
        stroke-width="2.4"
      />
    {/if}
  </svg>{by
    ? t("next-suggested-by", { who: by })
    : t(yours ? "next-yours" : "next-worked-out")}</span
>

<style>
  .word {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    color: var(--colour-observed);
    font-size: 0.875rem;
    white-space: nowrap;
    vertical-align: -3px;
  }
  .yours {
    color: var(--colour-accent);
  }
  .said {
    color: var(--colour-comparison);
  }
  svg {
    flex: none;
    width: 16px;
    height: 16px;
  }
</style>
