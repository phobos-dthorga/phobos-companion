//! Kept answers and reading ahead (0.116.0; the owner's speed round of 28 Nov 2026, by card: "Remember answers", "Old at once,
//! then fresh" and "Yes, one at a time"). The slow page readings keep their last answer here, one small file each, so a page
//! shows it at once while it reads again; the window locks every button that changes something until the fresh answer lands.
//! Reading ahead is the window asking those readings by itself, as many at once as chosen (0.158.0) and behind anything the
//! person asks, while its setting is on (it starts on: it only reads). Nothing here is a record: the kit's `records` leaves the
//! folder out (1.147.2).
//!
//! **Since 0.213.0** (phobos-rimworld's slice sp-s3.5, SP18) each is kept with the kit that made it, its layout number and how long it
//! took, and the steady ones are held in memory too (`STEADY`).

use crate::changed_look::{self, Part};
use companion_core::failure::{Failure, FailureCode};
use companion_core::prefs;
use companion_core::time;
use companion_core::{changed, checks, kit, lanes};
use serde::Serialize;
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::LazyLock;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;

pub const FOLDER: &str = "answers";
const FORMAT: u64 = 2;
/// Which readings are kept, and each answer's layout number (0.213.0). One file, so the window's types are held to it too.
const LAYOUTS: &str = include_str!("../../config/kept-answers.json");
/// A page shows its last answer at once only where its reading usually takes longer than this (0.213.0; the owner's card
/// sp-kept-which-pages, 23 Dec 2026: "Every page that usually takes over a second"): a quick page would only flash the old one.
const SLOW_MS: u64 = 1_000;
/// How many of a reading's last times say what is usual.
const TIMES_KEPT: usize = 5;
const MAX_KEY_PARTS: usize = 3;
const SETTING_FILE: &str = "reading-ahead.json";
const SETTING_KEY: &str = "readAhead";
const AT_ONCE_KEY: &str = "atOnce";

static NEXT: AtomicUsize = AtomicUsize::new(0);

/// Readings held in memory while the program runs and answered from there when a look says nothing changed (0.213.0,
/// `companion_core::held_answers`), each with the parts it reads. **Only what those parts show whole**: never one that says whether a
/// program runs (the installed mods), goes online, or reads what no look sees (the timeline, the game's notes).
pub const STEADY: [(&str, &[Part]); 7] = [
    ("changes_list", &[Part::Repositories]),
    ("code_guards", &[Part::Repositories]),
    ("code_repeats", &[Part::Repositories]),
    ("connections_summary", &[Part::Repositories]),
    ("makeup", &[Part::Repositories, Part::Installed]),
    ("test_code", &[Part::Repositories]),
    ("texts_list", &[Part::Repositories]),
];

/// Where a reading's answer says what is missing from it (0.228.0; kit 1.342.3): the assemblies its tool could not read. **Such an
/// answer is never kept**, on the disk or in memory: the tool tries again after a minute, though nothing a look sees has changed. Only
/// a reading whose limits mean that is here (a log's `limits` say what logs never hold, and stay).
const MISSING: [(&str, &str); 2] = [("connections_summary", "/data/limits"), ("mod_list_check", "/limits")];

static LAYOUT_OF: LazyLock<BTreeMap<String, u64>> = LazyLock::new(|| {
    let read: Value = serde_json::from_str(LAYOUTS).unwrap_or_default();
    let readings = read["readings"].as_object().into_iter().flatten();
    readings.filter_map(|(command, one)| Some((command.clone(), one["layout"].as_u64()?))).collect()
});

/// A kept answer: when it was read, and the answer as the command gave it.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Kept {
    pub at: String,
    pub answer: Value,
    /// Another version of the tool kit made it (0.213.0). It is still shown, as its layout is the same (the owner's card
    /// sp-kept-old-kit).
    pub older_kit: bool,
    /// The reading usually takes long enough for a page to show this meanwhile.
    pub slow: bool,
}

