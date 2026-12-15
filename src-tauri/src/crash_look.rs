//! After a crash (0.105.0; the owner's choice of 27 Nov 2026, "Home notices by itself"): Home says which programs crashed since the
//! person last looked, and, after Windows recorded an unexpected shutdown, looks once by itself for files the crash or power cut
//! damaged. Since 0.149.0 (phobos-modkit 1.193.0; the owner, 6 Dec 2026: "Yes, have Companion auto-run it after a cut") that look
//! is the kit's power-cut look: files left empty, wholly or partly of zero bytes, or PNGs cut short, in the repositories with their
//! worktrees, the games' own places, the Companion's data, the kit's cache and build folder and agents' notes, each saying what is
//! wrong and, for a file claimed on the claims board, which session was writing it.
//!
//! Both are the kit's game-free readings (phobos-modkit 1.138.0): `crash-dump --list`, which opens no dump, and `zeroed status`,
//! which asks Windows' log and the kit's record of the last look, each about a tenth of a second. The slow `zeroed check` (about
//! two minutes) runs only when a fresh `status` says one is due, reaching back the days that status names, so it runs once after
//! each crash and never otherwise. **Each runs only while the manifest calls it `reads`** (`kit::reads_only`), since nobody
//! pressed anything.
//!
//! **Put back** (0.123.0; the owner's answer on the Decisions page, "A Put back button, after a yes"): the kit's `zeroed restore
//! --apply`, only on the owner's press and their yes on Home, and only while the manifest calls it a write. It writes the last
//! commit's copy over each zero-filled file git keeps, inside the repositories; a change made since that commit was lost to the
//! crash already. Nothing else is touched.
//!
//! **A Workshop folder that has gone** (0.190.0; phobos-modkit 1.268.0): the same look names a game whose Steam Workshop folder,
//! or Steam's record of it, went after the cut, as Steam did with all of RimWorld's on 15 Dec 2026, with how its mods come back.
//! It only reads.
//!
//! **Restore from the safe copies** (0.191.0; the owner's answer on the Decisions page, 16 Dec 2026, "Yes: restore straight into the
//! Workshop folder, on my press and yes"): the kit's `safe-copies restore-workshop --game G --apply`, only on the owner's press and
//! their yes naming the game and its number of mods, only while the manifest calls it a write. The kit refuses while Steam runs,
//! never replaces a file that differs from the copy, and deletes nothing. **Never by itself.**

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit;
use serde::{Deserialize, Serialize};
use serde_json::Value;

const ZEROED: &str = "zeroed";
const STATUS: &str = "status";
const CHECK: &str = "check";
const RESTORE: &str = "restore";
const CRASH_DUMP: &str = "crash-dump";
const SAFE_COPIES: &str = "safe-copies";
const RESTORE_WORKSHOP: &str = "restore-workshop";
/// The newest dumps read; older ones were seen long ago.
const DUMPS_READ: &str = "20";
/// The furthest a look reaches back, whatever a status says (the kit's own limit too).
const MAX_DAYS: u64 = 30;
/// The fewest days a look reaches back (the kit's default).
const MIN_DAYS: u64 = 3;

/// One crash dump Windows kept, as the kit names it: never opened here.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Dump {
    pub file: String,
    pub program: String,
    pub time: String,
    pub size: u64,
}

/// What Home needs to know at once: the crash dumps kept, and whether a look for zero-filled files is due.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub last_shutdown: Option<String>,
    pub last_check: Option<String>,
    pub due: bool,
    pub days: u64,
    pub dumps: Vec<Dump>,
}

/// One file a crash left empty or filled with zeros, with what the kit says puts it right.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Zeroed {
    pub path: String,
    pub kind: String,
    #[serde(default)]
    pub repository: String,
    pub size: u64,
    pub advice: String,
    #[serde(default)]
    pub restorable: bool,
    /// What is wrong with it (phobos-modkit 1.193.0); empty from an older kit, whose look found only zero-filled files.
    #[serde(default)]
    pub what: String,
    /// The session that claimed it on the claims board, so was writing it at the cut (phobos-modkit 1.192.0).
    #[serde(default, rename = "claimedBy")]
    pub claimed_by: Option<String>,
}

