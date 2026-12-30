//! A screen note handed to a session (0.225.0; phobos-rimworld's CG36 and CG37): its words as the kit gives them (`screen-notes show`,
//! the same words its editor add-ons use), put in the box of Claude Code's panel or of the Chat page. **Filled in, never sent.**
//! The words name the note and leave out the page's own text, since another author's words can stand in it.

use crate::screen_notes;
use companion_core::failure::Failure;
use companion_core::kit;
use companion_core::session_panel::{self, Way};
use std::path::Path;

const TOOL: &str = "screen-notes";

/// The words that hand a note to a session.
pub fn words(data: &Path, id: &str) -> Result<String, Failure> {
    let folder = screen_notes::note_folder(data, id)?;
    if !folder.is_dir() {
        return Err(Failure::refused(format!("there is no note {id}")));
    }
    // Its commands hold whole paths (kit 1.377.1), and would not run with the home folder written as ~.
    let answer = kit::run(TOOL, &[TOOL, "show", id, "--no-redact", "--json"].map(str::to_owned))?;
    words_of(&answer)
}

fn words_of(answer: &serde_json::Value) -> Result<String, Failure> {
    match answer["data"]["give"].as_str().map(str::trim).filter(|words| !words.is_empty()) {
        Some(words) => Ok(words.to_owned()),
        None => Err(Failure::refused(
            answer["data"]["refusal"].as_str().unwrap_or("the tool kit did not give the note's words").to_owned(),
        )),
    }
}

/// Opens the panel with a note's words in its box, on the person's press.
pub fn start(data: &Path, id: &str) -> Result<Way, Failure> {
    session_panel::open(&words(data, id)?)
}

#[cfg(test)]
#[path = "tests/note_session.rs"]
mod tests;
