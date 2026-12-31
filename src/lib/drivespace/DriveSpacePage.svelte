<script lang="ts">
  import { untrack } from "svelte";
  import { LOCALE, t } from "../i18n/runtime";
  import { go } from "../navigation/navigation.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import { every } from "../shell/every";
  import FailurePanel from "../shell/FailurePanel.svelte";
  import Panel from "../shell/Panel.svelte";
  import Placeholder from "../shell/Placeholder.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { heard, started, type ProgressState } from "../shell/progress";
  import { formatSize } from "../shell/sizes";
  import { thisPage } from "../shell/thisPage.svelte";
  import type { Failure } from "../shell/types";
  import { lookNow, openLevel, readDrives } from "./desktopClient";
  import DriveChoice from "./DriveChoice.svelte";
  import { folderOf, wordFor } from "./places";
  import {
    driveShown,
    hundredths,
    largestOf,
    listsNothing,
    nameOf,
    shareWords,
    split,
    within,
  } from "./presentation";
  import ThingRow from "./ThingRow.svelte";
  import type { Drive, LevelAnswer } from "./types";

  /**
   * Drive space (0.247.0; the owner's go and cards of 31 Dec 2026): how full each drive is, what fills it, opened level by level, what changed
   * since the look before, and what could not be read, from the kit's `drive-space`. **It only reads**: nothing here deletes, and no
   * word of it says that a thing may go; that is Clean up's, and the person's. The last look shows at once with its date; **Look now**
   * reads the drive again. No name of the person's files leaves the page: a folder is in its address as a word that says nothing
   * (`places.ts`), and every name is covered in a picture and in a question to an AI (`data-secret`).
   */
  const { here, setFocus, offerKeys, readsAgain, whileShown, keepWhile } =
    thisPage();

  /** How often the free room is read again while the page is in front (agent default). */
  const FRESH_MS = 60 * 1000;

  let drives = $state.raw<Drive[] | null>(null);
  let failure = $state<Failure | null>(null);
  type Reading =
    | { state: "reading" }
    | { state: "ready"; of: string; answer: LevelAnswer }
    | { state: "failed"; failure: Failure };
  let reading = $state.raw<Reading | null>(null);
  /** The drive being read now, and how far it is. One at a time: a second would only slow both. */
  let looking = $state<{ drive: string; progress: ProgressState } | null>(null);
  let refused = $state<{ drive: string; failure: Failure } | null>(null);
  let request = 0;
  let root = $state<HTMLElement>();

  const drive = $derived(
    drives ? driveShown(drives, here().focus.drive) : null,
  );
  const at = $derived(folderOf(here().focus.folder));
  const size = (bytes: number) => formatSize(bytes, LOCALE);

  async function readFigures() {
    const answer = await readDrives();
    if (answer.state === "ready") {
      drives = answer.drives;
      failure = null;
    } else if (!drives) failure = answer.failure;
  }

  /** The level shown, from what the last look kept. What is on screen stays while another look's answer for it is read. */
  async function load(id: string, folder: string) {
    const mine = ++request;
    const of = `${id} ${folder}`;
    if (reading?.state !== "ready" || reading.of !== of)
      reading = { state: "reading" };
    const answer = await openLevel(id, folder);
    if (mine !== request) return;
    reading =
      answer.state === "ready"
        ? { state: "ready", of, answer: answer.answer }
        : answer;
  }

  // Another drive or folder, or a newer look at this one: the program's own daily look too, once the figures say so.
  const shown = $derived(
    drive && drive.lastLook !== null ? `${drive.id} ${drive.lastLook}` : null,
  );
  $effect(() => {
    void shown;
    void at;
    untrack(() => {
      if (drive && drive.lastLook !== null) void load(drive.id, at);
      else {
        request++;
        reading = null;
      }
    });
  });

  whileShown(() => {
    void readFigures();
    return every(FRESH_MS, readFigures);
  });
  readsAgain([], readFigures);
  keepWhile(() => looking !== null);

  async function look(one: Drive) {
    if (looking) return;
    refused = null;
    looking = { drive: one.id, progress: started() };
    const answer = await lookNow(one.id, (message) => {
      if (looking)
        looking = { ...looking, progress: heard(looking.progress, message) };
    });
    looking = null;
    if (answer.state === "failed")
      refused = { drive: one.id, failure: answer.failure };
    else if (answer.answer.notKept && drive?.id === one.id) {
      // No room to keep it: it is shown all the same, and nothing below the top can be opened.
      request++;
      reading = { state: "ready", of: `${one.id} `, answer: answer.answer };
      return;
    }
    await readFigures();
  }

  const choose = (id: string) => setFocus({ drive: id, folder: "" });
  /** A folder opened is a step of the trail, so Back goes up again the way the person came. */
  const open = (folder: string) =>
    go({
      ...here(),
      focus: { drive: drive?.id ?? "", folder: wordFor(folder) },
      dialog: null,
    });

  const rows = () => [
    ...(root?.querySelectorAll<HTMLElement>("[data-thing]") ?? []),
  ];
  /** J and K: the keyboard to the next folder or file, or the one before. */
  function step(by: 1 | -1) {
    const all = rows();
    if (all.length === 0) return;
    const now = all.findIndex((row) => row === document.activeElement);
    const next =
      now < 0
        ? by > 0
          ? 0
          : all.length - 1
        : Math.min(all.length - 1, Math.max(0, now + by));
    all[next]!.focus();
    all[next]!.scrollIntoView({ block: "nearest" });
  }
  offerKeys({
    scope: "drivespace",
    inDialog: false,
    run: {
      "drivespace.next": () => step(1),
      "drivespace.previous": () => step(-1),
    },
  });
