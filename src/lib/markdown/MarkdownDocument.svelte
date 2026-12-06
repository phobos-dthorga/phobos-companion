<script lang="ts">
  /*
   * A Markdown file shown as a page (0.154.0): its blocks as parseDocument read them, every word through RichText (only **bold**
   * and `code` styled, never markup), and each Mermaid block drawn by Diagram. Headings start at `top`, so the file's own sit
   * under the heading of whatever shows it.
   */
  import Diagram from "../diagrams/Diagram.svelte";
  import RichText from "../shell/RichText.svelte";
  import type { DocBlock } from "./document";

  let { blocks, top = 3 }: { blocks: DocBlock[]; top?: number } = $props();

  const level = (own: number) => Math.min(6, top + own - 1);
</script>

<div class="document">
  {#each blocks as block, index (index)}
    {#if block.kind === "heading"}
      <svelte:element this={`h${level(block.level)}`} class="heading">
        <RichText text={block.text} />
      </svelte:element>
    {:else if block.kind === "para"}
      <p><RichText text={block.text} /></p>
    {:else if block.kind === "list"}
      <svelte:element this={block.ordered ? "ol" : "ul"} class="list">
        {#each block.items as item, itemIndex (itemIndex)}
          <li style:margin-inline-start={`${item.depth * 20}px`}>
            <RichText text={item.text} />
          </li>
        {/each}
      </svelte:element>
    {:else if block.kind === "table"}
      <div class="table">
        <table>
          <thead>
            <tr>
              {#each block.header as cell, cellIndex (cellIndex)}
                <th scope="col" data-align={block.align[cellIndex]}
                  ><RichText text={cell} /></th
                >
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each block.rows as row, rowIndex (rowIndex)}
              <tr>
                {#each row as cell, cellIndex (cellIndex)}
                  <td data-align={block.align[cellIndex]}
                    ><RichText text={cell} /></td
                  >
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else if block.kind === "code"}
      <pre class="code">{block.text}</pre>
    {:else if block.kind === "diagram"}
      <Diagram source={block.source} />
    {:else if block.kind === "quote"}
      <blockquote><RichText text={block.text} /></blockquote>
    {:else}
      <hr />
    {/if}
  {/each}
</div>

<style>
  .document {
    max-width: 960px;
    line-height: 1.55;
  }
  .heading {
    margin: 20px 0 8px;
    font-family: var(--font-display);
  }
  p,
  .list,
  blockquote {
    margin: 8px 0;
  }
  .list {
    padding-inline-start: 24px;
  }
  .table {
    max-width: 100%;
    overflow-x: auto;
    margin: 12px 0;
  }
  table {
    border-collapse: collapse;
  }
  th,
  td {
    padding: 6px 10px;
    text-align: start;
    vertical-align: top;
    border: 1px solid var(--colour-line);
  }
  th {
    background: var(--colour-surface-raised);
  }
  [data-align="right"] {
    text-align: end;
  }
  [data-align="centre"] {
    text-align: center;
  }
  .code {
    margin: 12px 0;
    padding: 10px;
    overflow-x: auto;
    font-family: var(--font-mono, ui-monospace, Consolas, monospace);
    font-size: 13px;
    background: var(--colour-surface-soft);
    border-radius: 4px;
  }
  blockquote {
    padding: 4px 12px;
    color: var(--colour-text-muted);
    border-inline-start: 3px solid var(--colour-line);
  }
  hr {
    border: 0;
    border-top: 1px solid var(--colour-line);
    margin: 16px 0;
  }
</style>
