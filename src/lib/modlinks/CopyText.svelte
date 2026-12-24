<script lang="ts">
  import { t } from "../i18n/runtime";

  /** A short text with Copy beside it (0.219.0): a mod's package ID or Workshop number. `label` says what is copied. */
  let { text, label }: { text: string; label: string } = $props();

  let copied = $state<"yes" | "no" | null>(null);

  $effect(() => {
    void text;
    copied = null;
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      copied = "yes";
    } catch {
      copied = "no";
    }
  }
</script>

<span class="copy">
  <code>{text}</code>
  <button type="button" class="action small" aria-label={label} onclick={copy}
    >{t("modlinks-copy")}</button
  >
  <span class="small" role="status"
    >{copied === null
      ? ""
      : t(copied === "yes" ? "modlinks-copied" : "modlinks-copy-failed")}</span
  >
</span>

<style>
  .copy {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
  }

  code {
    overflow-wrap: anywhere;
  }
</style>
