//! The Publish page (0.69.0; the owner, 23 Nov 2026: Ostranauts' publishing scripts brought "over to the Companion now, especially in
//! a visual way for the user to modify and upload their mods easily", and "The Steam Workshop uploader should be genericized as far
//! as is possible"; `docs/publishing.md`). It reads and acts through the kit's `steam-publish`, for every repository of a game that
//! keeps a Workshop catalogue (`config/workshop-publishing.json`); no game is named here.
//!
//! - **Reading**: `status` and `pending` for each repository, `show` and `page` for one mod. Only reads.
//! - **The page's text**: `page --check --stdin` checks a text without writing; `page --write --stdin` saves it, only on the owner's
//!   press, only while the manifest calls `page` `writes`; the kit refuses a text with problems.
//! - **Prepare**: `notes --write` then `prepare` (`--build` when chosen): writes only release notes in the repository and a
//!   candidate in the kit's cache, on a press, while the manifest calls them `writes` and `runs`.
//! - **Upload, Make public**: the kit's `upload`, **only while the manifest calls it `owner-press`**, only on the owner's press
//!   and their yes in the window, and only while the owner's **Workshop uploads** setting is on. A new item is always created
//!   private; public is an update with `--confirm-public`, which the window sends only after its second, stronger yes. Never run by
//!   itself, and never in a test: agents never press it (the Workshop rule).
//! - **Several at once** (0.156.0; the owner, 7 Dec 2026: "some method of publishing and updating ALL or MULTIPLE mods in one go,
//!   with appropriate warnings and such"): the kit's `batch-plan` (reads) for the mods the window ticks, and `batch-run`
//!   (`owner-press`) on the yes. **The window sends only mod names**; the yes is for the plan this host last showed for that
//!   repository, once: the host takes it back, reads the plan again, refuses when anything changed, and passes its fingerprint as
//!   `--expect`, so the kit refuses too. The owner's two batch checks are settings here (Settings, Publishing).
//! - **The page alone** (0.227.0, kit 1.344.0; the owner's card, 27 Dec 2026: "Teach the kit page-only uploads"): the kit's
//!   `send-page`, for a mod whose Workshop page or its pictures changed at the version Steam already has. Under the same rules as an
//!   upload, and with the fingerprint the card showed as `--expect`, so the kit refuses a page changed since.
//! - **Read Steam back**: `pull --visibility --changelog --write`, which reads Steam's public API without a key, only while the
//!   Workshop pages kind of going online is on.
//! - **Is it still on Steam?** (0.159.0, kit 1.213.0; the owner, 7 Dec 2026: "Companion seems to have no ability to detect when
//!   things are no longer there on Steam!"): the kit's `on-steam`, **only on the owner's press and yes, while the manifest calls it
//!   `owner-press`**. **Check Steam as you** passes `--client`: the running Steam client is asked as its signed-in owner, so Steam
//!   shows them playing the game for those seconds; it only reads, and names a deleted item "Gone from Steam". **Check public pages**
//!   reads Steam's keyless pages, only while the Workshop pages kind of going online is on. Each answer is kept by the kit, and the
//!   cards show it through `pending`'s `onSteam`.
//! - **Start over**: the kit's `start-over MODS --apply`, on the owner's press and yes, while the manifest calls it `writes`, **only
//!   for mods the owner's own Steam client named gone in this run** (`GONE_NAMED`). It forgets the old item number and keeps a
//!   copy, so the next upload makes a new private item.
//! - **Open in Steam**, the browser and Copy link are every page's own (`links.rs`), for a number the last `show` named.
//!
//! The host checks every name: the game is on the list, the repository is one of its repositories and keeps a catalogue, and the
//! mod is one the last reading of that repository named.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::Failure;
use companion_core::games;
use companion_core::kit::{self, Outcome};
use companion_core::online;
use companion_core::prefs;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub(crate) mod gallery;
pub(crate) mod pictures;

pub const TOOL: &str = "steam-publish";
const CATALOGUE: [&str; 2] = ["config", "workshop-publishing.json"];
/// The going-online kind that Read Steam back needs (`companion_core::online::KINDS`).
pub const STEAM_KIND: &str = "workshop-pages";
/// The owner's Workshop uploads setting, kept in the program's own folder.
const SETTING_FILE: &str = "publishing.json";
const SETTING_KEY: &str = "uploads";
/// The list a mod's description pictures and their bullets are drawn from, beside its page (the kit's `workshop-cards`).
const CARDS_FILE: &str = "cards.json";
/// The longest page text the window may send: Steam takes 8,000 bytes, so anything far beyond it is not a page.
pub const MAX_TEXT_BYTES: usize = 64 * 1024;
const MAX_MOD_NAME: usize = 120;

