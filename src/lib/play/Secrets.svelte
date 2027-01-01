<script lang="ts">
  import { t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import { keyWords } from "../shortcuts/keys";
  import { keyFor } from "../shortcuts/state.svelte";
  import { foundCount, isFound } from "./found.svelte";
  import { SECRETS, type SecretId } from "./secrets";

  /**
   * The Secrets tab of About (0.256.0; `docs/delights.md`, "hidden from the eye, never from the record"): how many there are, which were
   * found, and, folded, where each is and what it reads.
   */
  let open = $state<SecretId[]>([]);
  const all = $derived(open.length === SECRETS.length);
  const key = $derived(keyWords(keyFor("search") ?? ""));

  const fold = (id: SecretId) =>
    (open = open.includes(id)
      ? open.filter((one) => one !== id)
      : [...open, id]);
</script>

<p>{t("secrets-count", { count: SECRETS.length, found: foundCount() })}</p>
<button
  type="button"
  class="action"
  onclick={() => (open = all ? [] : SECRETS.map((one) => one.id))}
  >{all ? t("secrets-fold") : t("secrets-show-all")}</button
>
<ul>
  {#each SECRETS as one, i (one.id)}
    {@const shown = open.includes(one.id)}
    {@const named = shown || isFound(one.id)}
    <li class="panel-part">
      <h3>
        {named ? t(one.name) : t("secrets-unnamed", { number: i + 1 })}
      </h3>
      <p class="small muted">
        {isFound(one.id) ? t("secrets-found") : t("secrets-not-found")}
      </p>
      <button
        type="button"
        class="action"
        aria-expanded={shown}
        onclick={() => fold(one.id)}
        >{shown
          ? t("secrets-hide-where", { number: i + 1 })
          : t("secrets-where", { number: i + 1 })}</button
      >
      {#if shown}
        <p>{t(one.where)}</p>
        {#if !one.at && key}<p class="small">
            {t("secrets-key", { key })}
          </p>{/if}
        <p class="small muted">{t(one.reads)}</p>
        {#if one.at}
          {@const { page, focus } = one.at}
          <button
            type="button"
            class="action"
            onclick={() => goPage(page, { ...focus })}
            >{t("secrets-go", { number: i + 1 })}</button
          >
        {/if}
      {/if}
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    gap: 14px;
    max-width: 80ch;
    margin: 18px 0 0;
    padding: 0;
    list-style: none;
  }
  h3 {
    margin: 0;
    font-size: var(--type-lead);
  }
  li p {
    margin: 6px 0;
  }
</style>
