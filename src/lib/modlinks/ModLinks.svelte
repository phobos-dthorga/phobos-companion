<script lang="ts">
  import { t } from "../i18n/runtime";
  import { openModLink, workshopAddress, type LinkKind } from "./desktopClient";

  /**
   * A mod's pages (0.219.0, phobos-rimworld's slice cg-s2; the owner's card: Steam, browser, Copy link), the same wherever a mod is
   * named. A mod with no Workshop page keeps the first button, greyed, with the reason. `own` is the address its own files give.
   */
  let {
    name,
    number = "",
    own = "",
  }: { name: string; number?: string | null; own?: string | null } = $props();

  let said = $state<{ text: string; refused: boolean } | null>(null);
  const why = $props.id();

  $effect(() => {
    void number;
    void own;
    said = null;
  });

  async function open(kind: LinkKind, what: string) {
    said = null;
    const answer = await openModLink(kind, what);
    if (answer.state === "failed")
      said = {
        text: t("modlinks-failed", { reason: answer.failure.detail }),
        refused: true,
      };
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(workshopAddress(number ?? ""));
      said = { text: t("modlinks-link-copied"), refused: false };
    } catch {
      said = { text: t("modlinks-copy-failed"), refused: true };
    }
  }
</script>

<span class="links" role="group" aria-label={t("modlinks-label", { name })}>
  {#if number}
    <button
      type="button"
      class="action"
      onclick={() => open("steam", number ?? "")}>{t("modlinks-steam")}</button
    >
    <button
      type="button"
      class="action"
      onclick={() => open("browser", number ?? "")}
      >{t("modlinks-browser")}</button
    >
    <button type="button" class="action" onclick={copy}
      >{t("modlinks-copy-link")}</button
    >
  {:else}
    <button type="button" class="action" disabled aria-describedby={why}
      >{t("modlinks-steam")}</button
    >
    <span id={why} class="muted small">{t("modlinks-none")}</span>
  {/if}
  {#if own}
    <button type="button" class="action" onclick={() => open("own", own ?? "")}
      >{t("modlinks-own")}</button
    >
  {/if}
  <span class="small" class:refused={said?.refused} role="status"
    >{said?.text ?? ""}</span
  >
</span>

<style>
  .links {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .refused {
    color: var(--colour-risk);
  }
</style>