/// Mods each repository's last reading named, as (repository path, mod).
static KNOWN_MODS: Mutex<BTreeSet<(PathBuf, String)>> = Mutex::new(BTreeSet::new());
/// Picture files each mod's last page reading or check named, as (repository path, mod, file within it): all the preview may be
/// handed (0.171.0).
static PAGE_PICTURES: Mutex<BTreeSet<(PathBuf, String, String)>> = Mutex::new(BTreeSet::new());
/// The largest picture the preview is handed: far beyond any Workshop page's own.
pub const MAX_PICTURE_BYTES: u64 = 16 * 1024 * 1024;
/// Mods each repository's last client reading in this run named gone from Steam, as (repository path, mod): all Start over may
/// take (0.159.0).
static GONE_NAMED: Mutex<BTreeSet<(PathBuf, String)>> = Mutex::new(BTreeSet::new());
/// The batch plan each repository last showed: what a yes is for, taken back by the yes (0.156.0).
static SHOWN_PLANS: Mutex<BTreeMap<PathBuf, ShownPlan>> = Mutex::new(BTreeMap::new());

/// A batch plan as the window was shown it: its chosen mods, whether it goes public, and the kit's fingerprint of it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ShownPlan {
    pub mods: BTreeSet<String>,
    pub public: bool,
    pub fingerprint: String,
}

/// What a press did: the kit's word, its reason when it refused, and its answer's data.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct PressResult {
    pub ok: bool,
    pub refusal: Option<String>,
    pub data: Value,
}

impl PressResult {
    fn of(answer: &Value) -> Self {
        let outcome = Outcome::of(answer);
        Self { ok: outcome.ok, refusal: outcome.refusal, data: answer["data"].clone() }
    }
}

// ---------------------------------------------------------------- the Workshop uploads setting

/// The owner's two batch checks (0.156.0; their cards of 7 Dec 2026: "The last two should be available as settings. Second last
/// enabled by default, very last disabled by default"): leave out a mod whose installed copy differs from the repository (on), and
/// one with a test row for its version that has no verdict (off).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct BatchChecks {
    pub installed: bool,
    pub verdicts: bool,
}

const INSTALLED_KEY: &str = "batchInstalled";
const VERDICTS_KEY: &str = "batchVerdicts";

fn setting_file(data: &Path) -> Value {
    match prefs::read_json(&data.join(SETTING_FILE)) {
        Ok(Some(value)) => value,
        _ => json!({}),
    }
}

/// Whether the owner lets this program upload (default on: the agent's grade of the risk is moderate, so by the shared design rule
/// it starts on; `docs/publishing.md`).
pub fn uploads_on(data: &Path) -> bool {
    setting_file(data)[SETTING_KEY].as_bool().unwrap_or(true)
}

/// The batch checks as the owner chose them, or their defaults.
pub fn batch_checks(data: &Path) -> BatchChecks {
    let value = setting_file(data);
    BatchChecks {
        installed: value[INSTALLED_KEY].as_bool().unwrap_or(true),
        verdicts: value[VERDICTS_KEY].as_bool().unwrap_or(false),
    }
}

fn keep_settings(data: &Path, uploads: bool, checks: BatchChecks) -> Result<(), Failure> {
    prefs::write_json(
        &data.join(SETTING_FILE),
        &json!({"version": 1, SETTING_KEY: uploads, INSTALLED_KEY: checks.installed, VERDICTS_KEY: checks.verdicts}),
    )
}

/// Keeps the owner's choice, written whole with the batch checks as they are.
pub fn choose_uploads(data: &Path, on: bool) -> Result<bool, Failure> {
    keep_settings(data, on, batch_checks(data))?;
    Ok(uploads_on(data))
}

/// Keeps the owner's batch checks, written whole with the uploads setting as it is.
pub fn choose_batch_checks(data: &Path, checks: BatchChecks) -> Result<BatchChecks, Failure> {
    keep_settings(data, uploads_on(data), checks)?;
    Ok(batch_checks(data))
}

// ---------------------------------------------------------------- names

/// Whether a repository keeps a Workshop catalogue: only those are asked.
pub fn has_catalogue(root: &Path) -> bool {
    CATALOGUE.iter().fold(root.to_path_buf(), |path, part| path.join(part)).is_file()
}

/// A mod's catalogue name as the kit allows it (letters, digits, `_`, `.`, `-`, opening with a letter or digit).
pub fn mod_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= MAX_MOD_NAME
        && name.as_bytes()[0].is_ascii_alphanumeric()
        && name.bytes().all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b))
}

