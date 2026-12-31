<script lang="ts">
  import LineDiff from "../chat/LineDiff.svelte";
  import { lineDiff } from "../chat/presentation";
  import { t } from "../i18n/runtime";

  /**
   * Changes left unsaved to something that was itself changed since (0.248.0): both are kept, and the person says which stands. Putting
   * them in only fills the editor; saving stays a press of its own. Letting them go asks first.
   */
  let {
    what,
    now,
    kept,
    disabled = false,
    onuse,
    onleave,
  }: {
    /** What was changed, named: "The Workshop page of Base". */
    what: string;
    /** The two as texts, for a comparison line by line, where they are texts. */
    now?: string;
    kept?: string;
    disabled?: boolean;
    onuse: () => void;
    onleave: () => void;
  } = $props();

  let asking = $state(false);
  const id = $props.id();
</script>

<section class="panel-part" aria-labelledby={id}>
  <h4 {id}>{t("unfinished-changed-title")}</h4>
  <p>{t("unfinished-changed-body", { what })}</p>
  {#if now !== undefined && kept !== undefined}
    <details>
      <summary>{t("unfinished-changed-compare")}</summary>
      <LineDiff
        lines={lineDiff(now, kept)}
        label={t("unfinished-changed-compare")}
      />
    </details>
  {/if}
  <div class="buttons" role="group" aria-labelledby={id}>
    {#if asking}
      <span>{t("reopening-let-go-sure")}</span>
      <button
        type="button"
        class="action danger"
        {disabled}
        onclick={() => {
          asking = false;
          onleave();
        }}>{t("reopening-let-go-yes")}</button
      >
      <button type="button" class="action" onclick={() => (asking = false)}
        >{t("reopening-let-go-no")}</button
      >
    {:else}
      <button type="button" class="action" {disabled} onclick={onuse}
        >{t("unfinished-changed-use")}</button
      >
      <button
        type="button"
        class="action"
        {disabled}
        onclick={() => (asking = true)}>{t("unfinished-changed-leave")}</button
      >
    {/if}
  </div>
</section>

<style>
  section {
    margin-bottom: 14px;
    border-inline-start: 3px solid var(--colour-accent);
    padding-inline-start: 12px;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }
</style>
