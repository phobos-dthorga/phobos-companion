<script lang="ts">
  import { onMount } from "svelte";
  import { LOCALE, t } from "../i18n/runtime";
  import { goPage } from "../navigation/navigation.svelte";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Panel from "../shell/Panel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import { formatSize } from "../shell/sizes";
  import { thisPage } from "../shell/thisPage.svelte";
  import { readSpeed, type SpeedReading } from "./desktopClient";
  import {
    aboveLightest,
    changed,
    EVERY,
    formatTook,
    history,
    measuringCost,
    pressedPage,
    ranked,
    type Order,
    type SpeedRow,
  } from "./speed";

  /**
   * How long the Companion's own pages take to open (0.208.0; phobos-rimworld's slice sp-s1.2): every page ranked by the person's
   * own openings, one version against another, and one page version by version. It only reads what the host kept.
   */
  const { here, setFocus, onReturn } = thisPage();

  let reading = $state<SpeedReading>({ state: "reading" });

  async function load() {
    reading = await readSpeed();
  }
  onMount(load);
  onReturn(() => void load());

  const report = $derived(reading.state === "ready" ? reading.report : null);
  const versions = $derived(report?.versions ?? []);
  /** The newest first, as a list of versions is read. */
  const names = $derived(versions.map((one) => one.version).reverse());

  let picked = $state<string | null>(null);
  let pickedAgainst = $state<string | null>(null);
  let order = $state<Order>("in-all");
  const chosen = $derived(picked ?? names[0] ?? EVERY);
  /** Against the version before the one shown, unless another is chosen; "" for none. */
  const against = $derived(
    chosen === EVERY
      ? ""
      : (pickedAgainst ?? names[names.indexOf(chosen) + 1] ?? ""),
  );

  const rows = $derived(ranked(versions, chosen, order));
  const before = $derived(
    against && against !== chosen ? ranked(versions, against, order) : [],
  );
  const one = $derived(here().focus.opened ?? "");
  const past = $derived(one ? history(versions, one) : []);

  /** "start" is the program's own start; a page the program no longer has keeps its short name. */
  function nameOf(page: string): string {
    const pressed = pressedPage(page);
    if (pressed !== null)
      return t("about-speed-pressed", { page: t(`page-${pressed}`) });
    return page === "start" ? t("about-speed-start") : t(`page-${page}`);
  }
  const took = (ms: number) => formatTook(ms, LOCALE);
  const count = (value: number) =>
    value.toLocaleString(LOCALE, { maximumFractionDigits: 1 });
  const ready = (row: SpeedRow) =>
    row.openings > 0 ? took(row.readyMs) : t("about-speed-never-ready");

  /** Nothing where no kept answer was shown; how many openings had one, where not all did (0.214.0). */
  function readable(row: SpeedRow): string {
    if (row.readableMs === null) return "";
    const all = row.openings + row.left;
    const time = took(row.readableMs);
    return row.readableOpenings < all
      ? t("about-speed-readable-some", {
          time,
          some: count(row.readableOpenings),
          all: count(all),
        })
      : time;
  }

  /** What came before a start's first page (0.246.0); nothing for a page, or a start timed before then. */
  function startOf(row: SpeedRow): string {
    if (row.windowMs === null || row.scriptsMs === null) return "";
    return t("about-speed-before", {
      window: took(row.windowMs),
      scripts: took(row.scriptsMs),
    });
  }

  function changeOf(row: SpeedRow): string {
    const change = changed(
      row,
      before.find((other) => other.page === row.page),
    );
    if (change.kind === "none") return "–";
    if (change.kind === "few") return t("about-speed-few");
    if (change.kind === "same") return t("about-speed-same");
    return t(
      change.kind === "faster" ? "about-speed-faster" : "about-speed-slower",
      { time: took(change.ms) },
    );
  }

  function memoryOf(row: SpeedRow): string {
    const above = aboveLightest(row, rows);
    if (row.memoryBytes === null || above === null) return "–";
    return t("about-speed-memory", {
      size: formatSize(row.memoryBytes, LOCALE),
      above: formatSize(above, LOCALE),
    });
  }
