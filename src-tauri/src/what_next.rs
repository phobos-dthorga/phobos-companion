//! What next, first on the Sessions page (0.250.0; phobos-rimworld's slice cc-s25.2, the owner's go of 1 Jan 2027: "It looks good, you may
//! go ahead with what's next"; `docs/what-next.md`, CC70 to CC72 and CC100 to CC112): what needs the person, what can be started side by
//! side now, and why the rest is held back, from the kit's `next-work`. It reads, and keeps the person's own word about one slice on
//! their press. **Nothing here starts a session.** Prepare is the Designs page's own Save to the queue (`designs_page::queue_add`).
//!
//! How far it goes is a setting: 0 shows, 1 suggests, 2 prepares (0.252.0, slice cc-s28). At 2, each sorting first has the kit put a handoff
//! in the queue for the first groups that can start now, and take back its own that nobody opened. That happens only while the page asks.
//!
//! **An AI's sorting** (CC74, CC75, CC105): the question is built here from the kit's words alone, sent only by the person's press
//! (`ai_help`), and its answer held to the lists by the kit before it can be used. An AI changes what stands together, never what can run
//! side by side.

use crate::designs_page::well_formed_slice;
use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::{kit, prefs};
use serde_json::{Value, json};
use std::path::Path;
use std::sync::Mutex;

const TOOL: &str = "next-work";
const SHOW: &str = "show";
const MARK: &str = "mark";
const PREPARE: &str = "prepare";
const SORT_ASK: &str = "sort-ask";
const SORT_CHECK: &str = "sort-check";
const SORT_USE: &str = "sort-use";
const SORT_PLAIN: &str = "sort-plain";
/// What the person may say of a slice, and whether words of theirs go with it.
const KINDS: [(&str, bool); 8] = [
    ("not-ready", true),
    ("ready", false),
    ("first", false),
    ("in-order", false),
    ("apart", false),
    ("together", false),
    ("files", true),
    ("no-files", false),
];
const MAX_REPOSITORY: usize = 200;

const LEVEL_FILE: &str = "how-far.json";
const LEVEL_KEY: &str = "level";
pub const SHOWS: u64 = 0;
pub const SUGGESTS: u64 = 1;
pub const PREPARES: u64 = 2;
/// The levels a person may choose.
pub const LEVELS: [u64; 3] = [SHOWS, SUGGESTS, PREPARES];

/// What was wrong with the last answer an AI gave, so that asking again can say so.
static FAULTS: Mutex<Vec<String>> = Mutex::new(Vec::new());

pub fn show_arguments(kept: bool, level: u64) -> Vec<String> {
    let args = Args::new(TOOL, SHOW);
    let args = if kept { args.flag("--kept") } else { args };
    (if level == SHOWS { args.flag("--no-groups") } else { args }).json()
}

/// The whole answer. Kept: the last reading of the lists sorted again with everything else as it is now, in about a second. Otherwise
/// every list is read, which takes some seconds and far more on a busy computer.
pub fn read(data: &Path, kept: bool, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, SHOW).map_err(Failure::refused)?;
    let level = level(data);
    // What it could not prepare is said on the page, and hides nothing else there.
    let not_prepared =
        if kept && level == PREPARES { prepare_ahead().err().map(|failure| failure.detail) } else { None };
    let answer = kit::run_hearing(TOOL, &show_arguments(kept, level), listener)?;
    kit::Outcome::required(&answer)?;
    let mut found = answer["data"].clone();
    if let Some(data) = found.as_object_mut() {
        data.insert("notPrepared".to_owned(), json!(not_prepared));
    }
    Ok(found)
}

fn plain(report: &str) -> Vec<String> {
    Args::new(TOOL, report).json()
}

/// Level 2: handoffs for the first groups that can start now, with nobody's press. It opens nothing and starts nothing.
fn prepare_ahead() -> Result<(), Failure> {
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, PREPARE).map_err(Failure::refused)?;
    kit::Outcome::required(&kit::run(TOOL, &plain(PREPARE))?)
}

/// What an AI is given to sort: the kit's own words, and what was wrong with the last answer where the person asks again.
pub fn sort_ask(again: bool) -> Result<String, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, SORT_ASK).map_err(Failure::refused)?;
    let data = kit::run(TOOL, &plain(SORT_ASK))?["data"].clone();
    let text = told(&data, "text")?;
    let faults = FAULTS.lock().map(|kept| kept.clone()).unwrap_or_default();
    Ok(if again { with_faults(&text, &faults) } else { text })
}

