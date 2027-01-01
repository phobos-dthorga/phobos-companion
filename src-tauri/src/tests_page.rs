//! The Tests page: each repository's in-game test list, what the game has seen working, and the owner's verdicts.
//!
//! Reading runs the kit's `test-pass report`, which only reads. Recording is the only writing this program does: the owner's
//! verdict on a row, and since 0.9.0 their decision on a note no row names ("make a row" or "no row needed"), each a line appended
//! to a file in its own data folder, one per repository (`test-verdicts/<repository>.jsonl` and
//! `test-key-decisions/<repository>.jsonl`). The kit's `test-pass` reads both; `apply` later writes verdicts into the test list
//! when an agent session or the owner runs it. Nothing here touches a game, a save or a repository.
//!
//! A verdict keeps the versions installed when it was given (0.145.0, `docs/joined-statements.md`), by each product's fixed ID, so
//! a later page can say whether a pass was given on the version you have now.

use companion_core::args::Args;
use companion_core::checks;
use companion_core::failure::{Failure, FailureCode};
use companion_core::games::{self, Repository};
use companion_core::kit;
use serde::Serialize;
use serde_json::{Map, Value};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

const TOOL: &str = "test-pass";
const PRODUCTS_TOOL: &str = "products";
const EVIDENCE_MAP: [&str; 2] = ["config", "test-evidence.json"];
const VERDICTS_FOLDER: &str = "test-verdicts";
const DECISIONS_FOLDER: &str = "test-key-decisions";
const LINE_FORMAT: u32 = 1;
const CLEARED: &str = "cleared";
const TAKEN_BACK: &str = "taken-back";
const VERDICTS: [&str; 4] = ["passed", "failed", TAKEN_BACK, CLEARED];
/// How a row of the spot check was accepted, kept beside the owner's yes or no on it (kit 1.334.0).
const SPOT_WAYS: [&str; 2] = ["proof", "often"];
const DECISIONS: [&str; 3] = ["make-row", "no-row", CLEARED];
const MAX_ROW_ID: usize = 16;
const MAX_KEY: usize = 160;
const MAX_NOTE: usize = 300;
const MAX_ROWS: &str = "5000";

/// One verdict at a time: reading the versions takes a moment, and a Take it back pressed in it must be written after the verdict.
static RECORDING: Mutex<()> = Mutex::new(());

/// One repository's test list, as the kit reads it.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct TestList {
    pub repository: String,
    pub title: String,
    pub rows: Value,
    /// The rows still waiting for the owner's word, by product and version (kit 1.394.0); null from an older kit.
    pub waiting: Value,
    /// Notes no row names, with the owner's decision on each (kit 1.19.0).
    pub unrowed: Value,
    /// Notes that came without the one that should come before them on the same thing (kit 1.19.0).
    pub order_problems: Value,
    /// This week's few accepted rows for the owner to look at, and whether the weaker way has stopped (kit 1.334.0); null from an
    /// older kit.
    pub spot_check: Value,
    /// Errors of the mods' own that fit no row (kit 1.315.0).
    pub own_errors: Value,
    pub command_line: String,
}

/// A verdict as recorded.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Recorded {
    pub row: String,
    pub verdict: String,
    pub time: String,
}

/// A decision on a note no row names, as recorded.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct RecordedDecision {
    pub key: String,
    pub decision: String,
    pub time: String,
}

/// The repositories of one game that keep a test list.
fn with_test_lists(game: &str) -> Result<Vec<Repository>, Failure> {
    Ok(games::repositories_of(game)?.into_iter().filter(|r| has_test_list(&r.path)).collect())
}

fn has_test_list(path: &Path) -> bool {
    path.join(EVIDENCE_MAP[0]).join(EVIDENCE_MAP[1]).is_file()
}

/// The verdicts file for a repository, in this program's own data folder.
pub fn verdicts_file(data: &Path, repository: &str) -> PathBuf {
    data.join(VERDICTS_FOLDER).join(format!("{repository}.jsonl"))
}

