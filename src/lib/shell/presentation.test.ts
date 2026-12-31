import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { failureWords } from "./presentation";

describe("failure words", () => {
  it("names what happened and what to do for each failure", () => {
    expect(failureWords("python_missing")).toEqual({
      happened: "failure-python-missing",
      next: "failure-python-missing-next",
    });
  });

  it("tells a reading that was stopped from one that took too long", () => {
    expect(failureWords("stopped").happened).toBe("failure-stopped");
    expect(failureWords("took_too_long").happened).toBe(
      "failure-took-too-long",
    );
  });

  it("treats an unknown failure as an unreadable answer", () => {
    expect(failureWords("something_new")).toEqual(failureWords("unreadable"));
  });
});

describe("versions", () => {
  const web = JSON.parse(readFileSync("package.json", "utf-8")).version;

  it("is the same in package.json and Cargo.toml", () => {
    const rust = /^version = "([^"]+)"/m.exec(
      readFileSync("src-tauri/Cargo.toml", "utf-8"),
    )?.[1];
    expect(rust).toBe(web);
  });

  it("is the same in package.json and tauri.conf.json", () => {
    const config = JSON.parse(
      readFileSync("src-tauri/tauri.conf.json", "utf-8"),
    );
    expect(config.version).toBe(web);
  });
});

describe("what the program says it is", () => {
  it("is one sentence in the README, the installer, both packages and About (0.243.0)", () => {
    const read = (path: string) => readFileSync(path, "utf-8");
    const says: string = JSON.parse(read("src-tauri/tauri.conf.json")).bundle
      .shortDescription;
    const inside = says[0].toLowerCase() + says.slice(1);
    expect(says).toContain("agent sessions");
    expect(read("README.md").replace(/\s+/g, " ")).toContain(`**${says}**`);
    expect(JSON.parse(read("package.json")).description).toContain(inside);
    expect(read("src-tauri/Cargo.toml")).toContain(inside);
    expect(JSON.parse(read("locales/en-AU.json")).messages["about-what"]).toBe(
      `${says}. Neither needs the other.`,
    );
  });
});
