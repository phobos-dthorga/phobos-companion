<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "../i18n/runtime";
  import GuideLink from "../guide/GuideLink.svelte";
  import { formatUnixWhen } from "../shell/dates";
  import { reveal } from "../shell/reveal";
  import { thisPage } from "../shell/thisPage.svelte";
  import {
    openMailPage,
    readNoteMail,
    removeNoteMail,
    sendNoteNow,
    setUpNoteMail,
    type NoteMailRead,
  } from "./desktopClient";
  import { ANOTHER, refusalKey, stepsDone } from "./presentation";
  import QuietHours from "./QuietHours.svelte";
  import type { NoteMail } from "./types";

  const { here, keepWhile } = thisPage();

  /**
   * A note by e-mail, on Settings → Going online (0.246.0; `docs/notes-by-mail.md`; the owner's cards of 31 Dec 2026): who sends it, who
   * receives it, and a try. The password goes to the host once and is kept in the system's key store; it never comes back here.
   */
  let {
    on,
    busyElsewhere,
    onswitch,
  }: {
    /** Its row above is on. */
    on: boolean;
    busyElsewhere: boolean;
    onswitch: () => void;
  } = $props();

  let status = $state<NoteMail | null>(null);
  let busy = $state(false);
  let sending = $state(false);
  let said = $state<{ ok: boolean; words: string } | null>(null);
  let tried = $state<"went" | "refused" | null>(null);
  let sure = $state(false);

  let provider = $state("gmail");
  let from = $state("");
  let to = $state("");
  let server = $state("");
  let port = $state(465);
  let login = $state("");
  let typed = $state("");

  const done = $derived(status ? stepsDone(status) : null);
  const name = $derived(
    status?.providers.find((one) => one.id === provider)?.name ?? null,
  );
  /** What is in the boxes is not what is kept. */
  const changed = $derived.by(() => {
    const kept = status?.account;
    if (!kept) return from !== "" || to !== "" || typed !== "";
    return (
      typed !== "" ||
      provider !== kept.provider ||
      from !== kept.from ||
      to !== kept.to ||
      (provider === ANOTHER &&
        (server !== kept.server || port !== kept.port || login !== kept.login))
    );
  });
  keepWhile(() => changed);

  function show(next: NoteMail) {
    status = next;
    provider = next.account?.provider ?? "gmail";
    from = next.account?.from ?? "";
    to = next.account?.to ?? "";
    const another = next.account?.provider === ANOTHER ? next.account : null;
    server = another?.server ?? "";
    port = another?.port ?? 465;
    login = another?.login ?? "";
  }

  /** Runs one change through the host; true once it is kept. */
  async function change(asked: Promise<NoteMailRead>, told: string | null) {
    busy = true;
    said = null;
    tried = null;
    const answer = await asked;
    busy = false;
    if (answer.state === "ready") {
      show(answer.status);
      said = told ? { ok: true, words: t(told) } : null;
      return true;
    }
    said = {
      ok: false,
      words: t("notemail-failed", { reason: answer.failure.detail }),
    };
    return false;
  }

  function keep(event: SubmitEvent) {
    event.preventDefault();
    const password = typed;
    typed = "";
    void change(
      setUpNoteMail({ provider, server, port, login, from, to }, password),
      "notemail-kept",
    );
  }

  async function send() {
    sending = true;
    if (await change(sendNoteNow(), null))
      tried = status?.refused ? "refused" : "went";
    sending = false;
  }

  async function remove() {
    sure = false;
    await change(removeNoteMail(), "notemail-removed");
  }

  async function openPage() {
    const answer = await openMailPage(provider);
    if (answer.state === "failed")
      said = {
        ok: false,
        words: t("notemail-failed", { reason: answer.failure.detail }),
      };
  }

  onMount(async () => {
    const answer = await readNoteMail();
    // It is drawn after the page looked for the panel a link names, so it looks for itself.
    if (here().focus.panel === "note-by-mail")
      void reveal("settings-note-by-mail");
    if (answer.state === "ready") show(answer.status);
    else if (answer.state === "failed")
      said = {
        ok: false,
        words: t("notemail-unread", { reason: answer.failure.detail }),
      };
  });
</script>

