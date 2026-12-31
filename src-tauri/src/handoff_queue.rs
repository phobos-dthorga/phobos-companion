//! Handoffs that wait to be started (0.244.0; phobos-rimworld's slice cc-s5, the owner's go of 31 Dec 2026: "open in VS Code, I press
//! Enter"; `docs/starting-and-speaking.md`, CC37 to CC45): the kit's queue as its `design-progress queue-page` gives it, and four presses.
//! **Open** puts a handoff's words in the box of a new session's tab, in its project's own window or the one in front, and sends nothing:
//! the person reads them there and presses Enter. **Nothing here starts a session**, and none of it runs without a press.
//!
//! The words come from the kit as the press is made, never from the window, so what is opened is what is in the queue.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit;
use companion_core::session_panel::{self, Way};
use serde_json::{Value, json};
use std::path::PathBuf;

const TOOL: &str = "design-progress";
const PAGE: &str = "queue-page";
const BESIDE: &str = "queue-beside";
const WRITE: &str = "queue-write";
const OPENED: &str = "queue-opened";
const NOT_NEEDED: &str = "queue-not-needed";
const MAX_ID: usize = 80;

/// What waits, each with its project's folder and its words, the projects one can be written for, and where a press can open one. Whole
/// paths: a session's commands hold them.
pub fn read() -> Result<Value, Failure> {
    let mut found = page()?;
    found["way"] = json!(session_panel::way());
    Ok(found)
}

fn page() -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, PAGE).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &Args::new(TOOL, PAGE).flag("--no-redact").json())?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// Which of them cannot run side by side, by the plan's own reckoning: some seconds, so the page asks for it by itself.
pub fn beside(listener: Option<kit::Listener>) -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, BESIDE).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &Args::new(TOOL, BESIDE).json(), listener)?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// A handoff's ID as the kit writes one: the time, then a slice's ID or `own`.
pub fn well_formed_handoff(id: &str) -> bool {
    id.len() <= MAX_ID
        && id.starts_with(|c: char| c.is_ascii_digit())
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

fn checked(id: &str) -> Result<(), Failure> {
    if well_formed_handoff(id) { Ok(()) } else { Err(Failure::refused(format!("{id:?} is not a handoff"))) }
}

pub fn write_arguments(root: &str, name: &str) -> Vec<String> {
    Args::new(TOOL, WRITE).given("--root", root).given("--name", name).json()
}

/// Saves one in the person's own words, for one of the projects the page lists. One the kit refuses answers with its reason.
pub fn write(root: &str, name: &str, words: &str) -> Result<Value, Failure> {
    let known =
        page()?["projects"].as_array().is_some_and(|all| all.iter().any(|one| one["root"].as_str() == Some(root)));
    if !known {
        return Err(Failure::refused(format!("{root:?} is not one of the projects listed")));
    }
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, WRITE).map_err(Failure::refused)?;
    Ok(kit::run_with_input(TOOL, &write_arguments(root, name), None, Some(words.as_bytes()))?["data"].clone())
}

/// What a press on Open needs of the page: the handoff's words, the short ones, and its folder where its own window is wanted.
fn opening(found: &Value, id: &str, front: bool) -> Result<(String, String, Option<PathBuf>), Failure> {
    let one = found["handoffs"]
        .as_array()
        .and_then(|all| all.iter().find(|one| one["id"].as_str() == Some(id)))
        .ok_or_else(|| {
            Failure::refused("that handoff does not wait any more: a session took it, or it was marked as not needed")
        })?;
    let words = |key: &str| {
        one[key].as_str().map(str::to_owned).ok_or_else(|| Failure::refused("the tool kit did not give its words"))
    };
    let folder = one["folder"].as_str().map(PathBuf::from);
    if !front && folder.is_none() {
        return Err(Failure::refused(
            "its project's folder is not known on this computer: open it in the editor yourself, then use the window in front",
        ));
    }
    Ok((words("give")?, words("giveShort")?, folder.filter(|_| !front)))
}

/// Opens a tab with the handoff's words in its box, then notes that it was opened. Nobody has taken it yet: the session says so itself.
pub fn open(id: &str, front: bool) -> Result<Value, Failure> {
    checked(id)?;
    let (words, short, project) = opening(&page()?, id, front)?;
    let way = session_panel::open_in(project.as_deref(), &words, Some(&short))?;
    // The tab is open, whatever becomes of the note.
    let noted = kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, OPENED).is_ok()
        && kit::run(TOOL, &id_arguments(OPENED, id)).is_ok_and(|answer| answer["data"]["ok"].as_bool() == Some(true));
    let editor = if let Way::Ready { editor, .. } = way { editor } else { String::new() };
    Ok(json!({"editor": editor, "ownWindow": project.is_some(), "noted": noted}))
}

pub fn id_arguments(report: &str, id: &str) -> Vec<String> {
    Args::new(TOOL, report).extend([id.to_owned()]).json()
}

/// Marks one as needed no more. Nothing is deleted.
pub fn not_needed(id: &str) -> Result<Value, Failure> {
    checked(id)?;
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, NOT_NEEDED).map_err(Failure::refused)?;
    Ok(kit::run(TOOL, &id_arguments(NOT_NEEDED, id))?["data"].clone())
}

#[cfg(test)]
#[path = "tests/handoff_queue.rs"]
mod tests;
