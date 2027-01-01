import { expect, it } from "vitest";

const FILES = import.meta.glob<string>("../**/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});
const parts = Object.entries(FILES).map(
  ([path, words]) => [path.replace(/^(?:\.\.\/)+/, ""), words] as const,
);

const KEEPS = /\bkeep(?:Unfinished|Each|Edit)\b/;
/** What takes typed words, but for a search, whose words are no work; and what says it holds something that would be lost. */
const HOLDS =
  /<textarea\b|<input\b(?![^>]*type="(?:search|checkbox|radio|color)")|\bkeepWhile\(/;

const SECRET = "it has a box for a secret, and nothing beside one is kept";
const SETS_UP = "a set-up form, filled in once and quick to fill in again";
const UNDER_WAY = "work under way, not words: it ends with the program";
const ITS_PAGE = "the words are its page's, which keeps them";
const ASKS = "it only asks a question, and changes nothing";

/** Every part that keeps nothing past the program's end, with why (phobos-rimworld's slice sp-s9). */
const NEVER_KEPT: Record<string, string> = {
  "ai/AiKey.svelte": SECRET,
  "notemail/NoteMailPanel.svelte": SECRET,
  "plugins/PluginSettings.svelte":
    "a plugin's settings are its own, and may be secret",
  "games/AddGamePanel.svelte": SETS_UP,
  "modlist/LaunchLine.svelte": SETS_UP,
  "settings/SettingsPage.svelte": SETS_UP,
  "setup/RepositoriesPanel.svelte": SETS_UP,
  "plugins/AddedPlugins.svelte":
    "a plugin looked at is looked at again before its yes",
  "ai/AskAi.svelte":
    "an answer on its way ends with the program; the question's words are its page's",
  "cleanup/CleanupPanel.svelte": UNDER_WAY,
  "drivespace/DriveSpacePage.svelte": UNDER_WAY,
  "editors/AddonsPanel.svelte": UNDER_WAY,
  "explorer/ExplorerPage.svelte": UNDER_WAY,
  "modlist/ModListPage.svelte": UNDER_WAY,
  "modlist/ModListSort.svelte": UNDER_WAY,
  "modlist/WorkshopUpdates.svelte": UNDER_WAY,
  "mods/ModsPage.svelte": UNDER_WAY,
  "othercode/TheirCode.svelte": UNDER_WAY,
  "publish/BatchPanel.svelte": UNDER_WAY,
  "publish/PicturesPanel.svelte": UNDER_WAY,
  "publish/PublishPage.svelte": UNDER_WAY,
  "records/InstallCopies.svelte":
    "a number typed to agree to a deletion is typed afresh each time",
  "records/RecordsPanel.svelte": UNDER_WAY,
  "safecopies/EarlierCopies.svelte": UNDER_WAY,
  "safecopies/KeptSmall.svelte": UNDER_WAY,
  "safecopies/SafeCopiesCard.svelte": UNDER_WAY,
  "setup/SetupPanel.svelte": UNDER_WAY,
  "picks/PickView.svelte": ITS_PAGE,
  "shell/LabelField.svelte": ITS_PAGE,
  "texts/TextView.svelte": ITS_PAGE,
  "explorer/KindView.svelte": ASKS,
  "playsettings/PlayChanges.svelte": ASKS,
  "reports/LookUp.svelte": ASKS,
};

it("every part that takes typed words keeps them, or is listed here with why (0.248.0)", () => {
  const silent = parts
    .filter(([, words]) => HOLDS.test(words) && !KEEPS.test(words))
    .map(([path]) => path)
    .sort();
  expect(silent).toEqual(Object.keys(NEVER_KEPT).sort());
});

it("a part with a box for a secret never keeps anything", () => {
  const secret = parts.filter(([, words]) =>
    /type=(?:"password"|\{[^}]*password)/.test(words),
  );
  expect(secret.map(([path]) => path).sort()).toEqual([
    "ai/AiKey.svelte",
    "notemail/NoteMailPanel.svelte",
  ]);
  for (const [path, words] of secret)
    expect(words, path).not.toMatch(/unfinished\//);
});
