<script lang="ts">
  /*
   * A few words to find something by later (a recording, a watch, a snapshot): one line of words, shown from the top of
   * a box two lines deep that wraps them, so every word stays in view (0.127.0; the owner's screen note of 29 Nov 2026,
   * "make the text appear at the top and have it word-wrap"). Enter adds no new line: a label is one line.
   */
  let {
    value = $bindable(""),
    label,
    placeholder,
    maxlength = 80,
  }: {
    value?: string;
    label: string;
    placeholder: string;
    maxlength?: number;
  } = $props();

  function keydown(event: KeyboardEvent) {
    if (event.key === "Enter") event.preventDefault();
  }

  function input() {
    if (/[\r\n]/.test(value)) value = value.replace(/[\r\n]+/g, " ");
  }
</script>

<label class="label-field">
  <span class="small muted">{label}</span>
  <textarea
    rows="2"
    {maxlength}
    bind:value
    {placeholder}
    onkeydown={keydown}
    oninput={input}></textarea>
</label>

<style>
  .label-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-block: 12px;
    max-width: 60ch;
  }

  textarea {
    min-height: var(--control-min);
    padding: 8px 10px;
    font: inherit;
    line-height: 1.4;
    color: var(--colour-text);
    background: var(--colour-surface);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    resize: vertical;
    overflow-wrap: anywhere;
  }
</style>