/// A game whose Workshop folder, or Steam's record of it, went after the cut (phobos-modkit 1.268.0), in the kit's words.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkshopGone {
    pub game: String,
    #[serde(default)]
    pub app_id: u64,
    #[serde(default)]
    pub folder: String,
    /// The mods in the folder now; none when the folder is gone.
    #[serde(default)]
    pub items: Option<u64>,
    /// The mods Steam's record lists; none when the record is gone.
    #[serde(default)]
    pub steam_record: Option<u64>,
    /// The mods the safe copies hold of it, and when they were last copied.
    #[serde(default)]
    pub copied: u64,
    #[serde(default)]
    pub copied_at: Option<String>,
    /// Whether the safe copies can give them back.
    #[serde(default)]
    pub restorable: bool,
    /// What is wrong, and how they come back, each a sentence.
    #[serde(default)]
    pub problems: Vec<String>,
    #[serde(default)]
    pub recover: Vec<String>,
}

/// What a look found, and the shutdown it looked after.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Look {
    pub last_shutdown: Option<String>,
    pub days: u64,
    pub files: Vec<Zeroed>,
    /// Games whose Workshop went (0.190.0); empty from a kit before 1.268.0.
    pub workshop: Vec<WorkshopGone>,
}

/// The games whose Workshop went, from `zeroed check`'s data; one of the wrong shape is passed over.
pub fn workshop_of(data: &Value) -> Vec<WorkshopGone> {
    data["workshop"]
        .as_array()
        .map_or(&[][..], Vec::as_slice)
        .iter()
        .filter_map(|w| serde_json::from_value(w.clone()).ok())
        .collect()
}

/// What Put back did: the files written back, and the zero-filled files a fresh look still finds.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct PutBack {
    pub restored: Vec<String>,
    pub files: Vec<Zeroed>,
}

/// The status from `zeroed status`'s data and `crash-dump --list`'s; a dump of the wrong shape is passed over.
pub fn status_of(zeroed: &Value, dumps: &Value) -> Status {
    let text = |v: &Value| v.as_str().filter(|s| !s.is_empty()).map(str::to_owned);
    Status {
        last_shutdown: text(&zeroed["lastShutdown"]),
        last_check: text(&zeroed["lastCheck"]),
        due: zeroed["due"].as_bool() == Some(true),
        days: days_of(&zeroed["days"]),
        dumps: dumps["dumps"]
            .as_array()
            .map_or(&[][..], Vec::as_slice)
            .iter()
            .filter_map(|d| serde_json::from_value(d.clone()).ok())
            .collect(),
    }
}

/// The days a look reaches back, held to the kit's range whatever a status says.
pub fn days_of(value: &Value) -> u64 {
    value.as_u64().unwrap_or(MIN_DAYS).clamp(MIN_DAYS, MAX_DAYS)
}

/// The arguments for each reading: the program's own words only, nothing from the window.
pub fn status_arguments() -> Vec<String> {
    Args::new(ZEROED, STATUS).json()
}

pub fn dumps_arguments() -> Vec<String> {
    Args::command(CRASH_DUMP).flag("--list").pair("--top", DUMPS_READ).json()
}

pub fn look_arguments(days: u64) -> Vec<String> {
    Args::new(ZEROED, CHECK).pair("--days", &days.clamp(MIN_DAYS, MAX_DAYS).to_string()).json()
}

/// The arguments that put back every zero-filled file git keeps, reaching back as far as the look did.
pub fn put_back_arguments(days: u64) -> Vec<String> {
    Args::new(ZEROED, RESTORE).pair("--days", &days.clamp(MIN_DAYS, MAX_DAYS).to_string()).flag("--apply").json()
}

/// What restoring a game's Workshop mods did, from `safe-copies restore-workshop --apply`'s data.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct WorkshopBack {
    #[serde(default)]
    pub game: String,
    #[serde(default)]
    pub folder: String,
    /// Files copied back, files already there unchanged, and files that differ from the copy and were left as they are.
    #[serde(default)]
    pub restored: u64,
    #[serde(default)]
    pub same: u64,
    #[serde(default)]
    pub kept: u64,
    #[serde(default)]
    pub mods: u64,
}

/// A game's name as the kit's rows spell it: small letters, digits and dashes, so nothing else can reach the command line.
pub fn game_name_ok(game: &str) -> bool {
    !game.is_empty()
        && game.len() <= 64
        && game.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
        && !game.starts_with('-')
}

