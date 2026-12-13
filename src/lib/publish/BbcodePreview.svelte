<script lang="ts">
  import { t } from "../i18n/runtime";
  import { parseBbcode, type BbNode } from "./bbcode";
  import type { PictureView } from "./types";

  /**
   * A Workshop page as Steam would show it, in the theme's colours (0.69.0). Drawn from the parsed tree as elements and text, never
   * as HTML; a link shows its address beside its words and is never followed from here. A picture (0.171.0) shows the repository's
   * own copy the host handed over, by its address; any other address is named in a frame and never fetched.
   */
  let {
    text,
    label,
    pictures = {},
  }: {
    text: string;
    label: string;
    pictures?: Record<string, PictureView>;
  } = $props();

  const nodes = $derived(parseBbcode(text));
  const viewOf = (address: string): PictureView =>
    pictures[address] ?? { state: "elsewhere" };
</script>

<div class="preview" role="region" aria-label={label}>
  {@render draw(nodes)}
</div>

{#snippet draw(list: BbNode[])}
  {#each list as node, index (index)}
    {#if node.kind === "text"}{node.text}{:else if node.kind === "img"}{@const view =
        viewOf(node.url)}{#if view.state === "shown"}<img
          class="picture"
          src={view.source}
          alt={t("publish-preview-picture", { address: node.url })}
        />{:else}<span class="picture-note"
          >{view.state === "loading"
            ? t("publish-preview-picture-loading", { address: node.url })
            : view.state === "failed"
              ? t("publish-preview-picture-failed", {
                  address: node.url,
                  reason: view.reason,
                })
              : t("publish-preview-picture-elsewhere", {
                  address: node.url,
                })}</span
        >{/if}{:else if node.kind === "h1"}<span class="h1"
        >{@render draw(node.children)}</span
      >{:else if node.kind === "h2"}<span class="h2"
        >{@render draw(node.children)}</span
      >{:else if node.kind === "h3"}<span class="h3"
        >{@render draw(node.children)}</span
      >{:else if node.kind === "b"}<strong>{@render draw(node.children)}</strong
      >{:else if node.kind === "i"}<em>{@render draw(node.children)}</em
      >{:else if node.kind === "u"}<u>{@render draw(node.children)}</u
      >{:else if node.kind === "list"}<ul>
        {@render draw(node.children)}
      </ul>{:else if node.kind === "item"}<li>
        {@render draw(node.children)}
      </li>{:else if node.kind === "url"}<span class="link"
        >{@render draw(node.children)}<span class="address"
          >{t("publish-preview-link", { address: node.url ?? "" })}</span
        ></span
      >{/if}
  {/each}
{/snippet}

<style>
  .preview {
    min-height: 320px;
    max-height: 70vh;
    overflow: auto;
    padding: 14px 18px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    color: var(--colour-text);
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .h1,
  .h2,
  .h3 {
    display: block;
    margin-block: 6px 4px;
    font-family: var(--font-display);
    font-weight: 600;
  }

  .h1 {
    font-size: 1.5rem;
  }

  .h2 {
    font-size: 1.25rem;
  }

  .h3 {
    font-size: 1.0625rem;
  }

  ul {
    margin: 2px 0 6px;
    padding-inline-start: 22px;
    white-space: normal;
  }

  li {
    white-space: pre-wrap;
  }

  .link {
    color: var(--colour-accent);
    text-decoration: underline;
  }

  .picture {
    display: block;
    max-width: 100%;
    height: auto;
    margin-block: 6px;
    border-radius: 4px;
  }

  .picture-note {
    display: block;
    margin-block: 6px;
    padding: 10px 12px;
    font-size: var(--type-small);
    color: var(--colour-text-muted);
    border: 1px dashed var(--colour-line);
    border-radius: 4px;
  }

  .address {
    margin-inline-start: 4px;
    font-size: var(--type-caption);
    color: var(--colour-text-muted);
    text-decoration: none;
  }
</style>
