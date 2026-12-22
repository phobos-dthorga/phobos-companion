import { describe, expect, it } from "vitest";
import {
  amendLeft,
  back,
  go,
  goPage,
  here,
  leftAt,
  nav,
  setFocus,
} from "./navigation.svelte";
import { place } from "./place";

describe("Where a page was left", () => {
  it("holds still while another page is in front, with a choice made in the same press", () => {
    go(place("mods", "one"));
    setFocus({ mod: "A" });
    goPage("logs");
    setFocus({ mod: "B" });
    expect(leftAt("mods", "one")?.focus).toEqual({ mod: "A" });
    expect(here().focus).toEqual({ mod: "B" });
  });

  it("is one place for each game", () => {
    go(place("mods", "two", { mod: "C" }));
    goPage("logs");
    expect(leftAt("mods", "two")?.focus).toEqual({ mod: "C" });
    expect(leftAt("mods", "one")?.focus).toEqual({ mod: "A" });
  });

  it("takes a hidden page's late choice without moving the window, and Back finds it", () => {
    go(place("performance", "one"));
    goPage("home");
    const at = nav.trail.at;
    amendLeft("performance", "one", { recording: "r1" });
    expect(here().page).toBe("home");
    expect(nav.trail.at).toBe(at);
    back();
    expect(here()).toMatchObject({
      page: "performance",
      focus: { recording: "r1" },
    });
  });

  it("is told apart from a page never left", () => {
    expect(leftAt("atlas", "one")).toBeNull();
  });
});