/// The decisions file for a repository, beside its verdicts.
pub fn decisions_file(data: &Path, repository: &str) -> PathBuf {
    data.join(DECISIONS_FOLDER).join(format!("{repository}.jsonl"))
}

/// Every test list of one game.
pub fn read(game: &str, data: &Path) -> Result<Vec<TestList>, Failure> {
    let mut lists = Vec::new();
    for repository in with_test_lists(game)? {
        let arguments = Args::new(TOOL, "report")
            .root(&repository.path)
            .path("--verdicts", &verdicts_file(data, &repository.name))
            .path("--decisions", &decisions_file(data, &repository.name))
            .flag("--all")
            .pair("--top", MAX_ROWS)
            .json();
        let answer = kit::run(TOOL, &arguments)?;
        lists.push(TestList {
            title: answer["report"]["title"].as_str().unwrap_or_default().to_owned(),
            rows: answer["data"]["rows"].clone(),
            waiting: answer["data"]["waiting"].clone(),
            unrowed: list_or_empty(&answer["data"]["unrowed"]),
            order_problems: list_or_empty(&answer["data"]["order_problems"]),
            spot_check: answer["data"]["spot_check"].clone(),
            own_errors: list_or_empty(&answer["data"]["own_errors"]),
            command_line: format!("python scripts/test-pass.py report   (in {})", repository.name),
            repository: repository.name,
        });
    }
    Ok(lists)
}

/// A list from the kit, or an empty one from a kit too old to send it.
/// The arguments that ask where a repository's code notes each test row's keys (kit 1.36.0).
pub fn code_arguments(root: &Path) -> Vec<String> {
    Args::new(TOOL, "code").root(root).json()
}

/// Where the code notes each row's keys, in which method, function or type, for one repository that keeps a test list: the
/// kit's `test-pass code`, which only reads (cross-links L3). Its `places` join a row to its code and a method to its rows.
pub fn code(game: &str, repository: &str, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    let found = games::named_repository(game, repository)?;
    if !has_test_list(&found.path) {
        return Err(Failure::refused(format!("{repository} keeps no test list")));
    }
    let answer = kit::run_hearing(TOOL, &code_arguments(&found.path), listener)?;
    Ok(answer["data"].clone())
}

fn list_or_empty(value: &Value) -> Value {
    if value.is_array() { value.clone() } else { Value::Array(Vec::new()) }
}

/// Records one verdict, after checking the repository keeps a test list and the verdict is one the kit reads. `spot` is how the row
/// was accepted, when the verdict is the owner's answer in the spot check.
pub fn record(
    game: &str,
    repository: &str,
    row: &str,
    (verdict, spot): (&str, Option<&str>),
    note: &str,
    data: &Path,
) -> Result<Recorded, Failure> {
    let time = now_utc();
    let _one_at_a_time = RECORDING.lock().unwrap_or_else(PoisonError::into_inner);
    let root = listed(game, repository)?.path;
    let versions = if verdict == CLEARED { Map::new() } else { installed_versions(&root) };
    let line = verdict_line(row, verdict, note, &time, versions).and_then(|line| with_spot(line, verdict, spot));
    write_line(line, &verdicts_file(data, repository))?;
    Ok(Recorded { row: row.to_owned(), verdict: verdict.to_owned(), time })
}

/// The arguments that ask which version of each of a repository's products is installed in its game (kit 1.177.0).
pub fn installed_arguments(root: &Path) -> Vec<String> {
    Args::new(PRODUCTS_TOOL, "installed").root(root).json()
}

/// The version of each of a repository's products installed now, by product ID. Nothing when it cannot be read, or where the
/// repository lists no products: the verdict is the owner's, and is never lost over what would have been kept beside it.
fn installed_versions(root: &Path) -> Map<String, Value> {
    kit::run(PRODUCTS_TOOL, &installed_arguments(root)).map(|answer| versions_of(&answer)).unwrap_or_default()
}

/// The versions in the kit's answer, or none when it holds no such list.
pub fn versions_of(answer: &Value) -> Map<String, Value> {
    answer["data"]["versions"].as_object().cloned().unwrap_or_default()
}