/// The arguments that restore one game's Workshop mods; the game's name is checked first.
pub fn restore_workshop_arguments(game: &str) -> Result<Vec<String>, Failure> {
    if !game_name_ok(game) {
        return Err(Failure::refused(format!("{game:?} is not a game's name")));
    }
    Ok(Args::new(SAFE_COPIES, RESTORE_WORKSHOP).pair("--game", game).flag("--apply").json())
}

/// Restores a game's Workshop mods from the safe copies, on the owner's press and yes (0.191.0): only while the manifest calls it a
/// write. The kit refuses while Steam runs, and says why.
pub fn restore_workshop(game: &str, listener: Option<kit::Listener>) -> Result<WorkshopBack, Failure> {
    let arguments = restore_workshop_arguments(game)?;
    let manifest = kit::read_manifest()?;
    kit::allowed_by_manifest(&manifest, SAFE_COPIES, RESTORE_WORKSHOP).map_err(Failure::refused)?;
    let answer = kit::run_hearing(SAFE_COPIES, &arguments, listener)?;
    kit::Outcome::required(&answer)?;
    serde_json::from_value(answer["data"].clone())
        .map_err(|e| Failure::refused(format!("the kit's answer did not read: {e}")))
}

/// The files written back and those still filled with zeros, from `zeroed restore --apply`'s data.
pub fn put_back_of(data: &Value) -> PutBack {
    PutBack {
        restored: data["restored"]
            .as_array()
            .map_or(&[][..], Vec::as_slice)
            .iter()
            .filter_map(|p| p.as_str())
            .map(str::to_owned)
            .collect(),
        files: data["files"]
            .as_array()
            .map_or(&[][..], Vec::as_slice)
            .iter()
            .filter_map(|f| serde_json::from_value::<Zeroed>(f.clone()).ok())
            .filter(|f| {
                !data["restored"].as_array().is_some_and(|r| r.iter().any(|p| p.as_str() == Some(f.path.as_str())))
            })
            .collect(),
    }
}

/// Puts back every zero-filled file git keeps, on the owner's press and yes (0.123.0): only while the manifest calls it a write.
pub fn put_back(days: u64, listener: Option<kit::Listener>) -> Result<PutBack, Failure> {
    let manifest = kit::read_manifest()?;
    kit::allowed_by_manifest(&manifest, ZEROED, RESTORE).map_err(Failure::refused)?;
    let answer = kit::run_hearing(ZEROED, &put_back_arguments(days), listener)?;
    kit::Outcome::required(&answer)?;
    Ok(put_back_of(&answer["data"]))
}

/// The crash dumps kept and whether a look is due: quick, read by Home at most every half hour.
pub fn status() -> Result<Status, Failure> {
    let manifest = kit::read_manifest()?;
    kit::reads_only(&manifest, ZEROED, STATUS).map_err(Failure::refused)?;
    kit::reads_only(&manifest, CRASH_DUMP, "").map_err(Failure::refused)?;
    let zeroed = kit::run(ZEROED, &status_arguments())?;
    let dumps = kit::run(CRASH_DUMP, &dumps_arguments())?;
    Ok(status_of(&zeroed["data"], &dumps["data"]))
}

/// Looks for files a crash left filled with zeros, by itself, only when a fresh status says one is due: refused otherwise.
pub fn look(listener: Option<kit::Listener>) -> Result<Look, Failure> {
    let manifest = kit::read_manifest()?;
    kit::reads_only(&manifest, ZEROED, STATUS).map_err(Failure::refused)?;
    kit::reads_only(&manifest, ZEROED, CHECK).map_err(Failure::refused)?;
    let now = kit::run(ZEROED, &status_arguments())?;
    if now["data"]["due"].as_bool() != Some(true) {
        return Err(Failure::refused("no look is due: nothing shut down unexpectedly since the last one".to_owned()));
    }
    let days = days_of(&now["data"]["days"]);
    let found = kit::run_hearing(ZEROED, &look_arguments(days), listener)?;
    let files = found["data"]["files"]
        .as_array()
        .map_or(&[][..], Vec::as_slice)
        .iter()
        .filter_map(|f| serde_json::from_value(f.clone()).ok())
        .collect();
    let workshop = workshop_of(&found["data"]);
    Ok(Look { last_shutdown: now["data"]["lastShutdown"].as_str().map(str::to_owned), days, files, workshop })
}

#[cfg(test)]
#[path = "tests/crash_look.rs"]
mod tests;
