<script lang="ts">
  import { t } from "../i18n/runtime";
  import type { ChangeModel } from "./change";
  import Hoard from "./pictures/Hoard.svelte";
  import type { PictureName } from "./pictures/kept";
  import Plain from "./pictures/Plain.svelte";
  import Rose from "./pictures/Rose.svelte";
  import Wing from "./pictures/Wing.svelte";

  /**
   * The picture of a whole change (0.239.0; the owner, 30 Dec 2026: "in a spectacularly visual manner"): every file a piece of it, as
   * large as its lines are many, gathered by folder. Folded, it is a strip over the code with the file shown lit. The list beside it says
   * everything it shows and does everything it does, so it is kept from reading aloud; its totals are words.
   */
  let {
    model,
    picture,
    additions,
    deletions,
    folded,
    chosen,
    over,
    onopen,
    onover,
  }: {
    model: ChangeModel;
    picture: PictureName;
    /** The commit's own totals, which count files left out of the list too. */
    additions: number;
    deletions: number;
    folded: boolean;
    chosen: string | null;
    over: string | null;
    onopen: (index: number) => void;
    onover: (path: string | null) => void;
  } = $props();

  const DRAWN = { wing: Wing, hoard: Hoard, rose: Rose };
  const Picture = $derived(DRAWN[picture]);

  let width = $state(0);
  let height = $state(0);
  const groupNames = $derived(
    model.groups.map((group) =>
      group.rest
        ? t("code-picture-elsewhere")
        : group.folder || t("code-picture-top"),
    ),
  );
  const groupFacts = $derived(
    model.groups.map((group) => {
      const files = group.files.map((at) => model.files[at]!);
      const sum = (of: "additions" | "deletions") =>
        files.reduce((total, file) => total + file[of], 0);
      return t("code-picture-group", {
        files: files.length,
        additions: sum("additions"),
        deletions: sum("deletions"),
      });
    }),
  );
  const drawn = $derived({
    model,
    groupNames,
    groupFacts,
    width,
    height,
    folded,
    chosen,
    over,
    onopen,
    onover,
  });
</script>

<div
  class="stage"
  class:folded
  bind:clientWidth={width}
  bind:clientHeight={height}
>
  <div class="plain" aria-hidden="true"><Plain {...drawn} /></div>
  {#if width > 0 && height > 0}
    <div class="art" aria-hidden="true"><Picture {...drawn} /></div>
  {/if}
  {#if !folded}
    <p class="totals">
      <strong>{model.files.length}</strong>
      <span>{t("code-picture-files", { count: model.files.length })}</span>
      <strong class="plus">{t("code-added-count", { count: additions })}</strong
      >
      <span>{t("code-picture-added")}</span>
      <strong class="minus"
        >{t("code-removed-count", { count: deletions })}</strong
      >
      <span>{t("code-picture-removed")}</span>
    </p>
  {/if}
</div>

<style>
  /* `--totals` tells a picture whether the totals over it stand as a block or in one line. */
  .stage {
    --totals: block;
    container-type: size;
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: var(--colour-canvas);
  }
  .stage.folded {
    flex: none;
    height: 92px;
  }
  .art,
  .plain {
    position: absolute;
    inset: 0;
  }
  .plain {
    display: none;
  }
  :global(:root[data-stark]) .plain {
    display: block;
  }
  :global(:root[data-stark]) .art {
    display: none;
  }
  .totals {
    position: absolute;
    inset-block-start: 16px;
    inset-inline-start: 22px;
    display: flex;
    flex-direction: column;
    margin: 0;
    font-size: var(--type-small);
    line-height: 1.35;
    pointer-events: none;
  }
  .totals strong {
    font-family: var(--font-display);
    /* With large text, never taller than the picture they stand on. */
    font-size: min(2.5rem, 10.5cqh);
    font-weight: 600;
    /* The display face's own nought looks like the letter o. */
    font-variant-numeric: lining-nums;
    line-height: 1.05;
  }
  .totals span {
    margin-bottom: 4px;
    color: var(--colour-text-muted);
  }
  @container window (max-width: 56.25rem) {
    .stage {
      --totals: line;
    }
    .totals {
      flex-flow: row wrap;
      align-items: baseline;
      gap: 0 6px;
      inset-block-start: 8px;
      inset-inline-start: 16px;
    }
    .totals strong {
      font-size: 1.375rem;
    }
    .totals span {
      margin: 0 8px 0 0;
    }
  }
  .plus {
    color: var(--colour-success);
  }
  .minus {
    color: var(--colour-risk);
  }
</style>