/// A Workshop item number: digits, no leading zero, at most 20.
pub fn item_number(text: &str) -> bool {
    !text.is_empty() && text.len() <= 20 && !text.starts_with('0') && text.bytes().all(|b| b.is_ascii_digit())
}

/// The game's repositories that keep a catalogue, each on this PC.
fn publishing_repositories(game: &str) -> Result<Vec<games::Repository>, Failure> {
    Ok(games::repositories_of(game)?.into_iter().filter(|r| r.path.is_dir() && has_catalogue(&r.path)).collect())
}

/// One repository of the game that keeps a catalogue, by name, refused in words otherwise.
fn repository(game: &str, name: &str) -> Result<PathBuf, Failure> {
    if !checks::plain_name(name) {
        return Err(Failure::refused("that is not a repository's name"));
    }
    let found = games::named_repository(game, name)?;
    if !has_catalogue(&found.path) {
        return Err(Failure::refused(format!("{name} keeps no Workshop catalogue (config/workshop-publishing.json)")));
    }
    Ok(found.path)
}

/// The repository and a mod its last reading named.
fn known_mod(game: &str, name: &str, mod_: &str) -> Result<PathBuf, Failure> {
    let root = repository(game, name)?;
    if !mod_name(mod_) {
        return Err(Failure::refused("that is not a mod's name"));
    }
    let known = KNOWN_MODS.lock().map(|known| known.contains(&(root.clone(), mod_.to_owned()))).unwrap_or(false);
    if !known {
        return Err(Failure::refused(format!(
            "{mod_} was not in the last reading of {name}: read the page again first"
        )));
    }
    Ok(root)
}

fn remember_mods(root: &Path, status: &Value) {
    let names: Vec<String> = status["mods"]
        .as_array()
        .map(|rows| rows.iter().filter_map(|row| row["mod"].as_str().map(str::to_owned)).collect())
        .unwrap_or_default();
    if let Ok(mut known) = KNOWN_MODS.lock() {
        known.retain(|(path, _)| path != root);
        known.extend(names.into_iter().filter(|n| mod_name(n)).map(|n| (root.to_path_buf(), n)));
    }
}

/// Every Workshop number a card names: its own item and each Required item.
pub fn items_named(show: &Value) -> Vec<String> {
    let own = show["itemId"].as_str().map(str::to_owned);
    let required = show["requiredItems"]
        .as_array()
        .map(|items| items.iter().filter_map(|i| i["itemId"].as_str().map(str::to_owned)).collect::<Vec<_>>())
        .unwrap_or_default();
    own.into_iter().chain(required).filter(|n| item_number(n)).collect()
}

// ---------------------------------------------------------------- arguments

fn base(root: &Path, report: &str) -> Args {
    Args::new(TOOL, report).root(root)
}

pub fn status_arguments(root: &Path) -> Vec<String> {
    base(root, "status").flag("--no-redact").json()
}

pub fn pending_arguments(root: &Path) -> Vec<String> {
    base(root, "pending").flag("--no-redact").json()
}

pub fn show_arguments(root: &Path, mod_: &str) -> Vec<String> {
    base(root, "show").extend([mod_.to_owned()]).flag("--no-redact").json()
}

/// `page MOD`, with `--check` or `--write` and the text on standard input when a text is given.
pub fn page_arguments(root: &Path, mod_: &str, mode: Option<&str>) -> Vec<String> {
    let arguments = base(root, "page").extend([mod_.to_owned()]);
    match mode {
        Some(flag) => arguments.flag(flag).flag("--stdin").json(),
        None => arguments.json(),
    }
}

