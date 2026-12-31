//! The Drive space page (0.247.0; the owner's go and cards of 31 Dec 2026, `docs/design-record.md`, "Drive space"): how full each
//! drive is, what fills it, level by level, and what changed, from the kit's `drive-space` (phobos-modkit 1.385.0). **It only reads.**
//! Nothing here deletes, moves or renames, and every report runs only while the manifest calls it `reads`: what may go stays with Clean up
//! and the person.
//!
//! - **A folder comes from the window as text**, so it goes in one argument with its option, and the kit answers only from what its last
//!   look kept. **The drive is named by its own id**, and the host puts in the root the kit gave for it.
//! - **Show in folder** opens the file manager only at a thing an answer named in this run of the program.
//! - **A drive looked at once is looked at again a day later, by itself** (the owner's card, "Also once a day by itself"), while the program
//!   runs, in the lane that never holds up a page. A drive nobody looked at is never read by itself.

use crate::pictures;
use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit;
use companion_core::lanes::{self, Lane};
use companion_core::time;
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};
use std::time::{Duration, Instant};

const TOOL: &str = "drive-space";
const DRIVES: &str = "drives";
const LOOK: &str = "look";
const OPEN: &str = "open";
/// How many rows of a level the window is given (agent default): the rest is one line with its sum.
const ROWS: &str = "60";
/// The longest folder name taken from the window: longer than any path Windows or Linux gives.
const LONGEST: usize = 32_767;

/// How old a drive's last look may be before the program looks by itself.
pub const EVERY_HOURS: u32 = 24;
/// How often it is asked whether one is due.
pub const ASK_EVERY: Duration = Duration::from_secs(30 * 60);
/// The first time waits this long after the start, so neither the start nor the first page shares the disk with a look.
pub const FIRST: Duration = Duration::from_secs(10 * 60);
/// A look that failed is not tried again before this.
pub const AFTER_A_FAILURE: Duration = Duration::from_secs(6 * 60 * 60);

/// Each drive's root by its id, as the kit last gave them.
static ROOTS: Mutex<BTreeMap<String, String>> = Mutex::new(BTreeMap::new());
/// Everything an answer named in this run: all that Show in folder opens the file manager at.
static NAMED: Mutex<BTreeSet<PathBuf>> = Mutex::new(BTreeSet::new());

pub fn drives_arguments() -> Vec<String> {
    Args::new(TOOL, DRIVES).flag("--no-redact").json()
}

pub fn look_arguments(root: &str, if_older_than: Option<u32>) -> Vec<String> {
    let mut arguments = Args::new(TOOL, LOOK).pair("--top", ROWS);
    if let Some(hours) = if_older_than {
        arguments = arguments.pair("--if-older-than", &hours.to_string());
    }
    arguments.flag("--no-redact").flag("--json").extend(["--".to_owned(), root.to_owned()]).done()
}

pub fn open_arguments(root: &str, at: &str) -> Vec<String> {
    let mut arguments = Args::new(TOOL, OPEN).pair("--top", ROWS);
    if !at.is_empty() {
        arguments = arguments.given("--at", at);
    }
    arguments.flag("--no-redact").flag("--json").extend(["--".to_owned(), root.to_owned()]).done()
}

/// Whether the window's text can be a folder on a drive. The kit answers only for one its last look kept.
pub fn well_formed_folder(at: &str) -> bool {
    at.len() <= LONGEST && !at.chars().any(char::is_control)
}

/// Each drive's root by its id.
pub fn roots_in(drives: &Value) -> BTreeMap<String, String> {
    let drives = drives.as_array().map_or(&[][..], Vec::as_slice);
    drives.iter().filter_map(|one| Some((one["id"].as_str()?.to_owned(), one["root"].as_str()?.to_owned()))).collect()
}

/// Every path an answer names, but the drive's own root and the folders above.
pub fn paths_in(data: &Value) -> Vec<PathBuf> {
    [&data["level"]["items"], &data["largest"], &data["changed"]["items"], &data["unread"]]
        .into_iter()
        .flat_map(|list| list.as_array().map_or(&[][..], Vec::as_slice))
        .filter_map(|one| one["path"].as_str())
        .map(PathBuf::from)
        .collect()
}

fn only_reads(report: &str) -> Result<(), Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, report).map_err(Failure::refused)
}

