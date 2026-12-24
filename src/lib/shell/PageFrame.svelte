<script lang="ts">
  import { onMount, untrack, type Snippet } from "svelte";
  import { t } from "../i18n/runtime";
  import { scrollLeftAt } from "../navigation/navigation.svelte";
  import type { PageName } from "../navigation/place";
  import { lookForChanges } from "./desktopClient";
  import { openings } from "./openings";
  import { whilePressed } from "./pressed";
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
   *
   * **Look again** (0.217.0; phobos-rimworld's slice cg-s1): `lookAgain` reads everything the page reads, whether it changed or not,
   * with nothing answered from memory. Each part keeps what the person has not finished, so it asks nothing first. A page that reads
   * nothing says so.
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
  /** It reads again: because something changed, or because the person pressed for it. */
  let reading = $state<"changed" | "pressed" | null>(null);
  /** The person pressed Look again, and there is nothing here to read. */
  let nothing = $state(false);
  /** Something changed, and the page holds what reading again might lose. */
  let changedMeanwhile = $state(false);

  const own = providePage({
    page: () => page,
    game: () => game,
    shown: () => shown,
    locked: () => checking || reading !== null,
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

  /** The reading again under way, so a press waits for it and then reads for itself. */
  let underWay: Promise<unknown> = Promise.resolve();

  async function readAgain(which: Reads[], why: "changed" | "pressed") {
    changedMeanwhile = false;
    if (which.length === 0 || which.some((one) => one.run === null))
      return onremake?.();
    reading = why;
    underWay = Promise.allSettled(own.quietly(which, why === "pressed"));
    await underWay;
    reading = null;
  }

  async function comeBack() {
    const mine = turn;
    if (reading !== null || partsOf(own.reads()).length === 0) return;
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
    await readAgain(differ, "changed");
  }

  /** The person's press: everything the page reads, read now. Ends when it is on screen. */
  export async function lookAgain() {
    nothing = false;
    await underWay;
    // A part that reads nothing has no way to read again, and is left as it is.
    const reads = own
      .reads()
      .filter((one) => one.run !== null || one.parts.length > 0);
    if (reads.length === 0) {
      nothing = true;
      return;
    }
    seen = look();
    openings.again(page);
    await whilePressed(() => readAgain(reads, "pressed"));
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
      nothing = false;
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
      <p role="status">
        {reading === "pressed"
          ? t("page-again-reading")
          : t("page-back-reading")}
      </p>
      <ProgressBar
        progress={started()}
        fallback={reading === "pressed"
          ? t("page-again-bar")
          : t("page-back-bar")}
        holdsPicture={false}
      />
    </div>
  {:else if shown && nothing}
    <div class="back">
      <p role="status">{t("page-again-nothing")}</p>
    </div>
  {:else if shown && changedMeanwhile}
    <div class="back">
      <p role="status">{t("page-back-changed")}</p>
      {#if own.reads().length > 0 && own
          .reads()
          .every((one) => one.run !== null)}
        <button type="button" class="action" onclick={() => void lookAgain()}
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