</script>

{#snippet answered(answer: LevelAnswer, one: Drive)}
  {@const level = answer.level}
  {@const top = level.at === ""}
  {@const canOpen = !answer.notKept}
  <Panel id="drivespace-level" title={t("drivespace-level")}>
    <nav class="crumbs" aria-label={t("drivespace-crumbs")}>
      <button
        type="button"
        class="crumb"
        aria-current={top ? "page" : undefined}
        onclick={() => open("")}>{one.name}</button
      >
      {#each level.crumbs as crumb, i (crumb.at)}
        <span aria-hidden="true">›</span>
        <button
          type="button"
          class="crumb"
          aria-current={i === level.crumbs.length - 1 ? "page" : undefined}
          onclick={() => open(crumb.at)}
          ><span data-secret>{crumb.name}</span></button
        >
      {/each}
    </nav>
    <p>
      {t(top ? "drivespace-level-top" : "drivespace-level-says", {
        size: size(level.bytes),
        files: level.files,
        share: shareWords(
          level.bytes,
          one.total,
          LOCALE,
          t("drivespace-under-one"),
        ),
      })}
    </p>
    {#if level.branchesAt && canOpen}
      {@const divides = level.branchesAt}
      <p class="jump">
        {t("drivespace-divides", { size: size(divides.bytes) })}
        <button type="button" class="action" onclick={() => open(divides.at)}
          >{t("drivespace-divides-go")}
          <span data-secret>{divides.name}</span></button
        >
      </p>
    {/if}
    {#if listsNothing(level)}
      <p>{t("drivespace-nothing")}</p>
    {:else}
      {@const most = largestOf(level.items)}
      <ul>
        {#each level.items as thing (thing.path)}
          <ThingRow
            {thing}
            {most}
            whole={level.bytes}
            onopen={thing.opens && canOpen
              ? () => open(within(one.root, thing.path) ?? "")
              : null}
          />
        {/each}
      </ul>
    {/if}
    {#if level.more > 0}
      <p class="small">
        {t("drivespace-more", {
          count: level.more,
          size: size(level.moreBytes),
        })}
      </p>
    {/if}
    {#if level.restBytes > 0}
      <p class="small muted">
        {t("drivespace-rest", { size: size(level.restBytes) })}
      </p>
    {/if}
  </Panel>

  {#if top}
    <Panel id="drivespace-changed" title={t("drivespace-changed")}>
      {#if !answer.changed}
        <p>{t("drivespace-changed-first")}</p>
      {:else}
        {@const changed = answer.changed}
        <p>
          {t(
            changed.free >= 0
              ? "drivespace-changed-more"
              : "drivespace-changed-less",
            {
              when: formatUnixWhen(changed.since),
              size: size(Math.abs(changed.free)),
            },
          )}
        </p>
        {#if changed.items.length === 0}
          <p>{t("drivespace-changed-none")}</p>
        {:else}
          {@const most = largestOf(
            changed.items.map((i) => ({ bytes: Math.abs(i.change) })),
          )}
          <ul>
            {#each changed.items as item (item.path)}
              {@const named = split(item.path)}
              <ThingRow
                thing={{
                  name: named.name,
                  path: item.path,
                  folder: item.folder,
                  bytes: Math.abs(item.change),
                }}
                before={named.before}
                {most}
                whole={0}
                size={t(
                  item.change >= 0 ? "drivespace-grew" : "drivespace-shrank",
                  { size: size(Math.abs(item.change)) },
                )}
                onopen={item.folder && item.after >= answer.least && canOpen
                  ? () => open(within(one.root, item.path) ?? "")
                  : null}
              />
            {/each}
          </ul>
        {/if}
        {#if changed.more > 0}
          <p class="small muted">
            {t("drivespace-changed-rest", { count: changed.more })}
          </p>
        {/if}
      {/if}
    </Panel>

    {#if answer.kinds && answer.kinds.length > 0}
      {@const kinds = answer.kinds}
      {@const most = largestOf(kinds)}
      <Panel
        id="drivespace-kinds"
        title={t("drivespace-kinds")}
        lead={t("drivespace-kinds-lead")}
      >
        <ul>
          {#each kinds as kind (kind.kind)}
            <li class="kind">
              <span class="label">{kind.label}</span>
              <span class="amount"
                >{size(kind.bytes)}
                <span class="small muted"
                  >{shareWords(
                    kind.bytes,
                    level.bytes,
                    LOCALE,
                    t("drivespace-under-one"),
                  )}</span
                ></span
              >
              <span class="bar" aria-hidden="true"
                ><span style:width={`${hundredths(kind.bytes, most)}%`}
                ></span></span
              >
              {#if kind.says}<span class="says small muted">{kind.says}</span
                >{/if}
            </li>
          {/each}
        </ul>
      </Panel>
    {/if}

    {#if answer.largest && answer.largest.length > 0}
      {@const files = answer.largest}
      {@const most = largestOf(files)}
      <Panel id="drivespace-largest" title={t("drivespace-largest")}>
        <ul>
          {#each files as thing (thing.path)}
            <ThingRow
              {thing}
              {most}
              whole={0}
              before={split(thing.path).before}
            />
          {/each}
        </ul>
      </Panel>
    {/if}

    {#if (answer.unreadCount ?? 0) > 0 || answer.gapMatters}
      <Panel id="drivespace-unread" title={t("drivespace-unread")}>
        {#if answer.gapMatters}
          <p>
            <strong>{t("drivespace-gap", { size: size(answer.gap) })}</strong>
            {t("drivespace-gap-why")}
          </p>
        {/if}
        {#if (answer.unreadCount ?? 0) > 0}
          <details data-ask="as-shown">
            <summary
              >{t("drivespace-unread-count", {
                count: answer.unreadCount ?? 0,
              })}</summary
            >
            <ul class="plain">
              {#each answer.unread ?? [] as { path, why } (path)}
                <li>
                  <span data-secret>{path}</span>
                  <span class="small muted">{why}</span>
                </li>
              {/each}
            </ul>
          </details>
        {/if}
      </Panel>
    {/if}
  {/if}
  <p class="how small muted">
    {t("drivespace-how", {
      when: formatUnixWhen(answer.takenAt),
      seconds: Math.max(1, Math.round(answer.seconds)),
    })}
    {#if answer.onlineFiles > 0}{t("drivespace-online", {
        count: answer.onlineFiles,
      })}{/if}
  </p>
{/snippet}

<div bind:this={root} class="drivespace">
  <div class="eyebrow accent">{t("page-drivespace")}</div>
  <h1>{t("drivespace-title")}</h1>
  <p class="lead">{t("drivespace-lead")}</p>

  {#if failure}
    <FailurePanel {failure} onretry={readFigures} />
  {:else if drives === null}
    <ProgressBar
      progress={started()}
      fallback={t("drivespace-drives-reading")}
    />
    <Placeholder shape="rows" rows={3} />
  {:else if drive === null}
    <p>{t("drivespace-no-drives")}</p>
  {:else}
    {@const one = drive}
    <DriveChoice {drives} chosen={one.id} onchoose={choose} />

    <section class="panel" aria-labelledby="drivespace-now">
      <h2 id="drivespace-now">{nameOf(one)}</h2>
      {#if looking?.drive === one.id}
        <ProgressBar
          progress={looking.progress}
          fallback={t("drivespace-looking")}
          holdsPicture={false}
        />
        <p class="small muted">{t("drivespace-looking-how")}</p>
      {:else}
        {#if one.lastLook === null}<p>{t("drivespace-first")}</p>{/if}
        <div class="look">
          <button
            type="button"
            class="action"
            disabled={looking !== null}
            aria-describedby={looking ? "drivespace-waits" : undefined}
            onclick={() => look(one)}>{t("drivespace-look")}</button
          >
          {#if looking}
            <span class="small" id="drivespace-waits"
              >{t("drivespace-waits")}</span
            >
          {:else if one.lastLook !== null}
            <span class="small muted"
              >{t("drivespace-daily", {
                when: formatUnixWhen(one.lastLook),
              })}</span
            >
          {/if}
        </div>
      {/if}
      {#if refused?.drive === one.id}
        <FailurePanel failure={refused.failure} onretry={() => look(one)} />
      {/if}
      {#if reading?.state === "ready" && reading.answer.notKept}
        <p role="status">{reading.answer.notKept}</p>
      {/if}
    </section>

    {#if reading?.state === "reading"}
      <ProgressBar progress={started()} fallback={t("drivespace-opening")} />
      <Placeholder shape="rows" rows={6} />
    {:else if reading?.state === "failed"}
      <FailurePanel
        failure={reading.failure}
        onretry={() => load(one.id, at)}
      />
      {#if at !== ""}
        <button type="button" class="action" onclick={() => open("")}
          >{t("drivespace-to-top", { drive: one.name })}</button
        >
      {/if}
    {:else if reading?.state === "ready"}
      {@render answered(reading.answer, one)}
    {/if}
  {/if}
  <p>
    <button
      type="button"
      class="action"
      onclick={() =>
        go({
          page: "guide",
          game: here().game,
          focus: { entry: "page-drivespace" },
          dialog: null,
        })}>{t("drivespace-guide")}</button
    >
  </p>
</div>

<style>
  .drivespace {
    container: drivespace / inline-size;
  }
  ul {
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }
  .crumbs {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 4px;
    margin-bottom: 6px;
  }
  .crumb {
    min-height: var(--control-min);
    padding-inline: 8px;
    font: inherit;
    color: var(--colour-text);
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  .crumb[aria-current="page"] {
    font-weight: 600;
    border-bottom-color: var(--page-hue);
  }
  .look,
  .jump {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    margin-top: 8px;
  }
  .kind {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 11rem;
    gap: 2px 16px;
    align-items: center;
    padding: 8px 0;
    border-top: 1px solid var(--colour-line);
  }
  .label,
  .amount {
    font-weight: 600;
  }
  .amount {
    font-variant-numeric: tabular-nums;
  }
  .amount .small {
    font-weight: 400;
  }
  .says {
    grid-column: 1 / -1;
  }
  .bar {
    height: 8px;
    background: var(--colour-surface-soft);
    border-radius: 2px;
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    min-width: 2px;
    background: var(--page-hue);
  }
  summary {
    min-height: var(--control-min);
    align-content: center;
    cursor: pointer;
  }
  .plain li {
    padding: 4px 0;
    overflow-wrap: anywhere;
  }
  @container drivespace (max-width: 40rem) {
    .kind {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .kind .bar {
      grid-column: 1 / -1;
    }
  }
</style>
