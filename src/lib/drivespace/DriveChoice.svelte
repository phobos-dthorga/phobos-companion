<script lang="ts">
  import { LOCALE, t } from "../i18n/runtime";
  import { formatUnixWhen } from "../shell/dates";
  import { formatSize } from "../shell/sizes";
  import { hundredths, nameOf, STATE_WORDS } from "./presentation";
  import type { Drive } from "./types";

  /** The drives of this PC as choices (0.247.0): each with its room, how full it is in words and as a bar, and when it was last looked at. */
  let {
    drives,
    chosen,
    onchoose,
  }: {
    drives: Drive[];
    chosen: string | null;
    onchoose: (drive: string) => void;
  } = $props();

  const size = (bytes: number) => formatSize(bytes, LOCALE);
</script>

<div class="drives" role="group" aria-label={t("drivespace-drives")}>
  {#each drives as drive (drive.id)}
    {@const words = STATE_WORDS[drive.state]}
    <button
      type="button"
      class="toggle drive {drive.state}"
      aria-pressed={drive.id === chosen}
      onclick={() => onchoose(drive.id)}
    >
      <span class="name">{nameOf(drive)}</span>
      <span
        >{t("drivespace-free", {
          free: size(drive.free),
          total: size(drive.total),
        })}</span
      >
      <span class="bar" aria-hidden="true"
        ><span
          style:width={`${hundredths(drive.total - drive.free, drive.total)}%`}
        ></span></span
      >
      {#if words}<strong class="full"
          ><span aria-hidden="true">◆</span> {t(words)}</strong
        >{/if}
      <span class="small muted"
        >{drive.lastLook === null
          ? t("drivespace-never")
          : t("drivespace-looked", {
              when: formatUnixWhen(drive.lastLook),
            })}</span
      >
    </button>
  {/each}
</div>

<style>
  .drives {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
    gap: 10px;
    margin-block: 0 16px;
  }
  .drive {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding: 10px 14px;
    text-align: start;
    overflow-wrap: anywhere;
    --fill: var(--page-hue);
  }
  .low {
    --fill: var(--colour-accent);
  }
  .nearly {
    --fill: var(--colour-risk);
  }
  .name {
    font-size: var(--type-lead);
    font-weight: 600;
    color: var(--colour-text);
  }
  .full {
    color: var(--colour-text);
  }
  .full span {
    color: var(--fill);
  }
  .bar {
    width: 100%;
    height: 10px;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 3px;
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--fill);
  }
</style>