/// The page's file as the kit's readings name it, sixteen hexadecimal characters (kit 1.340.0).
pub fn is_fingerprint(text: &str) -> bool {
    text.len() == 16 && text.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

/// The arguments that save a page's text; with `expect`, only while its file is the one that was read.
pub fn save_arguments(root: &Path, mod_: &str, expect: Option<&str>) -> Result<Vec<String>, Failure> {
    let mut arguments = page_arguments(root, mod_, Some("--write"));
    if let Some(fingerprint) = expect {
        if !is_fingerprint(fingerprint) {
            return Err(Failure::refused("that is not a page file's fingerprint"));
        }
        arguments.extend(["--expect".to_owned(), fingerprint.to_owned()]);
    }
    Ok(arguments)
}

pub fn notes_arguments(root: &Path, mod_: &str) -> Vec<String> {
    base(root, "notes").extend([mod_.to_owned()]).flag("--write").json()
}

pub fn prepare_arguments(root: &Path, mod_: &str, build: bool) -> Vec<String> {
    let arguments = base(root, "prepare").extend([mod_.to_owned()]);
    if build { arguments.flag("--build").json() } else { arguments.json() }
}

/// The kit's word for the owner having seen what holds a mod back, and said yes to a private upload all the same.
const PAST_HOLD: &str = "--acknowledge-hold";

/// How an upload is sent: the running Steam client, or SteamCMD in a window of its own (where the owner types the login).
pub fn sender_flags(via: &str) -> Result<Vec<String>, String> {
    match via {
        "steam" => Ok(vec!["--via".into(), "steam".into()]),
        "steamcmd" => Ok(vec!["--via".into(), "steamcmd".into(), "--new-console".into()]),
        _ => Err("send through the Steam client or SteamCMD".to_owned()),
    }
}

/// `upload MOD`: a new item (always private), an update keeping its visibility, or, after the owner's second yes, an update
/// that makes it public. `past_hold`: the window showed what holds the mod back, and the owner's yes was for going past it
/// (0.144.1). **The kit allows that only for a private upload**, and only past a hold or a mod not on Steam yet.
pub fn upload_arguments(
    root: &Path,
    mod_: &str,
    kind: &str,
    via: &str,
    past_hold: bool,
) -> Result<Vec<String>, String> {
    let arguments = base(root, "upload").extend([mod_.to_owned()]);
    let arguments = match kind {
        "create" => arguments.flag("--create"),
        "update" => arguments.flag("--update"),
        "public" => arguments.flag("--update").pair("--visibility", "public").flag("--confirm-public"),
        _ => return Err("that is not an upload this page offers".to_owned()),
    };
    let arguments = if past_hold && kind != "public" { arguments.flag(PAST_HOLD) } else { arguments };
    Ok(arguments.extend(sender_flags(via)?).flag("--no-redact").json())
}

/// `send-page MOD`: its Workshop page and pictures alone, at the version Steam has (0.227.0). `fingerprint` is the page the card
/// showed: the kit sends nothing when it is another by then. `past_hold`: the yes named what holds the mod back; the kit takes it
/// only for a private item.
pub fn send_page_arguments(
    root: &Path,
    mod_: &str,
    via: &str,
    fingerprint: &str,
    past_hold: bool,
) -> Result<Vec<String>, String> {
    if !is_fingerprint(fingerprint) {
        return Err("that is not a page's fingerprint: read the mod again".to_owned());
    }
    let arguments = base(root, "send-page").extend([mod_.to_owned()]).pair("--expect", fingerprint);
    let arguments = if past_hold { arguments.flag(PAST_HOLD) } else { arguments };
    Ok(arguments.extend(sender_flags(via)?).flag("--no-redact").json())
}

/// What a batch's plan and its run share: the mods (none: every mod with a version waiting), going public, the owner's checks, and
/// held mods taken privately, since the yes names every hold.
fn batch_base(root: &Path, report: &str, mods: &[String], public: bool, checks: BatchChecks) -> Args {
    let arguments = base(root, report).extend(mods.iter().cloned()).flag(PAST_HOLD);
    let arguments = if public { arguments.flag("--public") } else { arguments };
    arguments
        .flag(if checks.installed { "--check-installed" } else { "--no-check-installed" })
        .flag(if checks.verdicts { "--check-verdicts" } else { "--no-check-verdicts" })
}

pub fn batch_plan_arguments(root: &Path, mods: &[String], public: bool, checks: BatchChecks) -> Vec<String> {
    batch_base(root, "batch-plan", mods, public, checks).flag("--no-redact").json()
}

pub fn batch_run_arguments(
    root: &Path,
    mods: &[String],
    public: bool,
    checks: BatchChecks,
    via: &str,
    fingerprint: &str,
) -> Result<Vec<String>, String> {
    Ok(batch_base(root, "batch-run", mods, public, checks)
        .pair("--expect", fingerprint)
        .extend(sender_flags(via)?)
        .flag("--no-redact")
        .json())
}

/// `on-steam`: every item of the repository, asked through the running Steam client as its owner (`client`) or on Steam's public
/// pages.
pub fn on_steam_arguments(root: &Path, client: bool) -> Vec<String> {
    let arguments = base(root, "on-steam");
    if client { arguments.flag("--client").flag("--no-redact").json() } else { arguments.flag("--no-redact").json() }
}

/// `start-over MODS --apply`: forgets each mod's gone item, keeping a copy.
pub fn start_over_arguments(root: &Path, mods: &[String]) -> Vec<String> {
    base(root, "start-over").extend(mods.iter().cloned()).flag("--apply").flag("--no-redact").json()
}

/// The mods a client reading named gone from Steam: only an answer that came from the Steam client counts.
pub fn gone_in(reading: &Value) -> Vec<String> {
    if reading["via"].as_str() != Some("client") {
        return Vec::new();
    }
    reading["items"]
        .as_object()
        .map(|items| {
            items
                .iter()
                .filter(|(name, row)| mod_name(name) && row["state"].as_str() == Some("gone"))
                .map(|(name, _)| name.clone())
                .collect()
        })
        .unwrap_or_default()
}

pub fn pull_arguments(root: &Path) -> Vec<String> {
    base(root, "pull").flag("--visibility").flag("--changelog").flag("--write").json()
}

// ---------------------------------------------------------------- reading

/// Every repository of the game that keeps a catalogue: its status and what waits, or why it could not be read.
pub fn read(game: &str, data: &Path) -> Result<Value, Failure> {
    let mut repositories = Vec::new();
    for found in publishing_repositories(game)? {
        let entry =
            match (kit::run(TOOL, &status_arguments(&found.path)), kit::run(TOOL, &pending_arguments(&found.path))) {
                (Ok(status), Ok(pending)) => {
                    let outcome = Outcome::of(&status);
                    if outcome.ok {
                        remember_mods(&found.path, &status["data"]);
                        json!({"repository": found.name, "status": status["data"], "pending": pending["data"]})
                    } else {
                        json!({"repository": found.name, "failure": outcome.refusal.unwrap_or_default()})
                    }
                }
                (Err(failure), _) | (_, Err(failure)) => json!({"repository": found.name, "failure": failure.detail}),
            };
        repositories.push(entry);
    }
    Ok(json!({
        "repositories": repositories,
        "uploads": uploads_on(data),
        "steamBack": online::is_on(data, STEAM_KIND),
    }))
}

/// How many versions wait across the game's repositories, for Home's note: mods whose item has a newer version than the one sent.
pub fn waiting(game: &str) -> Result<Value, Failure> {
    let mut count = 0;
    let mut names = Vec::new();
    let mut pages = 0;
    for found in publishing_repositories(game)? {
        if let Ok(answer) = kit::run(TOOL, &pending_arguments(&found.path)) {
            for row in answer["data"]["mods"].as_array().map_or(&[][..], Vec::as_slice) {
                if row["needsUpload"].as_bool() == Some(true) {
                    count += 1;
                    names.push(row["mod"].as_str().unwrap_or_default().to_owned());
                } else if page_waits(row) {
                    pages += 1;
                }
            }
        }
    }
    Ok(json!({"waiting": count, "mods": names, "pages": pages}))
}

/// Whether a mod's page alone waits, on its `pending` row (kit 1.344.0; an older kit says nothing of it).
pub fn page_waits(row: &Value) -> bool {
    row["page"]["waiting"].as_bool() == Some(true)
}

/// One mod's card: the change note Steam would get, its tags and Required items, blockers and receipts.
pub fn show(game: &str, name: &str, mod_: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let answer = kit::run(TOOL, &show_arguments(&root, mod_))?;
    Outcome::required(&answer)?;
    crate::links::remember_items(items_named(&answer["data"]));
    Ok(answer["data"].clone())
}

/// A mod's Workshop page as text, with every problem the kit finds.
pub fn page(game: &str, name: &str, mod_: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    let answer = kit::run(TOOL, &page_arguments(&root, mod_, None))?;
    Outcome::required(&answer)?;
    remember_pictures(&root, mod_, &answer["data"]);
    let mut data = answer["data"].clone();
    data["files"] = json!(page_files(&root, &data));
    Ok(data)
}

/// The files that hold a page's text, for a note's may-change tick (0.225.0): the page, and the list its pictures' cards and bullets
/// come from, where the mod has one.
pub fn page_files(root: &Path, data: &Value) -> Vec<String> {
    let Some(page) = data["path"].as_str().filter(|path| checks::repository_file(path)) else { return Vec::new() };
    let mut files = vec![page.to_owned()];
    if let Some((folder, _)) = page.rsplit_once('/') {
        let cards = format!("{folder}/{CARDS_FILE}");
        if root.join(&cards).is_file() {
            files.push(cards);
        }
    }
    files
}

/// The files a page reading's pictures are served from (kit 1.233.0), each a plain path inside the repository; anything else the
/// kit could ever send is dropped here too.
pub fn pictures_named(data: &Value) -> Vec<String> {
    data["pictures"]
        .as_array()
        .map(|rows| {
            rows.iter()
                .filter_map(|row| row["path"].as_str())
                .filter(|path| {
                    !path.is_empty()
                        && !path.contains([':', '\\'])
                        && Path::new(path).components().all(|part| matches!(part, std::path::Component::Normal(_)))
                })
                .map(str::to_owned)
                .collect()
        })
        .unwrap_or_default()
}

fn remember_pictures(root: &Path, mod_: &str, data: &Value) {
    let named = pictures_named(data);
    if let Ok(mut known) = PAGE_PICTURES.lock() {
        known.retain(|(path, name, _)| !(path == root && name == mod_));
        known.extend(named.into_iter().map(|file| (root.to_path_buf(), mod_.to_owned(), file)));
    }
}

/// One picture of a mod's page, as bytes, for the preview (0.171.0). Only a file the mod's last page reading or check named, and
/// only while it is still inside the repository.
pub fn page_picture(game: &str, name: &str, mod_: &str, file: &str) -> Result<Vec<u8>, Failure> {
    let root = known_mod(game, name, mod_)?;
    let named = PAGE_PICTURES
        .lock()
        .map(|known| known.contains(&(root.clone(), mod_.to_owned(), file.to_owned())))
        .unwrap_or(false);
    if !named {
        return Err(Failure::refused("only a picture the page's last reading named can be shown"));
    }
    let unreadable = |problem: std::io::Error| Failure::refused(format!("{file}: {problem}"));
    let whole = root.join(file).canonicalize().map_err(unreadable)?;
    if !whole.starts_with(root.canonicalize().map_err(unreadable)?) {
        return Err(Failure::refused(format!("{file} is not inside the repository")));
    }
    if std::fs::metadata(&whole).map_err(unreadable)?.len() > MAX_PICTURE_BYTES {
        return Err(Failure::refused(format!("{file} is too large to show here")));
    }
    std::fs::read(&whole).map_err(unreadable)
}

fn sane_text(text: &str) -> Result<(), Failure> {
    if text.len() > MAX_TEXT_BYTES {
        return Err(Failure::refused("that text is far longer than a Workshop page"));
    }
    Ok(())
}

/// Checks a text without writing anything: its problems, size and budget.
pub fn check_page(game: &str, name: &str, mod_: &str, text: &str) -> Result<Value, Failure> {
    let root = known_mod(game, name, mod_)?;
    sane_text(text)?;
    let answer = kit::run_with_input(TOOL, &page_arguments(&root, mod_, Some("--check")), None, Some(text.as_bytes()))?;
    remember_pictures(&root, mod_, &answer["data"]);
    Ok(answer["data"].clone())
}

// ---------------------------------------------------------------- presses

/// Saves the page, on the owner's press: the kit refuses a text with problems and, with `expect` (0.225.0), a file that changed after
/// the text was read, so another's change is never written over.
pub fn save_page(game: &str, name: &str, mod_: &str, text: &str, expect: Option<&str>) -> Result<PressResult, Failure> {
    let root = known_mod(game, name, mod_)?;
    sane_text(text)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, "page").map_err(Failure::refused)?;
    let answer = kit::run_with_input(TOOL, &save_arguments(&root, mod_, expect)?, None, Some(text.as_bytes()))?;
    Ok(PressResult::of(&answer))
}

