//! Messages left for agent sessions (0.244.0; phobos-rimworld's slice cc-s6, the owner's go of 31 Dec 2026: "a pointer, read at its next
//! step"; `docs/starting-and-speaking.md`, CC46 to CC59). The words are kept by the kit's `messages`, one file each in this program's
//! folder, and handed over on standard input, never as an argument. **Nothing is sent to a session**: the kit's hook tells it, at its next
//! step, that something is kept for it and which command prints it. A message approves nothing and answers no request.

use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::kit;
use serde_json::Value;

const TOOL: &str = "messages";
const LIST: &str = "list";
const LEAVE: &str = "leave";
const WORDS: &str = "words";
const TAKE_BACK: &str = "take-back";
const MAX_SESSION_ID: usize = 200;

/// Who left whom one in the last week, and whether it was read; never the words.
pub fn read() -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, LIST).map_err(Failure::refused)?;
    let answer = kit::run(TOOL, &Args::new(TOOL, LIST).json())?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
}

/// An agent program's own ID for a session: no space and no sign of a path or an option.
pub fn well_formed_session(id: &str) -> bool {
    (1..=MAX_SESSION_ID).contains(&id.len())
        && !id.starts_with('-')
        && id.chars().all(|c| c.is_ascii_alphanumeric() || "-_.:".contains(c))
}

/// A message's ID as the kit writes one: the time it was left, and a number where two came in one second.
pub fn well_formed_message(id: &str) -> bool {
    (15..=19).contains(&id.len()) && id.chars().all(|c| c.is_ascii_digit() || c == '-') && !id.starts_with('-')
}

pub fn leave_arguments(session: &str) -> Vec<String> {
    Args::new(TOOL, LEAVE).pair("--to", session).json()
}

/// Keeps the person's own words for one session, on their press. One the kit refuses answers with its reason.
pub fn leave(session: &str, words: &str) -> Result<Value, Failure> {
    if !well_formed_session(session) {
        return Err(Failure::refused(format!("{session:?} is not a session's ID")));
    }
    kit::allowed_on_press(&*kit::read_manifest()?, TOOL, LEAVE).map_err(Failure::refused)?;
    Ok(kit::run_with_input(TOOL, &leave_arguments(session), None, Some(words.as_bytes()))?["data"].clone())
}

pub fn id_arguments(report: &str, id: &str) -> Vec<String> {
    Args::new(TOOL, report).extend([id.to_owned()]).flag("--no-redact").json()
}

fn checked(id: &str) -> Result<(), Failure> {
    if well_formed_message(id) { Ok(()) } else { Err(Failure::refused(format!("{id:?} is not a message"))) }
}

/// One message's words, as the person opens it.
pub fn words(id: &str) -> Result<Value, Failure> {
    checked(id)?;
    kit::reads_only(&*kit::read_manifest()?, TOOL, WORDS).map_err(Failure::refused)?;
    Ok(kit::run(TOOL, &id_arguments(WORDS, id))?["data"].clone())
}

/// Deletes the words of one no session has read yet.
pub fn take_back(id: &str) -> Result<Value, Failure> {
    checked(id)?;
    kit::allowed_by_manifest(&*kit::read_manifest()?, TOOL, TAKE_BACK).map_err(Failure::refused)?;
    Ok(kit::run(TOOL, &id_arguments(TAKE_BACK, id))?["data"].clone())
}

#[cfg(test)]
#[path = "tests/messages_page.rs"]
mod tests;