/// Records one decision on a note no row names, with the same checks.
pub fn record_decision(
    game: &str,
    repository: &str,
    key: &str,
    decision: &str,
    note: &str,
    data: &Path,
) -> Result<RecordedDecision, Failure> {
    let time = now_utc();
    listed(game, repository)?;
    write_line(decision_line(key, decision, note, &time), &decisions_file(data, repository))?;
    Ok(RecordedDecision { key: key.to_owned(), decision: decision.to_owned(), time })
}

/// The game's repository of this name, once it is known to keep a test list.
fn listed(game: &str, repository: &str) -> Result<Repository, Failure> {
    let mut lists = with_test_lists(game)?.into_iter();
    lists.find(|r| r.name == repository).ok_or_else(|| Failure::refused("that repository keeps no test list"))
}

/// Appends a checked line to a file of this program's own.
fn write_line(line: Result<String, String>, file: &Path) -> Result<(), Failure> {
    let line = line.map_err(Failure::refused)?;
    append(file, &line)
        .map_err(|problem| Failure::new(FailureCode::WriteFailed, format!("{}: {problem}", file.display())))
}

fn append(file: &Path, line: &str) -> std::io::Result<()> {
    if let Some(folder) = file.parent() {
        fs::create_dir_all(folder)?;
    }
    let mut handle = OpenOptions::new().create(true).append(true).open(file)?;
    handle.write_all(line.as_bytes())?;
    handle.write_all(b"\n")
}

/// A note folded onto one line, or why it is refused.
fn one_line_note(note: &str) -> Result<String, String> {
    let note = checks::one_line(note);
    if note.chars().count() > MAX_NOTE {
        return Err(format!("the note is longer than {MAX_NOTE} characters"));
    }
    Ok(note)
}

/// The verdict as one JSON line, with the versions it was given on where any are known, or why it is refused.
pub fn verdict_line(
    row: &str,
    verdict: &str,
    note: &str,
    time: &str,
    versions: Map<String, Value>,
) -> Result<String, String> {
    if row.is_empty() || row.len() > MAX_ROW_ID || !row.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') {
        return Err(format!("{row:?} is not a test row's number"));
    }
    if !VERDICTS.contains(&verdict) {
        return Err(format!("{verdict:?} is not a verdict"));
    }
    let note = one_line_note(note)?;
    let mut value =
        serde_json::json!({"format": LINE_FORMAT, "time": time, "row": row, "verdict": verdict, "note": note});
    if !versions.is_empty() {
        value["versions"] = Value::Object(versions);
    }
    Ok(value.to_string())
}

/// The verdict's line saying it answers the spot check, or why it is refused: a yes or a no, on a row accepted one of the two ways.
pub fn with_spot(line: String, verdict: &str, spot: Option<&str>) -> Result<String, String> {
    let Some(way) = spot else { return Ok(line) };
    if !SPOT_WAYS.contains(&way) || !["passed", TAKEN_BACK].contains(&verdict) {
        return Err(format!("{verdict:?} on a row accepted by {way:?} is no answer to the spot check"));
    }
    let mut value: Value = serde_json::from_str(&line).map_err(|problem| problem.to_string())?;
    value["spot"] = Value::from(way);
    Ok(value.to_string())
}

/// The decision as one JSON line, or why it is refused. A key is a note's dotted name, as the game writes it.
pub fn decision_line(key: &str, decision: &str, note: &str, time: &str) -> Result<String, String> {
    let fits = |c: char| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_');
    if key.is_empty() || key.len() > MAX_KEY || !key.chars().all(fits) {
        return Err(format!("{key:?} is not a note's key"));
    }
    if !DECISIONS.contains(&decision) {
        return Err(format!("{decision:?} is not a decision"));
    }
    let note = one_line_note(note)?;
    let value =
        serde_json::json!({"format": LINE_FORMAT, "time": time, "key": key, "decision": decision, "note": note});
    Ok(value.to_string())
}

/// Now, as the kit reads it: "2026-11-17T12:05:00Z".
fn now_utc() -> String {
    companion_core::time::now_utc()
}

#[cfg(test)]
#[path = "tests/tests_page.rs"]
mod tests;