/// Writes the mod's release notes, then stages a checked candidate (offline), on the owner's press.
pub fn prepare(
    game: &str,
    name: &str,
    mod_: &str,
    build: bool,
    listener: Option<kit::Listener>,
) -> Result<PressResult, Failure> {
    let root = known_mod(game, name, mod_)?;
    let manifest = kit::read_manifest()?;
    kit::allowed_by_manifest(&manifest, TOOL, "notes").map_err(Failure::refused)?;
    kit::allowed_by_manifest(&manifest, TOOL, "prepare").map_err(Failure::refused)?;
    let notes = kit::run_hearing(TOOL, &notes_arguments(&root, mod_), listener)?;
    if !Outcome::of(&notes).ok {
        return Ok(PressResult::of(&notes));
    }
    Ok(PressResult::of(&kit::run_hearing(TOOL, &prepare_arguments(&root, mod_, build), listener)?))
}

/// The checks every upload passes before the kit sees it: the setting is on, and the manifest still calls it the owner's to press.
fn may_upload(data: &Path, report: &str) -> Result<(), Failure> {
    if !uploads_on(data) {
        return Err(Failure::refused("Workshop uploads are switched off in Settings"));
    }
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, report).map_err(Failure::refused)
}

/// Sends one mod's newest candidate, on the owner's press and their yes in the window. `kind` is create, update or public, and
/// `past_hold` says the yes was also for going past what holds the mod back.
#[allow(clippy::too_many_arguments)]
pub fn upload(
    game: &str,
    name: &str,
    mod_: &str,
    kind: &str,
    via: &str,
    past_hold: bool,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<PressResult, Failure> {
    let root = known_mod(game, name, mod_)?;
    let arguments = upload_arguments(&root, mod_, kind, via, past_hold).map_err(Failure::refused)?;
    may_upload(data, "upload")?;
    Ok(PressResult::of(&kit::run_hearing(TOOL, &arguments, listener)?))
}

/// Sends one mod's Workshop page and pictures alone, on the owner's press and their yes, while the setting is on (0.227.0).
#[allow(clippy::too_many_arguments)]
pub fn send_page(
    game: &str,
    name: &str,
    mod_: &str,
    via: &str,
    fingerprint: &str,
    past_hold: bool,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<PressResult, Failure> {
    let root = known_mod(game, name, mod_)?;
    let arguments = send_page_arguments(&root, mod_, via, fingerprint, past_hold).map_err(Failure::refused)?;
    may_upload(data, "send-page")?;
    Ok(PressResult::of(&kit::run_hearing(TOOL, &arguments, listener)?))
}

// ---------------------------------------------------------------- several at once

/// The repository and the batch's mods, each one its last reading named, none twice.
fn batch_mods(game: &str, name: &str, mods: &[String]) -> Result<PathBuf, Failure> {
    let root = repository(game, name)?;
    if mods.len() > 500 || mods.iter().collect::<BTreeSet<_>>().len() != mods.len() {
        return Err(Failure::refused("that is not a list of mods this page offers"));
    }
    for mod_ in mods {
        known_mod(game, name, mod_)?;
    }
    Ok(root)
}

/// The mods a plan chose, and its fingerprint.
pub fn shown_of(plan: &Value, public: bool) -> Option<ShownPlan> {
    let mods = plan["mods"]
        .as_array()?
        .iter()
        .filter(|row| row["chosen"].as_bool() == Some(true))
        .filter_map(|row| row["mod"].as_str().map(str::to_owned))
        .collect();
    let fingerprint = plan["fingerprint"].as_str().filter(|f| !f.is_empty() && f.len() <= 64)?.to_owned();
    Some(ShownPlan { mods, public, fingerprint })
}

/// A batch's plan for the mods the window ticked (`None`: every mod with a version waiting): what goes up, in which order, and why
/// any is left out. Only reads; the host keeps what it showed, for the yes.
pub fn batch_plan(
    game: &str,
    name: &str,
    mods: Option<Vec<String>>,
    public: bool,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<Value, Failure> {
    let mods = mods.unwrap_or_default();
    let root = batch_mods(game, name, &mods)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, "batch-plan").map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &batch_plan_arguments(&root, &mods, public, batch_checks(data)), listener)?;
    Outcome::required(&answer)?;
    let plan = answer["data"].clone();
    if let (Some(shown), Ok(mut plans)) = (shown_of(&plan, public), SHOWN_PLANS.lock()) {
        plans.insert(root, shown);
    }
    Ok(plan)
}

/// Whether a yes is for the plan shown: the same mods and the same choice of going public.
pub fn yes_is_for(shown: &ShownPlan, mods: &[String], public: bool) -> bool {
    shown.public == public && shown.mods == mods.iter().cloned().collect::<BTreeSet<_>>()
}

/// Sends the batch the owner said yes to, on their press, while the setting is on: only the plan this host last showed for the
/// repository, once, and only when a fresh reading gives the same plan.
#[allow(clippy::too_many_arguments)]
pub fn batch_run(
    game: &str,
    name: &str,
    mods: &[String],
    public: bool,
    via: &str,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<PressResult, Failure> {
    let root = batch_mods(game, name, mods)?;
    if mods.is_empty() {
        return Err(Failure::refused("choose at least one mod for the batch"));
    }
    sender_flags(via).map_err(Failure::refused)?;
    may_upload(data, "batch-run")?;
    let shown = SHOWN_PLANS.lock().ok().and_then(|mut plans| plans.remove(&root));
    let Some(shown) = shown.filter(|shown| yes_is_for(shown, mods, public)) else {
        return Err(Failure::refused("that yes is not for the plan shown: look at the plan again, then say yes"));
    };
    let checks = batch_checks(data);
    let fresh = kit::run(TOOL, &batch_plan_arguments(&root, mods, public, checks))?;
    Outcome::required(&fresh)?;
    if fresh["data"]["fingerprint"].as_str() != Some(shown.fingerprint.as_str()) {
        return Err(Failure::refused(
            "something changed since the plan was shown (a version, a blocker or a setting): nothing was sent. Look at the new plan",
        ));
    }
    let arguments =
        batch_run_arguments(&root, mods, public, checks, via, &shown.fingerprint).map_err(Failure::refused)?;
    Ok(PressResult::of(&kit::run_hearing(TOOL, &arguments, listener)?))
}

/// Reads each item back from Steam's public API and writes what it shows (visibility, Released dates), on the owner's press.
pub fn pull(game: &str, name: &str, data: &Path, listener: Option<kit::Listener>) -> Result<PressResult, Failure> {
    let root = repository(game, name)?;
    if !online::is_on(data, STEAM_KIND) {
        return Err(Failure::refused("Workshop pages is switched off under Settings, Going online"));
    }
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, "pull").map_err(Failure::refused)?;
    Ok(PressResult::of(&kit::run_hearing(TOOL, &pull_arguments(&root), listener)?))
}

/// Asks Steam whether each item of the repository is still there, on the owner's press and yes (0.159.0). `client`: through the
/// running Steam client, as its signed-in owner (Steam shows them playing the game meanwhile); else Steam's public pages, only while
/// the Workshop pages kind of going online is on. The mods a client answer names gone are remembered for Start over.
pub fn on_steam(
    game: &str,
    name: &str,
    client: bool,
    data: &Path,
    listener: Option<kit::Listener>,
) -> Result<PressResult, Failure> {
    let root = repository(game, name)?;
    if !client && !online::is_on(data, STEAM_KIND) {
        return Err(Failure::refused("Workshop pages is switched off under Settings, Going online"));
    }
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, "on-steam").map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &on_steam_arguments(&root, client), listener)?;
    let result = PressResult::of(&answer);
    if result.ok
        && let Ok(mut gone) = GONE_NAMED.lock()
    {
        if result.data["via"].as_str() == Some("client") {
            gone.retain(|(path, _)| path != &root);
        }
        gone.extend(gone_in(&result.data).into_iter().map(|m| (root.clone(), m)));
    }
    Ok(result)
}