/// Every drive of this PC: its room, what is free, whether it is getting full, and when it was last looked at. Quick, and always fresh.
pub fn drives() -> Result<Value, Failure> {
    only_reads(DRIVES)?;
    let data = kit::run(TOOL, &drives_arguments())?["data"].clone();
    *ROOTS.lock().unwrap_or_else(PoisonError::into_inner) = roots_in(&data["drives"]);
    Ok(data)
}

/// The root of the drive with this id. One not known yet is asked for once: the page may be opened by an address before any list was read.
fn root_of(drive: &str) -> Result<String, Failure> {
    let known = || ROOTS.lock().unwrap_or_else(PoisonError::into_inner).get(drive).cloned();
    if let Some(root) = known() {
        return Ok(root);
    }
    drives()?;
    known().ok_or_else(|| Failure::refused("that drive is not here now"))
}

fn answered(answer: &Value) -> Value {
    let data = answer["data"].clone();
    NAMED.lock().unwrap_or_else(PoisonError::into_inner).extend(paths_in(&data));
    data
}

/// Reads a whole drive now, on the person's press, and gives its first level. Ten seconds for a million files on a fast drive.
pub fn look(drive: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    only_reads(LOOK)?;
    Ok(answered(&kit::run_hearing(TOOL, &look_arguments(&root_of(drive)?, None), listener)?))
}

/// One folder's level from the last look, or the drive's top with what fills it, the largest files and what changed.
pub fn open(drive: &str, at: &str) -> Result<Value, Failure> {
    if !well_formed_folder(at) {
        return Err(Failure::refused("that is not a folder's name"));
    }
    only_reads(OPEN)?;
    Ok(answered(&kit::run(TOOL, &open_arguments(&root_of(drive)?, at))?))
}

/// Opens the file manager at a file or folder that an answer named.
pub fn show(path: &str) -> Result<(), Failure> {
    let path = Path::new(path);
    if !NAMED.lock().unwrap_or_else(PoisonError::into_inner).contains(path) {
        return Err(Failure::refused("only a file or folder this page listed can be shown"));
    }
    if !path.exists() {
        return Err(Failure::refused("it is not there any more: it went, or moved, since the last look"));
    }
    pictures::select_in_file_manager(path)
}

// ---------------------------------------------------------------- once a day, by itself

/// The drives that were looked at once, longest ago first, and not in the last day.
pub fn due(drives: &Value, now: u64) -> Vec<String> {
    let every = u64::from(EVERY_HOURS) * 60 * 60;
    let mut due: Vec<(u64, String)> = drives
        .as_array()
        .map_or(&[][..], Vec::as_slice)
        .iter()
        .filter_map(|one| Some((one["lastLook"].as_u64()?, one["root"].as_str()?.to_owned())))
        .filter(|(at, _)| now.saturating_sub(*at) >= every)
        .collect();
    due.sort();
    due.into_iter().map(|(_, root)| root).collect()
}

/// Whether a drive may be tried now: it did not fail a short while ago.
pub fn may_try(failed: &BTreeMap<String, Instant>, root: &str, now: Instant) -> bool {
    failed.get(root).is_none_or(|at| now.duration_since(*at) >= AFTER_A_FAILURE)
}

/// Looks again at each drive whose last look is a day old. The kit is told so too: one the person looked at meanwhile is left alone.
fn look_where_due(failed: &mut BTreeMap<String, Instant>) {
    let Ok(answer) = lanes::whole(Lane::Background, drives) else { return };
    for root in due(&answer["drives"], time::now_unix()) {
        if !may_try(failed, &root, Instant::now()) {
            continue;
        }
        let looked = only_reads(LOOK).and_then(|()| {
            lanes::whole(Lane::Background, || kit::run(TOOL, &look_arguments(&root, Some(EVERY_HOURS))))
        });
        match looked {
            Ok(_) => failed.remove(&root),
            Err(_) => failed.insert(root, Instant::now()),
        };
    }
}

/// Starts the daily look on a thread of its own, for as long as the program runs.
pub fn start() {
    std::thread::spawn(|| {
        let mut failed = BTreeMap::new();
        std::thread::sleep(FIRST);
        loop {
            look_where_due(&mut failed);
            std::thread::sleep(ASK_EVERY);
        }
    });
}

#[cfg(test)]
#[path = "tests/drive_space_page.rs"]
mod tests;
