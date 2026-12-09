import { describe, expect, it } from "vitest";
import { every } from "./every";

/** A timer driven by hand: each tick is one firing of the interval. */
function handTimer() {
  let run: (() => void) | null = null;
  let cleared = false;
  return {
    timers: {
      set: (r: () => void) => {
        run = r;
        return 1;
      },
      clear: () => {
        cleared = true;
      },
    },
    tick: () => run?.(),
    cleared: () => cleared,
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("asking again without piling up", () => {
  it("never starts a second ask while the first has not answered", async () => {
    const hand = handTimer();
    let started = 0;
    let answer: () => void = () => {};
    every(
      1000,
      () => {
        started += 1;
        return new Promise<void>((resolve) => (answer = resolve));
      },
      hand.timers,
    );
    for (let i = 0; i < 85; i++) {
      hand.tick();
      await settle();
    }
    expect(started).toBe(1);
    answer();
    await settle();
    hand.tick();
    await settle();
    expect(started).toBe(2);
  });

  it("keeps asking after a failed ask, and stops when told", async () => {
    const hand = handTimer();
    let started = 0;
    const stop = every(
      1000,
      () => {
        started += 1;
        throw new Error("the host said no");
      },
      hand.timers,
    );
    hand.tick();
    await settle();
    hand.tick();
    await settle();
    expect(started).toBe(2);
    stop();
    expect(hand.cleared()).toBe(true);
  });
});
