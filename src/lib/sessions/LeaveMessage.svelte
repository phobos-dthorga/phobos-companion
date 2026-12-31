<script lang="ts">
  import { tick } from "svelte";
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import { keepUnfinished, texts } from "../unfinished/keepUnfinished.svelte";
  import { leaveMessage } from "./desktopClient";
  import { messageDrafts } from "./drafts.svelte";
  import { DEAF_WORDS, HEARD_WORDS } from "./speaking";
  import type { Session } from "./types";

  /**
   * Leave a message for one session (0.244.0; phobos-rimworld's slice cc-s6; `docs/starting-and-speaking.md`, CC46 to CC54): the words are
   * kept in this program's folder, and the session is told where they are. The box says when it will hear, before anything is left. Where
   * it cannot hear, the button stays, greyed, with the reason.
   */
  let { session, onleft }: { session: Session; onleft: () => void } = $props();
  const { locked } = thisPage();
  const MAX_LETTERS = 4000;
  const why = $props.id();

  const id = $derived(session.id ?? "");
  const deaf = $derived(session.id ? (session.deaf ?? null) : "id");
  let open = $state(false);
  let leaving = $state(false);
  let said = $state<{ words: string; refused: boolean } | null>(null);
  let box = $state<HTMLTextAreaElement>();
  const words = $derived(messageDrafts.get(id) ?? "");
  const heard = $derived(t(HEARD_WORDS[session.doing]));
  keepUnfinished({
    key: () => (id ? `message/${id}` : null),
    read: () => (words.trim() ? { words } : null),
    about: () => t("unfinished-message", { who: session.name }),
    words: (held) => held.words,
    bring: (held) => {
      if (held) messageDrafts.set(id, held.words);
      else messageDrafts.delete(id);
      open = held !== null;
    },
    whole: texts("words"),
  });

  async function show() {
    open = !open;
    said = null;
    await tick();
    box?.focus();
  }

  async function leave() {
    if (leaving || words.trim() === "") return;
    leaving = true;
    const answer = await leaveMessage(id, words.trim());
    leaving = false;
    if (answer.state !== "ready")
      said = { words: answer.failure.detail, refused: true };
    else if (!answer.answer.ok)
      said = {
        words: t("message-refused", { why: answer.answer.refusal ?? "" }),
        refused: true,
      };
    else {
      said = { words: t("message-left", { when: heard }), refused: false };
      messageDrafts.delete(id);
      open = false;
      onleft();
    }
  }
</script>

<button
  type="button"
  class="action"
  aria-expanded={deaf ? undefined : open}
  aria-label={t("message-leave-for", { who: session.name })}
  aria-describedby={deaf ? why : undefined}
  disabled={deaf !== null}
  onclick={show}>{t("message-leave")}</button
>
{#if deaf}
  <p id={why} class="small muted">
    {t(DEAF_WORDS[deaf] ?? "message-deaf-id")}
  </p>
{:else if open}
  <div class="box">
    <label
      >{t("message-words-for", { who: session.name })}
      <textarea
        rows="3"
        maxlength={MAX_LETTERS}
        bind:this={box}
        value={words}
        oninput={(event) => messageDrafts.set(id, event.currentTarget.value)}
      ></textarea></label
    >
    <p class="small">{heard} {t("message-approves-nothing")}</p>
    <button
      type="button"
      class="action"
      disabled={leaving || words.trim() === "" || locked()}
      onclick={leave}>{t("message-leave-it")}</button
    >
  </div>
{/if}
<p class="small said" class:refused={said?.refused} role="status">
  {said?.words ?? ""}
</p>

<style>
  .box {
    display: grid;
    gap: 6px;
    justify-items: start;
    margin-top: 8px;
  }
  label {
    display: grid;
    gap: 4px;
    width: 100%;
  }
  textarea {
    box-sizing: border-box;
    width: 100%;
  }
  p {
    margin: 4px 0 0;
  }
  .refused {
    color: var(--colour-risk);
  }
</style>
