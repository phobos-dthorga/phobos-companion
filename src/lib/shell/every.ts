/**
 * Asking the host again and again, without piling up (0.169.2; the owner's screen note of 9 Dec 2026, "Why is it queuing so many
 * jobs (85+ ...)?"). A timer that asks every second whether or not the last answer came would, while the host is slow to answer,
 * start one more request a second, each a job on the activity strip. `every` asks again only once the last answer is in: a slow
 * answer makes the next ask late, never doubled.
 *
 * Returns the stop, for an effect's clean-up or `onDestroy`.
 */
export function every(
  ms: number,
  work: () => Promise<unknown> | unknown,
  timers: {
    set: (run: () => void, ms: number) => unknown;
    clear: (timer: unknown) => void;
  } = {
    set: (run, wait) => setInterval(run, wait),
    clear: (timer) => clearInterval(timer as ReturnType<typeof setInterval>),
  },
): () => void {
  let busy = false;
  const timer = timers.set(() => {
    if (busy) return;
    busy = true;
    void Promise.resolve()
      .then(work)
      .catch(() => undefined)
      .finally(() => {
        busy = false;
      });
  }, ms);
  return () => timers.clear(timer);
}