pub fn with_faults(text: &str, faults: &[String]) -> String {
    if faults.is_empty() {
        return text.to_owned();
    }
    let lines: Vec<String> = faults.iter().map(|fault| format!("- {fault}")).collect();
    format!("{text}\n\nYour last answer could not be used:\n{}", lines.join("\n"))
}

/// One text the kit gives, or its refusal.
pub fn told(data: &Value, key: &str) -> Result<String, Failure> {
    match (data[key].as_str(), data["refusal"].as_str()) {
        (Some(text), None) => Ok(text.to_owned()),
        (_, refusal) => Err(Failure::refused(refusal.unwrap_or("the tool kit gave no words to send"))),
    }
}

/// Whether an AI's answer holds against the lists, every fault in a line. Nothing is kept of it but those lines.
pub fn sort_check(answer: &str) -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, SORT_CHECK).map_err(Failure::refused)?;
    checked(kit::run_with_input(TOOL, &plain(SORT_CHECK), None, Some(answer.as_bytes()))?)
}

/// Uses it, on the person's press. The kit checks it again, since a session may have started in between.
pub fn sort_use(answer: &str, by: &str) -> Result<Value, Failure> {
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, SORT_USE).map_err(Failure::refused)?;
    let arguments = Args::new(TOOL, SORT_USE).given("--by", by).json();
    checked(kit::run_with_input(TOOL, &arguments, None, Some(answer.as_bytes()))?)
}

/// Back to the plain sorting, on the person's press.
pub fn sort_plain() -> Result<(), Failure> {
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, SORT_PLAIN).map_err(Failure::refused)?;
    kit::Outcome::required(&kit::run(TOOL, &plain(SORT_PLAIN))?)
}

fn checked(answer: Value) -> Result<Value, Failure> {
    let data = answer["data"].clone();
    let Some(problems) = data["problems"].as_array() else {
        return Err(Failure::refused(data["refusal"].as_str().unwrap_or("the tool kit did not check it")));
    };
    if let Ok(mut kept) = FAULTS.lock() {
        *kept = problems.iter().filter_map(Value::as_str).map(str::to_owned).collect();
    }
    Ok(data)
}

fn well_formed_repository(name: &str) -> bool {
    name.len() <= MAX_REPOSITORY
        && name.starts_with(|c: char| c.is_ascii_alphanumeric())
        && name.chars().all(|c| c.is_ascii_alphanumeric() || ".-_".contains(c))
}

pub fn mark_arguments(kind: &str, repository: &str, slice: &str) -> Vec<String> {
    Args::new(TOOL, MARK).extend([kind.to_owned(), slice.to_owned()]).given("--repository", repository).json()
}

/// Keeps one word of the person's about one slice, on their press. One the kit refuses answers with its reason.
pub fn mark(kind: &str, repository: &str, slice: &str, words: &str) -> Result<Value, Failure> {
    let Some((_, worded)) = KINDS.iter().find(|(known, _)| *known == kind) else {
        return Err(Failure::refused(format!("{kind:?} is nothing this page keeps of a slice")));
    };
    if !well_formed_repository(repository) || !well_formed_slice(slice) {
        return Err(Failure::refused(format!("{repository:?} {slice:?} is not a repository and a slice's ID")));
    }
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, MARK).map_err(Failure::refused)?;
    let input = worded.then_some(words.as_bytes());
    Ok(kit::run_with_input(TOOL, &mark_arguments(kind, repository, slice), None, input)?["data"].clone())
}

/// How far the page goes; Suggests until the person chooses, and where the file holds something else.
pub fn level(data: &Path) -> u64 {
    let kept = prefs::read_json(&data.join(LEVEL_FILE)).ok().flatten();
    kept.and_then(|value| value[LEVEL_KEY].as_u64()).filter(|level| LEVELS.contains(level)).unwrap_or(SUGGESTS)
}

/// Keeps the person's choice, one of those offered.
pub fn choose_level(data: &Path, chosen: u64) -> Result<u64, Failure> {
    if !LEVELS.contains(&chosen) {
        return Err(Failure::refused("that is none of its levels"));
    }
    prefs::write_json(&data.join(LEVEL_FILE), &json!({"version": 1, LEVEL_KEY: chosen}))?;
    Ok(level(data))
}

#[cfg(test)]
#[path = "tests/what_next.rs"]
mod tests;
