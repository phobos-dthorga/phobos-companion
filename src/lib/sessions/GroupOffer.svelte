<script lang="ts">
  import { t } from "../i18n/runtime";
  import LanternMark from "./LanternMark.svelte";
  import { afterEach, type Group, type MarkKind, type Offer } from "./nextWork";
  import SliceOffer from "./SliceOffer.svelte";
  import WhoseWord from "./WhoseWord.svelte";

  /**
   * One group of What next (0.250.0; CC71, CC104, CC112): one slice, or the slices of one project that change the same files and so are built
   * one after another, each with its own Prepare. A lit lantern can start now; what comes later says after what, and for which file.
   */
  let {
    group,
    number,
    now,
    offers,
    busy,
    onprepare,
    onmark,
  }: {
    group: Group;
    /** Its place among those that can start now; null for one that comes later. */
    number: number | null;
    now: Date;
    offers: boolean;
    busy: boolean;
    onprepare: (slice: Offer, words: string) => Promise<void>;
    onmark: (slice: Offer, kind: MarkKind, words?: string) => Promise<void>;
  } = $props();
  const several = $derived(group.slices.length > 1);
  const after = $derived(afterEach(group));
  const alsoHeld = $derived([
    ...new Set(group.alsoHeld.map((one) => one.name)),
  ]);
</script>

<li class="group">
  <svg class="lamp" viewBox="0 0 40 47" aria-hidden="true">
    <LanternMark {number} lit={number !== null} />
  </svg>
  <div class="one">
    <h4>{several ? group.projectTitle : group.slices[0]!.name}</h4>
    <p class="small muted">
      {several
        ? t("next-group-of", {
            count: group.slices.length,
            repository: group.repository,
          })
        : `${group.slices[0]!.id} · ${group.projectTitle} · ${group.repository}`}
    </p>
    <p class="small">
      <WhoseWord yours={group.first} />
      {group.first
        ? t("next-why-first")
        : t("next-why-ready")}{#if several && group.joinedBy.length > 0}{" "}{t(
          "next-joined",
          { files: group.joinedBy.join(", ") },
        )}{/if}
    </p>
    {#if after.length > 0}
      <ul class="after small">
        {#each after as one (`${one.session} ${one.name}`)}
          <li>
            {t(one.session ? "next-after-session" : "next-after-group", {
              name: one.name,
            })}
            <span class="muted">{one.files.join(", ")}</span>
          </li>
        {/each}
      </ul>
    {/if}
    {#if alsoHeld.length > 0}
      <p class="small">
        {t("next-also-held", { who: alsoHeld.join(", ") })}
      </p>
    {/if}
    {#if several}
      <ol>
        {#each group.slices as slice (slice.id)}
          <li class="each">
            <p><strong>{slice.name}</strong></p>
            <p class="small muted">{slice.id}</p>
            <SliceOffer {slice} {now} {offers} {busy} {onprepare} {onmark} />
          </li>
        {/each}
      </ol>
    {:else}
      <SliceOffer
        slice={group.slices[0]!}
        {now}
        {offers}
        {busy}
        {onprepare}
        {onmark}
      />
    {/if}
  </div>
</li>

<style>
  li {
    overflow-wrap: anywhere;
  }
  .lamp {
    width: 40px;
  }
  .group {
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 0 14px;
    align-items: start;
    padding-block: 14px;
    border-top: 1px solid var(--colour-line);
  }
  .one,
  .each {
    display: grid;
    gap: 8px;
    min-width: 0;
  }
  h4,
  p {
    margin: 0;
  }
  h4 {
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.4;
  }
  ol,
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .after {
    display: grid;
    gap: 2px;
  }
  .each {
    padding: 12px 0 12px 14px;
    border-inline-start: 2px solid var(--colour-line);
  }
  .each + .each {
    margin-top: 8px;
  }
  @container sessions (max-width: 34rem) {
    .group {
      grid-template-columns: 30px minmax(0, 1fr);
      gap: 0 10px;
    }
    .lamp {
      width: 30px;
    }
  }
</style>