</script>

{#snippet figures(row: SpeedRow)}
  <td class="number">{took(row.waitedMs)}</td>
  <td class="number"
    >{t("about-speed-tools", {
      time: took(row.kitMs),
      runs: count(row.runs),
    })}</td
  >
  <td class="number">{formatSize(row.answerBytes, LOCALE)}</td>
  <td class="number">{took(row.drawMs)}</td>
{/snippet}

{#snippet figureHeads()}
  <th scope="col" class="number">{t("about-speed-waited")}</th>
  <th scope="col" class="number">{t("about-speed-in-tools")}</th>
  <th scope="col" class="number">{t("about-speed-answer")}</th>
  <th scope="col" class="number">{t("about-speed-draw")}</th>
{/snippet}

<Panel
  id="about-speed"
  title={t("about-speed-title")}
  lead={t("about-speed-lead")}
>
  {#if reading.state === "reading"}
    <Placeholder shape="rows" rows={4} />
  {:else if reading.state === "browser"}
    <p class="muted">{t("about-browser")}</p>
  {:else if reading.state === "failed"}
    <FailurePanel failure={reading.failure} onretry={load} />
  {:else if report}
    {#if report.problem}
      <p role="status">
        {t("about-speed-problem", { problem: report.problem })}
      </p>
    {/if}
    {#if !report.measuring}
      <p class="muted">{t("about-speed-not-measuring")}</p>
    {:else if versions.length === 0}
      <p class="muted">{t("about-speed-none")}</p>
    {:else}
      <div class="choices">
        <label class="field">
          <span class="small muted">{t("about-speed-version")}</span>
          <select
            value={chosen}
            onchange={(event) => {
              picked = event.currentTarget.value;
              pickedAgainst = null;
            }}
          >
            {#each names as name (name)}<option value={name}>{name}</option
              >{/each}
            <option value={EVERY}>{t("about-speed-every")}</option>
          </select>
        </label>
        {#if chosen !== EVERY && names.length > 1}
          <label class="field">
            <span class="small muted">{t("about-speed-against")}</span>
            <select
              value={against}
              onchange={(event) => (pickedAgainst = event.currentTarget.value)}
            >
              <option value="">{t("about-speed-against-none")}</option>
              {#each names.filter((name) => name !== chosen) as name (name)}
                <option value={name}>{name}</option>
              {/each}
            </select>
          </label>
        {/if}
        <label class="field">
          <span class="small muted">{t("about-speed-order")}</span>
          <select bind:value={order}>
            <option value="in-all">{t("about-speed-order-in-all")}</option>
            <option value="one">{t("about-speed-order-one")}</option>
          </select>
        </label>
        <button type="button" class="action" onclick={load}
          >{t("about-speed-again")}</button
        >
      </div>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (a wide table is moved sideways with the keys) -->
      <div
        class="table"
        role="region"
        aria-label={t("about-speed-title")}
        tabindex="0"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">{t("about-speed-page")}</th>
              <th scope="col" class="number">{t("about-speed-in-all")}</th>
              <th scope="col" class="number">{t("about-speed-readable")}</th>
              <th scope="col" class="number">{t("about-speed-ready")}</th>
              {#if before.length > 0}
                <th scope="col"
                  >{t("about-speed-change", { version: against })}</th
                >
              {/if}
              <th scope="col" class="number">{t("about-speed-openings")}</th>
              {@render figureHeads()}
              <th scope="col" class="number">{t("about-speed-held")}</th>
            </tr>
          </thead>
          <tbody>
            {#each rows as row (row.page)}
              <tr>
                <th scope="row">
                  <button
                    type="button"
                    class="link"
                    aria-pressed={one === row.page}
                    onclick={() =>
                      setFocus({
                        ...here().focus,
                        opened: one === row.page ? "" : row.page,
                      })}>{nameOf(row.page)}</button
                  >
                  {#if startOf(row)}<div class="small muted before">
                      {startOf(row)}
                    </div>{/if}
                </th>
                <td class="number">{took(row.inAllMs)}</td>
                <td class="number">{readable(row)}</td>
                <td class="number">{ready(row)}</td>
                {#if before.length > 0}<td>{changeOf(row)}</td>{/if}
                <td class="number"
                  >{row.left > 0
                    ? t("about-speed-left", {
                        openings: count(row.openings),
                        left: count(row.left),
                      })
                    : count(row.openings)}</td
                >
                {@render figures(row)}
                <td class="number">{memoryOf(row)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      {#if past.length > 0}
        <h3>{t("about-speed-past", { page: nameOf(one) })}</h3>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (a wide table is moved sideways with the keys) -->
        <div
          class="table"
          role="region"
          aria-label={t("about-speed-past", { page: nameOf(one) })}
          tabindex="0"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">{t("about-speed-version")}</th>
                <th scope="col">{t("about-speed-last")}</th>
                <th scope="col" class="number">{t("about-speed-readable")}</th>
                <th scope="col" class="number">{t("about-speed-ready")}</th>
                <th scope="col" class="number">{t("about-speed-slowest")}</th>
                <th scope="col" class="number">{t("about-speed-openings")}</th>
                {@render figureHeads()}
              </tr>
            </thead>
            <tbody>
              {#each past as { version, last, row } (version)}
                <tr>
                  <th scope="row">{version}</th>
                  <td>{last}</td>
                  <td class="number">{readable(row)}</td>
                  <td class="number">{ready(row)}</td>
                  <td class="number">{took(row.slowestMs)}</td>
                  <td class="number">{count(row.openings)}</td>
                  {@render figures(row)}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}

      <p class="small muted">
        {t("about-speed-cost", { cost: took(measuringCost(rows)) })}
      </p>
      <details>
        <summary>{t("about-speed-how-title")}</summary>
        <p class="small">{t("about-speed-how-counts")}</p>
        <p class="small">{t("about-speed-how-readable")}</p>
        <p class="small">{t("about-speed-how-tools")}</p>
        <p class="small">{t("about-speed-how-start")}</p>
        <p class="small">{t("about-speed-how-memory")}</p>
      </details>
    {/if}
    <p class="small muted">{t("about-speed-where")}</p>
    <p class="small path">{report.folder}</p>
    <button
      type="button"
      class="action"
      onclick={() =>
        goPage("settings", { tab: "folders", key: "companionSpeedPath" })}
      >{t("about-speed-folder")}</button
    >
  {/if}
</Panel>

<style>
  .choices {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 8px 16px;
    margin-bottom: 12px;
  }

  .field {
    display: grid;
    gap: 4px;
  }

  .table {
    overflow-x: auto;
  }

  table {
    border-collapse: collapse;
    font-size: var(--type-small);
  }

  th,
  td {
    padding: 4px 10px;
    text-align: start;
    vertical-align: baseline;
    border-bottom: 1px solid var(--colour-line);
  }

  td {
    white-space: nowrap;
  }

  .before {
    max-width: 26ch;
    font-weight: normal;
  }

  .link {
    min-height: var(--control-min);
    padding: 0;
    font: inherit;
    color: var(--colour-text);
    text-align: start;
    text-decoration: underline;
    text-decoration-color: var(--colour-line);
    text-underline-offset: 3px;
    background: none;
    border: none;
    cursor: pointer;
  }

  .link:hover,
  .link:focus-visible,
  .link[aria-pressed="true"] {
    color: var(--colour-accent);
    text-decoration-color: currentColor;
  }

  .number {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  .path {
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    overflow-wrap: anywhere;
    user-select: text;
  }
</style>