/// Whether every mod is one the owner's own Steam client named gone for this repository in this run, each once.
fn named_gone(root: &Path, mods: &[String]) -> Result<(), Failure> {
    if mods.is_empty() || mods.len() > 500 || mods.iter().collect::<BTreeSet<_>>().len() != mods.len() {
        return Err(Failure::refused("choose the mods to start over"));
    }
    let named = GONE_NAMED.lock().map(|gone| gone.clone()).unwrap_or_default();
    match mods.iter().find(|m| !named.contains(&(root.to_path_buf(), (*m).clone()))) {
        Some(other) => Err(Failure::refused(format!(
            "{other} was not named gone by your Steam client in this run: check Steam as you first"
        ))),
        None => Ok(()),
    }
}

/// Starts the mods over, on the owner's press and yes: only mods the owner's own Steam client named gone in this run. Each is
/// forgotten once; the kit checks its own record again and keeps a copy of what it replaces.
pub fn start_over(game: &str, name: &str, mods: &[String]) -> Result<PressResult, Failure> {
    let root = repository(game, name)?;
    named_gone(&root, mods)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, "start-over").map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &start_over_arguments(&root, mods))?;
    if let Ok(mut gone) = GONE_NAMED.lock() {
        gone.retain(|(path, m)| !(path == &root && mods.contains(m)));
    }
    Ok(PressResult::of(&answer))
}

