import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

/**
 * The installer's copy of the person's data (0.249.0): what it takes, what it leaves, and that it never deletes. Where NSIS is, as on
 * any PC that has built the installer, the hooks are compiled into a small program and run on made-up folders, never the real ones.
 */
const HOOKS = join(process.cwd(), "src-tauri", "windows", "hooks.nsh");
const words = readFileSync(HOOKS, "utf8")
  .split(/\r?\n/)
  .filter((line) => !line.trim().startsWith(";"))
  .join("\n");

describe("the installer's hooks", () => {
  it("delete nothing, whatever they copy", () => {
    expect(words).not.toMatch(/^\s*(RMDir|Delete|Rename)\b/im);
    expect(words).not.toMatch(/\/(MIR|PURGE|MOVE?)\b/i);
  });

  it("are plain ASCII, as NSIS reads them", () => {
    expect(readFileSync(HOOKS, "utf8")).toMatch(/^[\x00-\x7f]*$/);
  });
});

const nsis = join(
  process.env.LOCALAPPDATA ?? "",
  "tauri",
  "NSIS",
  "makensis.exe",
);
const made: string[] = [];
afterAll(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

function write(root: string, paths: string[]) {
  for (const path of paths) {
    const file = join(root, ...path.split("/"));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, path);
  }
}

function under(root: string): string[] {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(root.length + 1)
        .replaceAll("\\", "/"),
    )
    .sort();
}

/** Compiles the hooks with folders of its own, runs them with no window, and gives the one copy they made. */
function copyOf(files: string[]) {
  const base = mkdtempSync(join(tmpdir(), "companion-hooks-"));
  made.push(base);
  const data = join(base, "local", "org.phobosdthorga.companion");
  write(data, files);
  const program = join(base, "copy.exe");
  const script = join(base, "copy.nsi");
  writeFileSync(
    script,
    [
      "Unicode true",
      "RequestExecutionLevel user",
      "SilentInstall silent",
      `OutFile "${program}"`,
      '!include "LogicLib.nsh"',
      '!include "FileFunc.nsh"',
      "Var DeleteAppDataCheckboxState",
      `!define DTHORGA_LOCAL "${join(base, "local")}"`,
      `!define DTHORGA_ROAMING "${join(base, "roaming")}"`,
      `!define DTHORGA_DOCUMENTS "${join(base, "papers")}"`,
      `!include "${HOOKS}"`,
      "Section",
      "  !insertmacro DTHORGA_PREINSTALL",
      "SectionEnd",
      "Section un.x",
      "  !insertmacro DTHORGA_PREUNINSTALL",
      "SectionEnd",
      "",
    ].join("\r\n"),
  );
  const built = spawnSync(nsis, ["/V2", script], { encoding: "utf8" });
  expect(built.status, built.stdout).toBe(0);
  expect(spawnSync(program, ["/S"]).status).toBe(0);
  const copies = join(
    base,
    "papers",
    "Dthorga Companion records",
    "Before installs",
  );
  const [name, ...more] = readdirSync(copies);
  expect(more).toEqual([]);
  expect(name).toMatch(/^\d{8}-\d{6}$/);
  return { data, copy: join(copies, name ?? "") };
}

describe.skipIf(!existsSync(nsis))("a copy before an install", () => {
  const RECORDS = [
    "ai-usage.jsonl",
    "game-tools/installed.json",
    "plugins/files/sample/1.0.0/pages/icon.png",
    "plugins/installed.json",
    "plugins/jobs/jobs.json",
    "plugins/jobs/one/answers/words-1.json",
    "plugins/jobs/one/before/repo/Textures/Plate.png",
    "plugins/jobs/one/paid.json",
    "plugins/kept/sample/made.json",
    "screen-notes/20270101-120000/note.json",
    "screen-notes/20270101-120000/picture.png",
    "settings.json",
    "test-verdicts/sample.jsonl",
    "themes/answers/mine.json",
  ];
  const LEFT_OUT = [
    "EBWebView/Default/cache",
    "answers/test_lists/sample.json",
    "game-tools/files/sample/1.0.0/tool.py",
    "opened-copies/picture.png",
    "plugins/jobs/one/answers/picture-1.png",
    "plugins/jobs/one/answers/sound-1.mp3",
    "plugins/kept/sample/picks/repo/plate/1-original.png",
    "plugins/looked/sample/plugin.json",
  ];

  it("holds the records, and not what can be made again or is on GitHub", () => {
    const { data, copy } = copyOf([...RECORDS, ...LEFT_OUT]);
    expect(under(join(copy, "Local"))).toEqual([...RECORDS].sort());
    expect(readFileSync(join(copy, "copy.ini"), "utf8")).toMatch(/whole=yes/);
    expect(under(data)).toEqual([...RECORDS, ...LEFT_OUT].sort());
  }, 60_000);
});
