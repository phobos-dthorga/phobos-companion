//! The copies the installer makes of this program's records before each install (0.249.0; the owner's cards of 1 Jan 2027, after 61 of
//! them had taken 11.45 GB). The installer only ever adds one (`windows/hooks.nsh`); the kit's `records` lists them, keeps their
//! repeated files once (`fold`) and thins them (`thin`).
//!
//! - **Folding runs by itself only once the person switched it on** ("A setting, off at first"), and lets a plain folder go only when
//!   every file of it reads back the same.
//! - **Thinning is asked for and typed, never by itself**: the window sends the plan it showed and the number the person typed, and
//!   the kit refuses when either is not the list's own, or when the newest copy does not read whole.
//! - **Whether the paid originals are on GitHub** is only read: the installer leaves them out of its copies.

use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};
use std::time::{Duration, Instant};

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit::{self, Outcome};
use companion_core::{games, prefs};
use serde::Serialize;
use serde_json::{Value, json};

const TOOL: &str = "records";
const LIST: &str = "installs";
const FOLD: &str = "fold";
const THIN: &str = "thin";
const ORIGINALS: &str = "originals";
const SETTING_FILE: &str = "install-copies.json";
const SETTING_KEY: &str = "foldByItself";
/// A plan's name, as the kit gives it.
const PLAN_LETTERS: usize = 16;
/// A copy that could not be folded is tried again after this long, not at every look (agent default).
const AGAIN: Duration = Duration::from_secs(6 * 60 * 60);

/// Folding and thinning never run at the same time. Holds when the last fold that left something behind ended.
static ONE: Mutex<Option<Instant>> = Mutex::new(None);

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Copies {
    /// Whether repeated files are kept once by itself.
    pub folds: bool,
    /// The kit's list: the copies, which thinning would take, and what that frees.
    pub list: Value,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Thinned {
    pub ok: bool,
    pub refusal: Option<String>,
    /// What went, what could not, and the room given back.
    pub done: Value,
}

pub fn list_arguments() -> Vec<String> {
    Args::new(TOOL, LIST).flag("--no-redact").json()
}

pub fn fold_arguments() -> Vec<String> {
    Args::new(TOOL, FOLD).flag("--apply").flag("--no-redact").json()
}

/// The arguments for thinning, or why what the window sent is not a plan.
pub fn thin_arguments(plan: &str, typed: u32) -> Result<Vec<String>, String> {
    if plan.len() != PLAN_LETTERS || !plan.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b)) {
        return Err("that is not a list of copies the tools gave".to_owned());
    }
    Ok(Args::new(TOOL, THIN).pair("--plan", plan).pair("--typed", &typed.to_string()).flag("--no-redact").json())
}

/// Whether repeated files are kept once by itself: off until switched on.
pub fn folds(data: &Path) -> bool {
    matches!(prefs::read_json(&data.join(SETTING_FILE)), Ok(Some(value)) if value[SETTING_KEY].as_bool() == Some(true))
}

/// Keeps the person's choice, written whole.
pub fn choose(data: &Path, on: bool) -> Result<bool, Failure> {
    prefs::write_json(&data.join(SETTING_FILE), &json!({ SETTING_KEY: on }))?;
    Ok(folds(data))
}

/// The copies there are, and the choice.
pub fn status(data: &Path) -> Result<Copies, Failure> {
    Ok(Copies { folds: folds(data), list: kit::run(TOOL, &list_arguments())?["data"]["installs"].clone() })
}

/// Deletes the copies the window listed, once their number was typed.
pub fn thin(plan: &str, typed: u32) -> Result<Thinned, Failure> {
    let arguments = thin_arguments(plan, typed).map_err(Failure::refused)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, THIN).map_err(Failure::refused)?;
    let _one = ONE.lock().unwrap_or_else(PoisonError::into_inner);
    let answer = kit::run(TOOL, &arguments)?;
    let outcome = Outcome::of(&answer);
    Ok(Thinned { ok: outcome.ok, refusal: outcome.refusal, done: answer["data"]["thin"].clone() })
}

/// How many of the paid pictures and sounds are on GitHub, and which are not, in every repository on the games list.
pub fn originals() -> Result<Value, Failure> {
    let roots: Vec<PathBuf> = games::every_repository()?.into_iter().map(|r| r.path).filter(|p| p.is_dir()).collect();
    let arguments = Args::new(TOOL, ORIGINALS).roots(roots.iter().map(PathBuf::as_path)).flag("--no-redact").json();
    Ok(kit::run(TOOL, &arguments)?["data"]["originals"].clone())
}

/// Whether a fold's answer left a plain folder as it was.
pub fn left_some(answer: &Value) -> bool {
    answer["data"]["fold"]["copies"].as_array().is_some_and(|all| all.iter().any(|c| c["folded"] != true))
}

/// One look by the timer, or just after the choice: folds the plain copies while the person's choice is on. Nothing it fails at
/// costs anything: the plain folder stays, and the panel shows that it is plain.
pub fn look(data: &Path) {
    if !folds(data) {
        return;
    }
    let mut left = ONE.lock().unwrap_or_else(PoisonError::into_inner);
    if left.is_some_and(|since| since.elapsed() < AGAIN) {
        return;
    }
    let plain = kit::run(TOOL, &list_arguments()).map(|a| a["data"]["installs"]["plain"].as_u64().unwrap_or(0));
    if !matches!(plain, Ok(n) if n > 0) {
        return;
    }
    let done = kit::read_manifest()
        .and_then(|manifest| kit::allowed_by_manifest(&manifest, TOOL, FOLD).map_err(Failure::refused))
        .and_then(|()| kit::run(TOOL, &fold_arguments()));
    *left = if done.as_ref().map_or(true, left_some) { Some(Instant::now()) } else { None };
}

/// Looks at once, on a thread of its own: after the choice is switched on, without waiting for the timer.
pub fn look_soon(data: PathBuf) {
    *ONE.lock().unwrap_or_else(PoisonError::into_inner) = None;
    std::thread::spawn(move || look(&data));
}

#[cfg(test)]
#[path = "tests/install_copies.rs"]
mod tests;
