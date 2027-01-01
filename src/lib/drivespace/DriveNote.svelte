<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { LOCALE, t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { every } from "../shell/every";
  import { lessOften } from "../shell/quiet.svelte";
  import { formatSize } from "../shell/sizes";
  import { thisPage } from "../shell/thisPage.svelte";
  import { readDrives } from "./desktopClient";
  import {
    nameOf,
    putOffNow,
    readPutOff,
    STATE_WORDS,
    toMention,
  } from "./presentation";
  import { keepPutOff, keptPutOff } from "./putOff";
  import type { Drive } from "./types";

  /**
   * On Home (0.247.0; the owner's card of 31 Dec 2026, "Two steps"): which drives are getting full or nearly full, read each time Home is
   * shown, so the figure is never an old one. **Remind me in a week** puts it off, unless the drive gets worse meanwhile. Nothing
   * shows while every drive has room, or when they cannot be read.
   */
  let { game }: { game: string | null } = $props();

  const EVERY_MS = 5 * 60 * 1000;

  let drives = $state.raw<Drive[]>([]);
  let putOff = $state.raw(readPutOff(keptPutOff()));
  let now = $state(Date.now());
  const full = $derived(toMention(drives, putOff, now));

  async function read() {
    const answer = await readDrives();
    if (answer.state !== "ready") return;
    now = Date.now();
    drives = answer.drives;
  }
  thisPage().whileShown(() => {
    void read();
    return every(EVERY_MS, lessOften(read));
  });

  const size = (bytes: number) => formatSize(bytes, LOCALE);
  function later() {
    putOff = putOffNow(full, putOff, Date.now());
    keepPutOff(putOff);
  }
</script>

{#if full.length > 0}
  <NoteRow
    title={t("drivespace-note-title", { count: full.length })}
    attention={full.some((one) => one.state === "nearly")}
  >
    {#each full as one (one.id)}
      <p>
        {t("drivespace-note-one", {
          drive: nameOf(one),
          state: t(STATE_WORDS[one.state] ?? "drivespace-low"),
          free: size(one.free),
          total: size(one.total),
        })}
      </p>
    {/each}
    {#snippet actions()}
      <button
        type="button"
        class="action"
        onclick={() =>
          go({
            page: "drivespace",
            game,
            focus: { drive: full[0]!.id, folder: "" },
            dialog: null,
          })}>{t("drivespace-note-go")}</button
      >
      <button type="button" class="action" onclick={later}
        >{t("drivespace-note-later")}</button
      >
    {/snippet}
  </NoteRow>
{/if}
