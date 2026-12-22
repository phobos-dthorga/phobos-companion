<script lang="ts">
  import { onMount, untrack, type Snippet } from "svelte";
  import { t } from "../i18n/runtime";
  import { scrollLeftAt } from "../navigation/navigation.svelte";
  import type { PageName } from "../navigation/place";
  import { lookForChanges } from "./desktopClient";
  import { changedIn, MOST_PAGES, type Look, type Part } from "./looks";
  import ProgressBar from "./ProgressBar.svelte";
  import { started } from "./progress";
  import { providePage, type Reads } from "./thisPage.svelte";

  /**
   * One page of the window (phobos-rimworld's slice sp-s2.1): it tells everything inside which page it is in (`thisPage()`), and
   * takes the page **out of the document** while it is hidden. A hidden page is therefore in no picture, no search by words or id,
   * no reading by a screen reader, no key's way and no layout, whoever looks; nothing has to know that hidden pages exist. Its boxes
   * keep how far they were scrolled. `onholding` hears whether it holds unsaved work or a running job, so it is never let go, and
   * `onfailing` whether a reading of it failed.
   *
   * **Coming back** (0.210.0; slice sp-s4, the owner's "As you left it, then a quiet check"): while `checks` is on, a look at what the
   * page reads is taken as it opens, and another as it comes back. Only if they differ does the page read again: quietly, what was on
   * screen staying, or, for a page that cannot, by `onremake`. Until the look is in the page takes no press, and until the fresh
   * reading is in the buttons that change something wait (`locked`). A page that holds something is only told of it.
   */
  let {
    page,
    game,
    shown = true,
    checks = false,
    onholding,
    onfailing,
    onremake,
    children,
  }: {
    page: PageName;
    game: string | null;
    shown?: boolean;
    checks?: boolean;
    onholding?: (holding: boolean) => void;
    onfailing?: (failing: boolean) => void;
    onremake?: () => void;
    children: Snippet;
  } = $props();

  /** The quick look back is under way: the page is there to read, and takes no press. */
  let checking = $state(false);
  /** It reads again, because something changed. */
  let reading = $state(false);
  /** Something changed, and the page holds what reading again might lose. */
  let changedMeanwhile = $state(false);

  const own = providePage({
    page: () => page,
    game: () => game,
    shown: () => shown,
    locked: () => checking || reading,
  });
  const holding = $derived(own.holding());
  $effect(() => {
    const now = holding;
    untrack(() => onholding?.(now));
  });
  const failing = $derived(own.failing());
  $effect(() => {
    const now = failing;
    untrack(() => onfailing?.(now));
  });

  /** The look taken as the page last read. */
  let seen: Promise<Look | null> = Promise.resolve(null);
  /** Goes up each time the page is shown or hidden, so a late look says nothing. */
  let turn = 0;

  const partsOf = (reads: Reads[]): readonly Part[] =>
    reads.length === 0
      ? MOST_PAGES
      : [...new Set(reads.flatMap((one) => one.parts))];

  function look(): Promise<Look | null> {
    const parts = partsOf(own.reads());
    if (parts.length === 0) return Promise.resolve(null);
    return lookForChanges(game, parts);
  }

  async function readAgain(which: Reads[]) {
    changedMeanwhile = false;
    if (which.length === 0 || which.some((one) => one.run === null))
      return onremake?.();
    reading = true;
    await Promise.allSettled(own.quietly(which));
    reading = false;
  }

  async function comeBack() {
    const mine = turn;
    if (reading || partsOf(own.reads()).length === 0) return;
    checking = true;
    const [before, now] = await Promise.all([seen, look()]);
    if (mine !== turn) return;
    checking = false;
    const reads = own.reads();
    const differ = reads.filter((one) => changedIn(one.parts, before, now));
    if (
      reads.length > 0
        ? differ.length === 0
        : !changedIn(MOST_PAGES, before, now)
    )
      return;
    // What it holds is worth more than what is new: it is said, and the person reads again when they are done.
    if (untrack(() => holding)) {
      changedMeanwhile = true;
      return;
    }
    seen = Promise.resolve(now);
    await readAgain(differ);
  }

  function pressed() {
    seen = look();
    void readAgain(own.reads());
  }

  onMount(() => {
    if (checks) seen = look();
  });
  // Only a page that was left comes back: taken for a return, its first showing could make it afresh without end.
  let left = false;
  $effect(() => {
    const show = shown;
    untrack(() => {
      turn += 1;
      checking = false;
      if (show && left && checks) void comeBack();
      left = !show;
    });
  });

  let slot: HTMLElement;
  let body: HTMLElement | null = null;
  let scrolled: { box: Element; top: number; left: number }[] = [];

  // Before the page's own effects, so on return its parts find themselves back in the document and can be measured.
  $effect.pre(() => {
    const show = shown;
    if (!body) return;
    if (!show && body.parentNode) {
      scrolled = [...body.querySelectorAll("*")]
        .filter((box) => box.scrollTop !== 0 || box.scrollLeft !== 0)
        .map((box) => ({ box, top: box.scrollTop, left: box.scrollLeft }));
      body.remove();
    } else if (show && !body.parentNode) {
      slot.append(body);
      for (const { box, top, left } of scrolled) {
        box.scrollTop = top;
        box.scrollLeft = left;
      }
      scrolled = [];
    }
  });

  // The window's own scroll, once the page before is out of the way: only at the very place it was left, since a link chose another.
  let away = false;
  $effect(() => {
    const show = shown;
    untrack(() => {
      const top = show && away ? scrollLeftAt(page, game) : null;
      if (top !== null) window.scrollTo(0, top);
      away = !show;
    });
  });

  /** A page that is hidden from the first starts out of the document. */
  function made(element: HTMLElement) {
    body = element;
    if (!shown) element.remove();
  }
</script>

<div bind:this={slot}>
  {#if shown && reading}
    <div class="back">
      <p role="status">{t("page-back-reading")}</p>
      <ProgressBar
        progress={started()}
        fallback={t("page-back-bar")}
        holdsPicture={false}
      />
    </div>
  {:else if shown && changedMeanwhile}
    <div class="back">
      <p role="status">{t("page-back-changed")}</p>
      {#if own.reads().length > 0 && own
          .reads()
          .every((one) => one.run !== null)}
        <button type="button" class="action" onclick={pressed}
          >{t("page-back-again")}</button
        >
      {/if}
    </div>
  {/if}
  <div data-page={page} inert={checking} use:made>{@render children()}</div>
</div>

<style>
  .back {
    margin-block: 0 12px;
    padding: 8px 12px;
    border-inline-start: 3px solid var(--colour-accent);
    background: var(--colour-surface-raised);
  }

  p {
    margin: 0 0 6px;
  }
</style>
