<script lang="ts">
  import NoteRow from "../home/NoteRow.svelte";
  import { t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { every } from "../shell/every";
  import { lessOften } from "../shell/quiet.svelte";
  import { thisPage } from "../shell/thisPage.svelte";
  import { notNow, readNotices } from "./desktopClient";
  import { linesFor, type Notice, type NoticeLine } from "./notices";

  /**
   * On Home (0.251.0; `docs/what-next.md`, CC84 to CC90 and CC107): what is worth knowing of the agent sessions, a line for each, and one for
   * three of a kind. Each has its own switch in Settings. A question's sentence is not shown here, only that one stands: it is on What
   * next. Nothing shows when the kit cannot be asked.
   */
  let { game }: { game: string | null } = $props();
  const { whileShown, locked } = thisPage();
  const AGAIN_MS = 60_000;

  let notices = $state.raw<Notice[]>([]);
  let busy = $state(false);
  const lines = $derived(linesFor(notices));

  async function load() {
    const answer = await readNotices();
    if (answer.state === "ready") notices = answer.answer.notices;
  }
  whileShown(() => {
    void load();
    return every(
      AGAIN_MS,
      lessOften(() =>
        document.visibilityState === "visible" ? load() : undefined,
      ),
    );
  });

  async function away(line: NoticeLine) {
    if (busy) return;
    busy = true;
    await notNow(line.of.map((one) => one.key));
    await load();
    busy = false;
  }
</script>

{#each lines as line (line.of[0]!.key)}
  {@const title = t(line.key, line.args)}
  <NoteRow {title} attention={line.kind === "waits"}>
    {#if line.of.length === 1 && line.of[0]!.facts.why}
      <p>{line.of[0]!.facts.why}</p>
    {:else if line.kind === "long"}
      <p>{t("notice-long-do")}</p>
    {/if}
    {#snippet actions()}
      <button
        type="button"
        class="action"
        aria-label={`${t("sessions-open")}: ${title}`}
        onclick={() =>
          go({
            page: "sessions",
            game,
            focus: { tab: line.kind === "waits" ? "work" : "next" },
            dialog: null,
          })}>{t("sessions-open")}</button
      >
      <button
        type="button"
        class="action"
        aria-label={`${t("notice-not-now")}: ${title}`}
        disabled={busy || locked()}
        onclick={() => void away(line)}>{t("notice-not-now")}</button
      >
    {/snippet}
  </NoteRow>
{/each}
