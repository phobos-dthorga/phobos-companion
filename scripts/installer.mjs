// Builds the installer with the runtime it carries (0.35.0; docs/release-audit.md, A1 and A2): a portable Python, pinned and
// checked against python.org's own checksum, and the tool kit from this repository's pinned submodule. On a PC without the
// repository the program uses these; beside the repository (a developer's, the owner's) it keeps using the repository's own.
// Everything it makes stays outside the repository, beside Rust's build output, since a clone may sit in a synced folder.
// With the owner's update key in its environment (TAURI_SIGNING_PRIVATE_KEY, as GitHub's release build has it; 0.85.0,
// docs/releases.md) it also signs the installer for the updater; without it, as on the owner's PC, nothing is signed.
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Python's portable Windows build, as python.org publishes it (its API's sha256_sum for this file, checked 20 Nov 2026). */
export const PYTHON = {
  version: "3.14.10",
  url: "https://www.python.org/ftp/python/3.14.10/python-3.14.10-embed-amd64.zip",
  sha256: "90905e64a840557d8c1bc4f5b74db3d7ee85e3ffb217611cac1c7813acea4159",
};

const repository = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.env.LOCALAPPDATA ?? join(homedir(), ".cache");
const target =
  process.env.CARGO_TARGET_DIR ?? join(base, "phobos-modkit", "target");
