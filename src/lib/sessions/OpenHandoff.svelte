<script lang="ts">
  import type { SessionWay } from "../notes/notes";
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import { openHandoff } from "./desktopClient";
  import { windowsOf, type Handoff, type OpensIn } from "./starting";

  /**
   * Opens one waiting handoff in the person's editor (0.244.0; `docs/starting-and-speaking.md`, CC37 to CC44): a new tab with its words in
   * the box, in its project's own window or the one in front, by the person's setting. **It sends nothing**: they read it there and press
   * Enter. Where it cannot open, the button stays, greyed, and says what is missing; Copy, beside it, always works.
   */
  let {
    handoff,
    opensIn,
    way,
    onopened,
  }: {
    handoff: Pick<Handoff, "id" | "name" | "folder">;
    opensIn: OpensIn;
    way: SessionWay;
    onopened?: () => void;
  } = $props();
  const { locked } = thisPage();

  let opening = $state(false);
  let said = $state<{ words: string; refused: boolean } | null>(null);
  const editor = $derived("editor" in way ? way.editor : "Visual Studio Code");
  const missing = $derived(
    way.state === "no-editor"
      ? t("handoff-no-editor")
      : way.state === "no-panel"
        ? t("handoff-no-panel", { panel: way.panel, editor: way.editor })
        : way.state === "off"
          ? t("note-panel-off")
          : null,
  );

  async function open(front: boolean) {
    if (opening) return;
    opening = true;
    said = { words: t("handoff-opening"), refused: false };
    const answer = await openHandoff(handoff.id, front);
    said =
      answer.state === "ready"
        ? {
            words: t(
              answer.answer.ownWindow
                ? "handoff-opened-own"
                : "handoff-opened-front",
              { editor: answer.answer.editor },
            ),
            refused: false,
          }
        : {
            words: t("handoff-open-failed", { reason: answer.failure.detail }),
            refused: true,
          };
    opening = false;
    if (answer.state === "ready") onopened?.();
  }
</script>

{#each windowsOf(opensIn) as which (which)}
  {@const why =
    missing ??
    (which === "own" && handoff.folder === null
      ? t("handoff-no-folder")
      : null)}
  {@const words = t(
    opensIn === "both" && which === "own"
      ? "handoff-open-own"
      : opensIn === "both"
        ? "handoff-open-front"
        : "handoff-open",
    { editor },
  )}
  <button
    type="button"
    class="action"
    disabled={why !== null || opening || locked()}
    aria-label={`${words}: ${handoff.name}`}
    aria-describedby={why ? `why-${handoff.id}-${which}` : undefined}
    onclick={() => void open(which === "front")}>{words}</button
  >
  {#if why && (which === "own" || !missing || opensIn === "front")}
    <span id={`why-${handoff.id}-${which}`} class="muted small">{why}</span>
  {/if}
{/each}
<span class="small said" class:refused={said?.refused} role="status"
  >{said?.words ?? ""}</span
>

<style>
  .said:empty {
    display: none;
  }
  .refused {
    color: var(--colour-risk);
  }
</style>