/// What everything a steady reading depends on looks like now, or None for a reading that is never held in memory, or when some part
/// can't be told. The day is in it: what a repository was made of "in the last 90 days" moves on by itself.
pub fn print(data: &Path, command: &str, game: Option<&str>) -> Option<String> {
    let (_, parts) = STEADY.iter().find(|(name, _)| *name == command)?;
    let kit = kit::made_by()?;
    let look = changed_look::look(data, game, parts).ok()?;
    let seen: Vec<&String> = look.values().map(Option::as_ref).collect::<Option<_>>()?;
    let day = time::now_utc().chars().take(10).collect::<String>();
    Some(changed::print((kit, seen, changed::own(data), day)))
}

/// Whether something is missing from this answer that its tool may find when asked again.
pub fn lacks(command: &str, answer: &Value) -> bool {
    let place = MISSING.iter().find(|(name, _)| *name == command).map(|(_, place)| *place);
    place.and_then(|place| answer.pointer(place)?.as_array()).is_some_and(|limits| !limits.is_empty())
}

/// Where a reading's answer is kept: one file per command and key (the game, and the repository or a variant where it has one).
pub fn file(data: &Path, command: &str, key: &[String]) -> Result<PathBuf, Failure> {
    if !LAYOUT_OF.contains_key(command) {
        return Err(Failure::refused(format!("{command} is not a reading whose answer is kept")));
    }
    if key.is_empty() || key.len() > MAX_KEY_PARTS || !key.iter().all(|part| checks::plain_name(part)) {
        return Err(Failure::refused("a kept answer is named by plain names only"));
    }
    Ok(data.join(FOLDER).join(command).join(format!("{}.json", key.join("--"))))
}