/// Where the kit writes each batch run's log (phobos-modkit 1.221.0, `batch.run_log`): `PHOBOS_BATCH_LOGS`, else
/// `%LOCALAPPDATA%` (or `XDG_DATA_HOME`)`/phobos-modkit/batch-runs`. Same order as the kit's.
pub fn batch_logs_folder(variable: impl Fn(&str) -> Option<String>) -> Option<PathBuf> {
    if let Some(named) = variable("PHOBOS_BATCH_LOGS").filter(|v| !v.is_empty()) {
        return Some(PathBuf::from(named));
    }
    let base = variable("LOCALAPPDATA").or_else(|| variable("XDG_DATA_HOME")).filter(|v| !v.is_empty())?;
    Some(PathBuf::from(base).join("phobos-modkit").join("batch-runs"))
}

/// Opens the batch logs folder on the owner's press (0.165.2), making it first when no run has written one yet.
pub fn open_batch_logs() -> Result<(), Failure> {
    let folder = batch_logs_folder(|name| std::env::var(name).ok())
        .ok_or_else(|| Failure::refused("this computer names no folder for local data"))?;
    std::fs::create_dir_all(&folder).map_err(|problem| Failure::refused(problem.to_string()))?;
    companion_core::process::open_address(&folder.to_string_lossy())
        .map_err(|problem| Failure::refused(problem.to_string()))
}

#[cfg(test)]
#[path = "tests/publish_page.rs"]
mod tests;
