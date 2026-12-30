<script lang="ts">
  import { t } from "../i18n/runtime";

  /**
   * A button that copies words not shown beside it (0.240.0): what to tell a session, or lines for a file. It says whether it did. Words that
   * take a moment to read are given as a function, asked only when it is pressed; null where they could not be read.
   */
  let {
    text,
    words,
  }: { text: string | (() => Promise<string | null>); words: string } =
    $props();

  let copied = $state<"yes" | "no" | null>(null);

  $effect(() => {
    void text;
    copied = null;
  });

  async function copy() {
    try {
      const copying = typeof text === "string" ? text : await text();
      if (copying === null) throw new Error("nothing to copy");
      await navigator.clipboard.writeText(copying);
      copied = "yes";
    } catch {
      copied = "no";
    }
  }
</script>

<span class="copy">
  <button type="button" class="action" onclick={copy}>{words}</button>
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
</style>