/// Keeps an answer and how long it took, written whole beside its file and moved over it, so a reader never sees half of one. Returns
/// how much text it is.
pub fn keep(data: &Path, command: &str, key: &[String], answer: &Value, took: Duration) -> Result<usize, Failure> {
    let path = file(data, command, key)?;
    let failed =
        |problem: std::io::Error| Failure::new(FailureCode::WriteFailed, format!("{}: {problem}", path.display()));
    if let Some(folder) = path.parent() {
        fs::create_dir_all(folder).map_err(failed)?;
    }
    let mut times = prefs::read_json(&path).ok().flatten().map(|before| times_in(&before)).unwrap_or_default();
    times.push(u64::try_from(took.as_millis()).unwrap_or(u64::MAX));
    times.drain(..times.len().saturating_sub(TIMES_KEPT));
    let kept = json!({
        "format": FORMAT,
        "layout": LAYOUT_OF.get(command),
        "kit": kit::made_by(),
        "tookMs": times,
        "at": time::now_utc(),
        "answer": answer,
    });
    let bytes =
        serde_json::to_vec(&kept).map_err(|problem| Failure::new(FailureCode::WriteFailed, problem.to_string()))?;
    let temporary = path.with_extension(format!("{}-{}.tmp", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    fs::write(&temporary, &bytes).map_err(failed)?;
    fs::rename(&temporary, &path).map_err(|problem| {
        let _ = fs::remove_file(&temporary);
        failed(problem)
    })?;
    Ok(bytes.len())
}

fn times_in(kept: &Value) -> Vec<u64> {
    kept["tookMs"].as_array().into_iter().flatten().filter_map(Value::as_u64).collect()
}

/// Whether the middle one of these times is long enough to show an old answer meanwhile.
fn usually_slow(mut times: Vec<u64>) -> bool {
    times.sort_unstable();
    times.get(times.len() / 2).is_some_and(|&middle| middle > SLOW_MS)
}

/// The kept answer for a reading, or None when there is none, it cannot be read, or this version of the program lays it out
/// differently (it is only ever a head start).
pub fn read(data: &Path, command: &str, key: &[String]) -> Result<Option<Kept>, Failure> {
    let path = file(data, command, key)?;
    let Ok(Some(mut value)) = prefs::read_json(&path) else { return Ok(None) };
    if value["format"].as_u64() != Some(FORMAT) || value["layout"].as_u64() != LAYOUT_OF.get(command).copied() {
        return Ok(None);
    }
    let Some(at) = value["at"].as_str().map(str::to_owned) else { return Ok(None) };
    let older_kit = value["kit"].as_str() != kit::made_by().as_deref();
    let slow = usually_slow(times_in(&value));
    Ok(value.get_mut("answer").map(Value::take).map(|answer| Kept { at, answer, older_kit, slow }))
}

/// Whether the window reads the slow pages ahead (default on: it only reads, so by the shared design rule it starts on).
pub fn reading_ahead_on(data: &Path) -> bool {
    match prefs::read_json(&data.join(SETTING_FILE)) {
        Ok(Some(value)) => value[SETTING_KEY].as_bool().unwrap_or(true),
        _ => true,
    }
}

/// Keeps the person's choice, written whole.
pub fn choose_reading_ahead(data: &Path, on: bool) -> Result<bool, Failure> {
    write_setting(data, on, ahead_at_once(data))?;
    Ok(reading_ahead_on(data))
}

/// How many readings ahead run at once (0.158.0; the owner's card of 7 Dec 2026, "As a setting"): 1, 2 or 3, starting at 2.
pub fn ahead_at_once(data: &Path) -> usize {
    let kept = match prefs::read_json(&data.join(SETTING_FILE)) {
        Ok(Some(value)) => value[AT_ONCE_KEY].as_u64(),
        _ => None,
    };
    kept.and_then(|n| usize::try_from(n).ok())
        .filter(|n| lanes::AHEAD_CHOICES.contains(n))
        .unwrap_or(lanes::AHEAD_AT_ONCE)
}

/// Keeps the person's choice of how many at once, one of the choices offered, written whole beside the other setting.
pub fn choose_ahead_at_once(data: &Path, at_once: usize) -> Result<usize, Failure> {
    if !lanes::AHEAD_CHOICES.contains(&at_once) {
        return Err(Failure::refused("readings ahead run 1, 2 or 3 at once"));
    }
    write_setting(data, reading_ahead_on(data), at_once)?;
    Ok(ahead_at_once(data))
}

fn write_setting(data: &Path, on: bool, at_once: usize) -> Result<(), Failure> {
    prefs::write_json(&data.join(SETTING_FILE), &json!({"version": 1, SETTING_KEY: on, AT_ONCE_KEY: at_once}))
}

/// How many pages may stay in memory after they are left (0.210.0; the owner's choices of 22 Dec 2026: 0, 1, 3 or 5, starting at 1).
pub const PAGES_CHOICES: [usize; 4] = [0, 1, 3, 5];
pub const PAGES_DEFAULT: usize = 1;
const PAGES_FILE: &str = "pages-kept.json";
const PAGES_KEY: &str = "pages";

/// How many pages the window keeps in memory.
pub fn pages_kept(data: &Path) -> usize {
    let kept = match prefs::read_json(&data.join(PAGES_FILE)) {
        Ok(Some(value)) => value[PAGES_KEY].as_u64(),
        _ => None,
    };
    kept.and_then(|n| usize::try_from(n).ok()).filter(|n| PAGES_CHOICES.contains(n)).unwrap_or(PAGES_DEFAULT)
}

/// Keeps the person's choice, one of those offered, written whole.
pub fn choose_pages_kept(data: &Path, pages: usize) -> Result<usize, Failure> {
    if !PAGES_CHOICES.contains(&pages) {
        return Err(Failure::refused("0, 1, 3 or 5 pages are kept in memory"));
    }
    prefs::write_json(&data.join(PAGES_FILE), &json!({"version": 1, PAGES_KEY: pages}))?;
    Ok(pages_kept(data))
}

/// A reading asked ahead is refused while the setting is off: the window never asks one then, and the host holds it to that.
pub fn allowed_ahead(data: &Path, ahead: bool) -> Result<(), Failure> {
    if ahead && !reading_ahead_on(data) {
        return Err(Failure::refused("reading ahead is switched off in Settings"));
    }
    Ok(())
}

#[cfg(test)]
#[path = "tests/kept_answers.rs"]
mod tests;
