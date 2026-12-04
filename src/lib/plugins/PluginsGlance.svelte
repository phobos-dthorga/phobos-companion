<script lang="ts">
  import { t } from "../i18n/runtime";
  import { formatUnixWhen } from "../shell/dates";
  import { added } from "./added.svelte";
  import { ASK_WORDS, diaryWords, EVERY_WORDS } from "./added";
  import { readDiary } from "./desktopClient";
  import type { DiaryEntry } from "./types";

  /**
   * One place for every plugin the person added (0.140.0, `docs/plugin-abilities.md`): what each is allowed, whether it works by
   * itself, and what happened, the newest first. What jobs did, with putting it back, is in the panel under this one.
   */
  const SHOWN = 10;
  let diary = $state<DiaryEntry[]>([]);
  let all = $state(false);
  const plugins = $derived(added.status?.plugins ?? []);
  const shown = $derived(all ? diary : diary.slice(0, SHOWN));

  async function load() {
    const answer = await readDiary();
    if (answer.state === "ready") diary = answer.diary;
  }

  // Asked as it opens and again after every press above and everything a plugin did by itself: each is a new standing.
  $effect(() => {
    void added.status;
    void load();
  });
</script>

<section id="settings-plugins-glance" aria-labelledby="glance-title">
  <h3 id="glance-title">{t("plugins-glance")}</h3>
  <p class="small">{t("plugins-glance-body")}</p>
  {#if plugins.length > 0}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="scroll"
      tabindex="0"
      role="region"
      aria-labelledby="glance-title"
    >
      <table>
        <thead>
          <tr>
            <th scope="col">{t("plugins-glance-plugin")}</th>
            <th scope="col">{t("plugins-glance-now")}</th>
            <th scope="col">{t("plugins-glance-allowed")}</th>
            <th scope="col">{t("plugins-glance-itself")}</th>
          </tr>
        </thead>
        <tbody>
          {#each plugins as plugin (plugin.id)}
            {@const allowed =
              plugin.card?.asks.filter((asked) => asked.allowed) ?? []}
            <tr>
              <th scope="row">{plugin.name} {plugin.version}</th>
              <td
                >{t(
                  plugin.problem
                    ? "plugins-glance-stopped"
                    : plugin.on
                      ? "plugins-glance-on"
                      : plugin.waits
                        ? "plugins-glance-waits"
                        : "plugins-glance-off",
                )}</td
              >
              <td>
                {#if allowed.length === 0}
                  {t("plugins-glance-nothing")}
                {:else}
                  <ul>
                    {#each allowed as asked, index (index)}
                      <li>
                        {t(ASK_WORDS[asked.kind], { name: asked.name ?? "" })}
                      </li>
                    {/each}
                  </ul>
                {/if}
              </td>
              <td
                >{t(
                  EVERY_WORDS[plugin.itself?.every ?? 0] ??
                    "plugin-itself-never",
                )}</td
              >
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
  <h4>{t("plugins-diary")}</h4>
  {#if diary.length === 0}
    <p class="muted small">{t("plugins-diary-none")}</p>
  {/if}
  <ul class="diary small">
    {#each shown as entry, index (index)}
      {@const said = diaryWords(entry)}
      <li class:failed={entry.what === "failed"}>
        <span class="muted">{formatUnixWhen(entry.time)}</span>
        <span
          >{t(said.key, said.args)}
          {#if entry.times > 1 && entry.since !== null}{t(
              "plugins-diary-times",
              {
                count: entry.times,
                since: formatUnixWhen(entry.since),
              },
            )}{/if}</span
        >
      </li>
    {/each}
  </ul>
  {#if diary.length > SHOWN}
    <button type="button" class="action" onclick={() => (all = !all)}
      >{all ? t("jobs-fewer") : t("jobs-all", { count: diary.length })}</button
    >
  {/if}
</section>

<style>
  section {
    margin: 12px 0 0;
    padding: 16px 20px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  h3 {
    margin-bottom: 6px;
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
  }

  h4 {
    margin: 16px 0 4px;
    font-size: 1rem;
    font-weight: 600;
  }

  .scroll {
    overflow-x: auto;
  }

  table {
    width: 100%;
    min-width: 560px;
    border-collapse: collapse;
    font-size: var(--type-small);
  }

  th,
  td {
    padding: 8px 12px 8px 0;
    border-top: 1px solid var(--colour-line);
    text-align: start;
    vertical-align: top;
    overflow-wrap: anywhere;
  }

  tbody th {
    border-bottom: none;
  }

  thead th {
    border-top: none;
    color: var(--colour-text-muted);
    font-weight: 600;
  }

  td ul {
    margin: 0;
    padding-inline-start: 18px;
  }

  .diary {
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
  }

  .diary li {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 12px;
    padding: 6px 0;
    border-top: 1px solid var(--colour-line);
    overflow-wrap: anywhere;
  }

  .diary .failed {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
  }
</style>
