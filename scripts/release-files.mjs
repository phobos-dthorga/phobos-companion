// The files of one release (0.85.0; docs/releases.md, O1): each system's own, under a plain name, with its signature, and latest.json,
// which the updater reads from the latest published release; and each game's own tools, which an installed Companion fetches
// from there (0.137.0, docs/plugins.md). Since 0.255.0 two systems: Windows' installer and Linux's AppImage (docs/linux.md). Run by
// .github/workflows/release.yml once both are built; its pure parts are tested by scripts/release-files.test.ts.
//
//   node scripts/release-files.mjs <built folder> <out folder> <tag>
//
// The built folder holds `windows` and `linux`, each with what was built there and its `game-tools`. Out come `files`, the release's
// own, and `notes.md`.
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

export const REPOSITORY = "phobos-dthorga/phobos-companion";

/**
 * The systems a release is for: the updater's own word for each, what its build leaves, and its name on the release. Plain letters, since
 * GitHub rewrites spaces and the curly apostrophe in an asset's name. An AppImage's name carries no version: it is the program itself, and
 * an update puts the new one under the old one's name.
 */
export const SYSTEMS = [
  {
    folder: "windows",
    platform: "windows-x86_64",
    built: (version) => `_${version}_x64-setup.exe`,
    name: (version) => `DthorgaCompanion_${version}_x64-setup.exe`,
  },
  {
    folder: "linux",
    platform: "linux-x86_64",
    built: (version) => `_${version}_amd64.AppImage`,
    name: () => "DthorgaCompanion_x86_64.AppImage",
  },
];

/** Said above the changelog's section on each release, while Linux is a preview (the owner's card, 1 Jan 2027). */
export const PREVIEW =
  "**Linux is a preview.** `DthorgaCompanion_x86_64.AppImage` is for Ubuntu 22.04, Debian 12 and newer systems like them. [What works there, and what does not yet](https://github.com/phobos-dthorga/phobos-companion/blob/main/docs/linux.md). On Windows, take the file that ends in `setup.exe`.";

/** The changelog's section for one version, without its heading: the release's notes. Empty when there is none. */
export function notesFor(changelog, version) {
  const lines = changelog.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start < 0) return "";
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## ["));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
}

/** What the updater reads: the version, the notes, when, and each system's file and signature (its text, never a path). */
export function latestJson({ version, notes, date, tag, signatures }) {
  return {
    version,
    notes,
    pub_date: date,
    platforms: Object.fromEntries(
      SYSTEMS.map(({ platform, name }) => [
        platform,
        {
          signature: signatures[platform].trim(),
          url: `https://github.com/${REPOSITORY}/releases/download/${tag}/${name(version)}`,
        },
      ]),
    ),
  };
}

/** The version a tag names (v0.85.0 → 0.85.0); refused when it is not one. */
export function versionOf(tag) {
  const found = /^v(\d+\.\d+\.\d+)$/.exec(tag);
  if (!found) throw new Error(`${tag} is not a version tag (vX.Y.Z)`);
  return found[1];
}

/** The files of games' own tools, held to what the installer just built says of them: only those are what it will take. */
export function gameToolFiles(folder) {
  const { packages } = JSON.parse(
    readFileSync(join(folder, "game-tools.json"), "utf8"),
  );
  return packages.map(({ file, sha256 }) => {
    const path = join(folder, file);
    const found = createHash("sha256").update(readFileSync(path)).digest("hex");
    if (found !== sha256) {
      throw new Error(
        `${file} is not the file the installer names: build them together.`,
      );
    }
    return path;
  });
}

/** Puts one system's files into the release, and gives its signature's text. Two files of one name would leave one out, so it is refused. */
function take({ folder, built, name }, from, into, version) {
  const own = join(from, folder);
  const file = readdirSync(own).find((one) => one.endsWith(built(version)));
  if (!file) throw new Error(`Nothing for ${version} in ${own}`);
  const signature = join(own, `${file}.sig`);
  if (!existsSync(signature)) {
    throw new Error(
      `${file} has no signature: the build had no update key (TAURI_SIGNING_PRIVATE_KEY).`,
    );
  }
  const plain = name(version);
  for (const [path, as] of [
    [join(own, file), plain],
    [signature, `${plain}.sig`],
    ...gameToolFiles(join(own, "game-tools")).map((path) => [
      path,
      basename(path),
    ]),
  ]) {
    if (existsSync(join(into, as)))
      throw new Error(`Two systems' builds have a file named ${as}.`);
    copyFileSync(path, join(into, as));
  }
  return readFileSync(signature, "utf8");
}

/** Everything of one release, from both systems' builds. */
export function gather({ from, out, tag, changelog, date }) {
  const version = versionOf(tag);
  const files = join(out, "files");
  mkdirSync(files, { recursive: true });
  const signatures = Object.fromEntries(
    SYSTEMS.map((system) => [
      system.platform,
      take(system, from, files, version),
    ]),
  );
  const notes = notesFor(changelog, version);
  writeFileSync(join(out, "notes.md"), `${PREVIEW}\n\n${notes}\n`);
  writeFileSync(
    join(files, "latest.json"),
    `${JSON.stringify(latestJson({ version, notes, date, tag, signatures }), null, 2)}\n`,
  );
}

function main([from, out, tag]) {
  if (!from || !out || !tag) {
    throw new Error(
      "usage: node scripts/release-files.mjs <built folder> <out folder> <tag>",
    );
  }
  const version = versionOf(tag);
  const repository = join(fileURLToPath(import.meta.url), "..", "..");
  const configured = JSON.parse(
    readFileSync(join(repository, "src-tauri", "tauri.conf.json"), "utf8"),
  ).version;
  if (configured !== version) {
    throw new Error(
      `The tag says ${version} but tauri.conf.json says ${configured}: tag the commit that set the version.`,
    );
  }
  const changelog = readFileSync(join(repository, "CHANGELOG.md"), "utf8");
  gather({ from, out, tag, changelog, date: new Date().toISOString() });
  console.log(`Release files for ${tag} in ${out}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2));
}