const cache = join(target, "companion-runtime-cache");
const runtime = join(target, "companion-runtime");
/** Each game's own tools, apart from the installer, for the release (`release-files.mjs`) or Settings' From a file. */
const gameTools = join(target, "companion-game-tools");
const APART = "game-tools.json";
const kitSource = join(repository, "external", "phobos-modkit", "python");

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function run(executable, args, env = process.env) {
  const result = spawnSync(executable, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

/** The pinned Python, downloaded once and kept; a copy whose checksum differs is refused and fetched again. */
async function python() {
  mkdirSync(cache, { recursive: true });
  const zip = join(cache, basename(new URL(PYTHON.url).pathname));
  if (existsSync(zip) && sha256(zip) === PYTHON.sha256) return zip;
  console.log(`Fetching Python ${PYTHON.version} from python.org…`);
  const answer = await fetch(PYTHON.url);
  if (!answer.ok)
    throw new Error(`python.org answered ${answer.status} for ${PYTHON.url}`);
  writeFileSync(zip, Buffer.from(await answer.arrayBuffer()));
  const found = sha256(zip);
  if (found !== PYTHON.sha256) {
    rmSync(zip);
    throw new Error(
      `The download's checksum is ${found}, not python.org's ${PYTHON.sha256}: refused, and nothing was built.`,
    );
  }
  return zip;
}

/** The runtime folder, begun: Python unpacked, told where the kit is (`splitKit` puts it there). */
function unpackPython(zip) {
  rmSync(runtime, { recursive: true, force: true });
  const pythonFolder = join(runtime, "python");
  mkdirSync(pythonFolder, { recursive: true });
  // Windows' own tar reads zip files; Git's tar, often first on the PATH, reads "C:" as a machine to connect to.
  const tar =
    process.platform === "win32"
      ? join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe")
      : "tar";
  run(tar, ["-xf", zip, "-C", pythonFolder]);
  const [major, minor] = PYTHON.version.split(".");
  // The portable Python reads its search path only from this file; the kit is one folder up, beside it, and the language server's
  // own packages (0.151.0, `editorLink`) beside that.
  writeFileSync(
    join(pythonFolder, `python${major}${minor}._pth`),
    `python${major}${minor}.zip\n.\n..\\kit\n..\\site\n`,
  );
}

/**
 * The kit in two (0.137.0, `docs/plugins.md`, slice 5; kit 1.169.0's `game-tools split`): the plain kit and its ready-built compiled
 * tools into the runtime, where the installed kit looks first, so a reader needs no Rust and no .NET SDK; and each game's own tools
 * as a file of its own, for the release. `game-tools.json` in the runtime says what each file must be, which is how an installed
 * Companion knows its own. The repository's own kit does it (the runtime's copy has no build files), with this PC's cargo and
 * .NET SDK.
 */
function splitKit() {
  if (!existsSync(join(kitSource, "phobos_modkit"))) {
    throw new Error(
      `The tool kit is not at ${kitSource}: run git submodule update --init first.`,
    );
  }
  const result = spawnSync(
    process.env.PHOBOS_COMPANION_PYTHON ?? "python",
    ["-m", "phobos_modkit", "game-tools", "split", "--out", runtime],
    {
      cwd: kitSource,
      stdio: "inherit",
      env: { ...process.env, CARGO_TARGET_DIR: target },
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error(
      "The kit could not be cut in two, or its compiled tools not built (they need Rust's cargo and the .NET 10 SDK): nothing was built.",
    );
    process.exit(result.status ?? 1);
  }
  rmSync(gameTools, { recursive: true, force: true });
  cpSync(join(runtime, "packages"), gameTools, { recursive: true });
  cpSync(join(gameTools, APART), join(runtime, APART));
  rmSync(join(runtime, "packages"), { recursive: true });
}

/**
 * The editor link, ready to install (0.151.0; phobos-modkit 1.198.0, `lsp runtime`): the wheels the kit's language server needs,
 * pinned by the kit and checked by their sha256, into `site`; and both editor add-ons, built, into `editors`, with the kit's list of
 * what each file must be. The add-ons need Node.js and npm, and the .NET SDK, as the kit's own tools do.
 */
function editorLink() {
  const result = spawnSync(
    process.env.PHOBOS_COMPANION_PYTHON ?? "python",
    ["-m", "phobos_modkit", "lsp", "runtime", "--into", runtime],
    {
      cwd: kitSource,
      stdio: "inherit",
      env: { ...process.env, CARGO_TARGET_DIR: target },
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error(
      "The language server's packages or the editors' add-ons could not be made: nothing was built.",
    );
    process.exit(result.status ?? 1);
  }
}

/**
 * The licence texts of everything carried (0.216.0; `config/licence-texts.json`, the kit's `licence-texts`), into `licences`, which
 * About reads. Refused when anything has none, so no installer is made without them.
 */
function licenceTexts() {
  const out = join(runtime, "licences");
  const result = spawnSync(
    process.env.PHOBOS_COMPANION_PYTHON ?? "python",
    [
      ...["-m", "phobos_modkit", "licence-texts", "make"],
      ...["--root", repository, "--folder", `runtime=${runtime}`, "--out", out],
    ],
    { cwd: kitSource, stdio: "inherit" },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error(
      "Something the installer carries has no licence text: nothing was built.",
    );
    process.exit(result.status ?? 1);
  }
  // Each compiled tool's own list is in that one now.
  rmSync(join(runtime, "tools", "licences"), { recursive: true });
}

unpackPython(await python());
splitKit();
editorLink();
licenceTexts();
// The installer carries the runtime through its own hooks, not Tauri's resources: Tauri drops the drive letter from an absolute
// resource path (C:\… is read as \… on the repository's drive), and the runtime must stay out of the repository's synced folder.
// The hooks put it at <install folder>\runtime, which is where the program's resource folder is on Windows.
const hooks = join(target, "companion-runtime-hooks.nsh");
writeFileSync(
  hooks,
  [
    "; Written by scripts/installer.mjs: the Companion's own Python, the plain tool kit and its compiled tools.",
    // Windows won't write over a tool still at work from before the Companion closed (0.140.1). Here the Companion itself is closed
    // already, so it starts no more.
    readFileSync(join(repository, "scripts", "installer-wait.nsh"), "utf8"),
    // The person's data folder is copied before any install or uninstall, and never deleted (0.193.0; the owner, 16 Dec 2026).
    readFileSync(join(repository, "src-tauri", "windows", "hooks.nsh"), "utf8"),
    "!macro NSIS_HOOK_PREINSTALL",
    "  !insertmacro DTHORGA_PREINSTALL",
    "!macroend",
    "!macro NSIS_HOOK_POSTINSTALL",
    "  Call CompanionWaitForTools",
    // An update writes over the version before it. What that one had and this one hasn't must go first: a game's own tools left from
    // a whole kit (before 0.137.0) would stand in front of the ones fetched for this version.
    '  RMDir /r "$INSTDIR\\runtime\\kit"',
    '  RMDir /r "$INSTDIR\\runtime\\tools"',
    '  RMDir /r "$INSTDIR\\runtime\\site"',
    '  RMDir /r "$INSTDIR\\runtime\\editors"',
    '  RMDir /r "$INSTDIR\\runtime\\licences"',
    '  SetOutPath "$INSTDIR\\runtime"',
    `  File /r "${runtime}\\*.*"`,
    '  SetOutPath "$INSTDIR"',
    "!macroend",
    "!macro NSIS_HOOK_PREUNINSTALL",
    "  !insertmacro DTHORGA_PREUNINSTALL",
    '  RMDir /r "$INSTDIR\\runtime"',
    "!macroend",
    "",
  ].join("\r\n"),
);
const config = join(target, "companion-runtime.tauri.json");
const signs = Boolean(process.env.TAURI_SIGNING_PRIVATE_KEY);
writeFileSync(
  config,
  JSON.stringify(
    {
      bundle: {
        windows: { nsis: { installerHooks: hooks } },
        // The updater's signature beside the installer, only where the key is.
        ...(signs ? { createUpdaterArtifacts: true } : {}),
      },
    },
    null,
    2,
  ),
);
if (signs)
  console.log(
    "The update key is here: the installer is signed for the updater.",
  );
console.log(
  `Runtime ready in ${runtime}, games' own tools in ${gameTools}; building the installer…`,
);
run("npx", ["tauri", "build", "--bundles", "nsis", "--config", config], {
  ...process.env,
  CARGO_TARGET_DIR: target,
});
