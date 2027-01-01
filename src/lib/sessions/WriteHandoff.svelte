<script lang="ts">
  import { tick } from "svelte";
  import { t } from "../i18n/runtime";
  import { thisPage } from "../shell/thisPage.svelte";
  import { keepUnfinished, texts } from "../unfinished/keepUnfinished.svelte";
  import { writeHandoff } from "./desktopClient";
  import { handoffDraft as draft } from "./drafts.svelte";

  /**
   * Write a handoff (0.244.0; CC38): a name, one of the person's projects and their own words, saved to the queue. No design list and no
   * repository of ours is needed. What is typed stays through a reading of the page, and is let go only once it is saved.
   */
  let {
    projects,
    maxName,
    maxWords,
    onsaved,
  }: {
    projects: { name: string; root: string }[];
    maxName: number;
    maxWords: number;
    onsaved: () => unknown;
  } = $props();
  const { locked } = thisPage();

  let open = $state(draft.name !== "" || draft.words !== "");
  keepUnfinished({
    key: () => "handoff",
    read: () => (draft.name.trim() || draft.words.trim() ? { ...draft } : null),
    about: ({ name }) => t("unfinished-handoff", { name: name.trim() || "–" }),
    words: (held) => held.words || held.name,
    bring: (held) => {
      Object.assign(draft, held ?? { name: "", words: "" });
      open = held !== null;
    },
    whole: texts("name", "root", "words"),
  });
  let nameBox = $state<HTMLInputElement>();
  /** Opens it with the keyboard in its first box: its words were put there from elsewhere on the page. */
  export async function show() {
    open = true;
    await tick();
    nameBox?.focus();
  }
  let saving = $state(false);
  let said = $state<{ words: string; refused: boolean } | null>(null);
  // The project chosen, or the first while that one is on the list no more.
  const root = $derived(
    projects.some((one) => one.root === draft.root)
      ? draft.root
      : (projects[0]?.root ?? ""),
  );
  const ready = $derived(
    root !== "" && draft.name.trim() !== "" && draft.words.trim() !== "",
  );
  /** Two folders may go by one name: then each is told by its whole path. */
  const twice = (name: string) =>
    projects.filter((one) => one.name === name).length > 1;

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (saving || !ready) return;
    saving = true;
    said = null;
    const answer = await writeHandoff(
      root,
      draft.name.trim(),
      draft.words.trim(),
    );
    saving = false;
    if (answer.state !== "ready")
      said = { words: answer.failure.detail, refused: true };
    else if (!answer.answer.ok)
      said = {
        words: t("designs-handoff-queue-refused", {
          reason: answer.answer.refusal ?? "",
        }),
        refused: true,
      };
    else {
      said = { words: t("handoff-saved"), refused: false };
      draft.name = "";
      draft.words = "";
      await onsaved();
    }
  }
</script>

<details bind:open>
  <summary>{t("handoff-write")}</summary>
  {#if projects.length === 0}
    <p>{t("handoff-no-projects")}</p>
  {:else}
    <form onsubmit={save}>
      <p class="small muted">{t("handoff-write-how")}</p>
      <label
        >{t("handoff-write-name")}
        <input
          type="text"
          maxlength={maxName}
          bind:this={nameBox}
          bind:value={draft.name}
        /></label
      >
      <label
        >{t("handoff-write-project")}
        <select
          value={root}
          onchange={(event) => (draft.root = event.currentTarget.value)}
        >
          {#each projects as project (project.root)}
            <option value={project.root}
              >{twice(project.name) ? project.root : project.name}</option
            >
          {/each}
        </select></label
      >
      <label
        >{t("handoff-write-words")}
        <textarea rows="5" maxlength={maxWords} bind:value={draft.words}
        ></textarea></label
      >
      <button
        type="submit"
        class="action"
        disabled={!ready || saving || locked()}
        >{t(
          saving ? "designs-handoff-queue-saving" : "designs-handoff-queue",
        )}</button
      >
    </form>
  {/if}
  <p class="small" class:refused={said?.refused} role="status">
    {said?.words ?? ""}
  </p>
</details>

<style>
  summary {
    min-height: var(--control-min);
    padding-block: 10px;
    cursor: pointer;
  }
  form {
    display: grid;
    gap: 10px;
    justify-items: start;
  }
  label {
    display: grid;
    gap: 4px;
    width: 100%;
  }
  input,
  select,
  textarea {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--control-min);
    padding: 8px 10px;
    font: inherit;
    color: var(--colour-text);
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }
  .refused {
    color: var(--colour-risk);
  }
</style>
