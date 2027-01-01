//! What next, first on the Sessions page (0.250.0; phobos-rimworld's slice cc-s25.2, the owner's go of 1 Jan 2027: "It looks good, you may
//! go ahead with what's next"; `docs/what-next.md`, CC70 to CC72 and CC100 to CC112): what needs the person, what can be started side by
//! side now, and why the rest is held back, from the kit's `next-work`. It reads, and keeps the person's own word about one slice on
//! their press. **Nothing here starts a session.** Prepare is the Designs page's own Save to the queue (`designs_page::queue_add`).
//!
//! How far it goes is a setting: 0 shows, 1 suggests. Level 2 prepares by itself and is drawn, not offered: nothing here can do it
//! yet, so it is refused.

use crate::designs_page::well_formed_slice;
use companion_core::args::Args;
use companion_core::failure::Failure;
use companion_core::{kit, prefs};
use serde_json::{Value, json};
use std::path::Path;

const TOOL: &str = "next-work";
const SHOW: &str = "show";
const MARK: &str = "mark";
/// What the person may say of a slice, and whether words of theirs go with it.
const KINDS: [(&str, bool); 6] = [
    ("not-ready", true),
    ("ready", false),
    ("first", false),
    ("in-order", false),
    ("files", true),
    ("no-files", false),
];
const MAX_REPOSITORY: usize = 200;

const LEVEL_FILE: &str = "how-far.json";
const LEVEL_KEY: &str = "level";
pub const SHOWS: u64 = 0;
pub const SUGGESTS: u64 = 1;
/// The levels a person may choose. The third waits for what it would do (phobos-rimworld's slice cc-s28).
pub const LEVELS: [u64; 2] = [SHOWS, SUGGESTS];

pub fn show_arguments(kept: bool, level: u64) -> Vec<String> {
    let args = Args::new(TOOL, SHOW);
    let args = if kept { args.flag("--kept") } else { args };
    (if level == SHOWS { args.flag("--no-groups") } else { args }).json()
}

/// The whole answer. Kept: the last reading of the lists sorted again with everything else as it is now, in about a second. Otherwise
/// every list is read, which takes some seconds and far more on a busy computer.
pub fn read(data: &Path, kept: bool, listener: Option<kit::Listener>) -> Result<Value, Failure> {
    kit::reads_only(&*kit::read_manifest()?, TOOL, SHOW).map_err(Failure::refused)?;
    let answer = kit::run_hearing(TOOL, &show_arguments(kept, level(data)), listener)?;
    kit::Outcome::required(&answer)?;
    Ok(answer["data"].clone())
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
        return Err(Failure::refused("that level cannot be chosen yet: nothing here prepares work by itself"));
    }
    prefs::write_json(&data.join(LEVEL_FILE), &json!({"version": 1, LEVEL_KEY: chosen}))?;
    Ok(level(data))
}

#[cfg(test)]
#[path = "tests/what_next.rs"]
mod tests;
