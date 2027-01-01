import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error: a plain script, read by Node directly
import * as release from "./release-files.mjs";

const CHANGELOG = `# Changelog

## [Unreleased]

## [0.85.0] - 2026-11-25

### Added

- **The updater.** It fetches a newer version.

## [0.84.0] - 2026-11-25

- **Commands.**
`;

describe("one release's files (0.85.0)", () => {
  it("takes the version's own changelog section as its notes", () => {
    expect(release.notesFor(CHANGELOG, "0.85.0")).toBe(
      "### Added\n\n- **The updater.** It fetches a newer version.",
    );
    expect(release.notesFor(CHANGELOG, "0.84.0")).toBe("- **Commands.**");
    expect(release.notesFor(CHANGELOG, "9.9.9")).toBe("");
  });

  it("writes latest.json with each system's file on the tag and its signature's text", () => {
    const json = release.latestJson({
      version: "0.85.0",
      notes: "n",
      date: "2026-11-25T00:00:00.000Z",
      tag: "v0.85.0",
      signatures: {
        "windows-x86_64": "dW50cnVzdGVk\n",
        "linux-x86_64": "bGludXg=\n",
      },
    });
    const at =
      "https://github.com/phobos-dthorga/phobos-companion/releases/download/v0.85.0";
    expect(json.platforms).toEqual({
      "windows-x86_64": {
        signature: "dW50cnVzdGVk",
        url: `${at}/DthorgaCompanion_0.85.0_x64-setup.exe`,
      },
      "linux-x86_64": {
        signature: "bGludXg=",
        url: `${at}/DthorgaCompanion_x86_64.AppImage`,
      },
    });
    expect(json.version).toBe("0.85.0");
    expect(json.pub_date).toBe("2026-11-25T00:00:00.000Z");
  });

  it("knows a version tag, and refuses anything else", () => {
    expect(release.versionOf("v0.85.0")).toBe("0.85.0");
    expect(() => release.versionOf("0.85.0")).toThrow();
    expect(() => release.versionOf("v1.2.3-beta")).toThrow();
  });

  it("takes a game's own tools only as the installer names them", () => {
    const folder = mkdtempSync(join(tmpdir(), "release-files-"));
    const file = "DthorgaRimWorldTools-1.0.0.zip";
    const sha256 = createHash("sha256").update("one").digest("hex");
    writeFileSync(
      join(folder, "game-tools.json"),
      JSON.stringify({
        version: 1,
        kit: "1.0.0",
        packages: [{ file, sha256 }],
      }),
    );
    writeFileSync(join(folder, file), "one");
    expect(release.gameToolFiles(folder)).toEqual([join(folder, file)]);
    writeFileSync(join(folder, file), "another");
    expect(() => release.gameToolFiles(folder)).toThrow("build them together");
    rmSync(folder, { recursive: true });
  });

  /** What the two machines hand over, as the workflow lays it out. */
  function built(tools: { windows: string; linux: string }) {
    const from = mkdtempSync(join(tmpdir(), "release-built-"));
    const made = {
      windows: "D’thorga Companion_0.85.0_x64-setup.exe",
      linux: "D’thorga Companion_0.85.0_amd64.AppImage",
    };
    for (const system of ["windows", "linux"] as const) {
      const own = join(from, system);
      mkdirSync(join(own, "game-tools"), { recursive: true });
      writeFileSync(join(own, made[system]), system);
      writeFileSync(join(own, `${made[system]}.sig`), `signed ${system}\n`);
      writeFileSync(join(own, "game-tools", tools[system]), system);
      const sha256 = createHash("sha256").update(system).digest("hex");
      writeFileSync(
        join(own, "game-tools", "game-tools.json"),
        JSON.stringify({ packages: [{ file: tools[system], sha256 }] }),
      );
    }
    return from;
  }
  const gather = (from: string) => {
    const out = mkdtempSync(join(tmpdir(), "release-out-"));
    release.gather({
      from,
      out,
      tag: "v0.85.0",
      changelog: CHANGELOG,
      date: "d",
    });
    return out;
  };

  it("puts both systems' files together in plain letters, and says which is a preview (0.255.0)", () => {
    const from = built({
      windows: "DthorgaRimWorldTools-1.0.0.zip",
      linux: "DthorgaRimWorldLinuxTools-1.0.0.zip",
    });
    const out = gather(from);
    expect(readdirSync(join(out, "files")).sort()).toEqual([
      "DthorgaCompanion_0.85.0_x64-setup.exe",
      "DthorgaCompanion_0.85.0_x64-setup.exe.sig",
      "DthorgaCompanion_x86_64.AppImage",
      "DthorgaCompanion_x86_64.AppImage.sig",
      "DthorgaRimWorldLinuxTools-1.0.0.zip",
      "DthorgaRimWorldTools-1.0.0.zip",
      "latest.json",
    ]);
    const notes = readFileSync(join(out, "notes.md"), "utf8");
    expect(notes).toMatch(/^\*\*Linux is a preview/);
    expect(notes).toContain("It fetches a newer version.");
    const latest = JSON.parse(
      readFileSync(join(out, "files", "latest.json"), "utf8"),
    );
    expect(latest.platforms["linux-x86_64"].signature).toBe("signed linux");
    for (const folder of [from, out]) rmSync(folder, { recursive: true });
  });

  it("refuses two files of one name, and a build with no signature", () => {
    const same = "DthorgaRimWorldTools-1.0.0.zip";
    const from = built({ windows: same, linux: same });
    expect(() => gather(from)).toThrow("Two systems' builds");
    rmSync(
      join(from, "windows", "D’thorga Companion_0.85.0_x64-setup.exe.sig"),
    );
    expect(() => gather(from)).toThrow("no signature");
    rmSync(from, { recursive: true });
  });
});