{#snippet step(id: string, title: string, ticked: boolean)}
  <h3 {id}>
    <span class="tick" aria-hidden="true">{ticked ? "✓" : "–"}</span>
    {t(title)}
    <span class="muted small"
      >{t(ticked ? "notemail-step-done" : "notemail-step-not")}</span
    >
  </h3>
{/snippet}

<section
  id="settings-note-by-mail"
  class="panel"
  aria-labelledby="notemail-title"
>
  <h2 id="notemail-title">{t("online-note-by-mail-name")}</h2>
  <p class="small">{t("notemail-body")}</p>
  <p class="small">{t("notemail-when")}</p>
  <GuideLink entry="task-note-by-mail" words={t("notemail-guide")} />

  {#if !on}
    <p class="refused-line small">{t("notemail-off")}</p>
    <button
      type="button"
      class="action"
      disabled={busyElsewhere}
      onclick={onswitch}>{t("notemail-switch-on")}</button
    >
  {/if}

  {#if status && !status.store}
    <p class="refused-line small">{t("notemail-no-store")}</p>
  {:else if status && done}
    <form onsubmit={keep}>
      {@render step("notemail-sends", "notemail-sends-title", done.sends)}
      <p class="small">{t("notemail-sends-body")}</p>
      <div class="toggles" role="group" aria-labelledby="notemail-sends">
        {#each status.providers as one (one.id)}
          <button
            type="button"
            class="toggle"
            aria-pressed={provider === one.id}
            disabled={busy}
            onclick={() => (provider = one.id)}>{one.name}</button
          >
        {/each}
        <button
          type="button"
          class="toggle"
          aria-pressed={provider === ANOTHER}
          disabled={busy}
          onclick={() => (provider = ANOTHER)}>{t("notemail-another")}</button
        >
        <button type="button" class="toggle" disabled
          >{t("notemail-outlook")}</button
        >
      </div>
      <p class="small muted">{t("notemail-outlook-why")}</p>

      <div class="boxes">
        <label for="notemail-from">{t("notemail-from")}</label>
        <input
          id="notemail-from"
          type="email"
          autocomplete="off"
          spellcheck="false"
          required
          bind:value={from}
        />
        {#if provider === ANOTHER}
          <label for="notemail-server">{t("notemail-server")}</label>
          <input
            id="notemail-server"
            autocomplete="off"
            spellcheck="false"
            required
            bind:value={server}
          />
          <label for="notemail-port">{t("notemail-port")}</label>
          <input
            id="notemail-port"
            type="number"
            min="1"
            max="65535"
            required
            bind:value={port}
          />
          <label for="notemail-login">{t("notemail-login")}</label>
          <input
            id="notemail-login"
            autocomplete="off"
            spellcheck="false"
            bind:value={login}
          />
        {/if}
        <label for="notemail-password">{t("notemail-password")}</label>
        <input
          id="notemail-password"
          type="password"
          autocomplete="off"
          aria-describedby="notemail-password-how"
          bind:value={typed}
        />
      </div>
      <p id="notemail-password-how" class="small">
        {status.password
          ? t("notemail-password-kept", { store: status.store ?? "" })
          : t("notemail-password-how", { store: status.store ?? "" })}
        {#if provider === "gmail"}{t("notemail-password-gmail")}{/if}
      </p>
      {#if name}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() => void openPage()}
          >{t("notemail-page", { provider: name })}</button
        >
      {/if}

      {@render step(
        "notemail-receives",
        "notemail-receives-title",
        done.receives,
      )}
      <div class="boxes">
        <label for="notemail-to">{t("notemail-to")}</label>
        <input
          id="notemail-to"
          type="email"
          autocomplete="off"
          spellcheck="false"
          required
          bind:value={to}
        />
      </div>
      <button type="submit" class="action" disabled={busy || !changed}
        >{t("notemail-keep")}</button
      >
    </form>

    {@render step("notemail-try", "notemail-try-title", done.tried)}
    <p class="small">
      {status.last
        ? t("notemail-last", {
            when: formatUnixWhen(status.last.at),
            count: status.last.count,
          })
        : t("notemail-never")}
    </p>
    <button
      type="button"
      class="action"
      disabled={busy || !on || changed || !done.sends}
      onclick={() => void send()}
      >{t(sending ? "notemail-sending" : "notemail-send")}</button
    >
    {#if changed && status.account}
      <p class="small muted">{t("notemail-keep-first")}</p>
    {/if}
    <div aria-live="polite">
      {#if tried === "went"}
        <p class="told" role="status">{t("notemail-went")}</p>
        <p class="small">{t("notemail-went-not")}</p>
      {/if}
      {#if status.refused}
        <p class="refused-line" role="status">
          {t(refusalKey(status.refused.why))}
          <span class="small muted">{status.refused.detail}</span>
        </p>
      {/if}
    </div>

    <QuietHours
      quiet={status.quiet}
      {busy}
      onchoose={(next) => void change(next, "notemail-quiet-kept")}
    />

    {#if status.account}
      <h3 id="notemail-remove-title">{t("notemail-remove-title")}</h3>
      {#if sure}
        <div class="warning" role="alert">
          <p>{t("notemail-remove-sure")}</p>
          <div class="toggles">
            <button
              type="button"
              class="action"
              disabled={busy}
              onclick={() => void remove()}>{t("notemail-remove-yes")}</button
            >
            <button type="button" class="action" onclick={() => (sure = false)}
              >{t("notemail-remove-no")}</button
            >
          </div>
        </div>
      {:else}
        <button
          type="button"
          class="action"
          disabled={busy}
          onclick={() => (sure = true)}>{t("notemail-remove")}</button
        >
      {/if}
    {/if}
  {/if}

  <div aria-live="polite">
    {#if said}
      <p class={said.ok ? "told" : "told refused"} role="status">
        {said.words}
      </p>
    {/if}
  </div>
</section>

<style>
  h3 {
    margin-block: 18px 4px;
    font-size: 1.0625rem;
    font-weight: 600;
  }

  p {
    max-width: 80ch;
    margin-block: 6px 8px;
    overflow-wrap: anywhere;
  }

  .tick {
    color: var(--colour-accent);
  }

  .boxes {
    display: grid;
    grid-template-columns: 16rem minmax(0, 28rem);
    gap: 8px 12px;
    align-items: center;
    margin-block: 8px;
  }

  .boxes input {
    min-width: 0;
    min-height: 44px;
    padding-inline: 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-surface-soft);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .toggle:disabled {
    border-style: dashed;
    color: var(--colour-text-muted);
    cursor: not-allowed;
  }

  .refused-line,
  .warning {
    padding: 4px 8px;
    border-inline-start: 3px solid var(--colour-risk);
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .told {
    padding: 6px 10px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
  }

  .told.refused {
    border-color: var(--colour-risk);
  }

  @media (max-width: 700px) {
    .boxes {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
